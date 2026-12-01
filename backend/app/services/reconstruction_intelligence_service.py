import math
from typing import Dict, Any, List, Optional
import numpy as np
from scipy import ndimage

from app.services.dicom_service import DicomService
from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.services.mesh_service import MeshService
from app.services.uncertainty_service import UncertaintyService
from app.models.quality_prediction_model import QualityPredictionModel
from app.schemas.ai_intelligence import (
    QualityPredictionResponse,
    QualityFeatureContribution,
)


class ReconstructionIntelligenceService:
    """
    Extracts comprehensive DICOM, CT intensity, segmentation, and 3D mesh features
    to evaluate technical reconstruction risk.

    Uses a trained tabular QualityPredictionModel when available; otherwise executes
    a transparent deterministic technical risk baseline and explicitly reports that
    trained AI quality prediction is unavailable.
    """

    def __init__(
        self,
        dicom_service: DicomService,
        volume_service: VolumeService,
        segmentation_service: SegmentationService,
        mesh_service: MeshService,
        uncertainty_service: UncertaintyService,
        models_dir: str = "data/models",
    ):
        self.dicom_service = dicom_service
        self.volume_service = volume_service
        self.segmentation_service = segmentation_service
        self.mesh_service = mesh_service
        self.uncertainty_service = uncertainty_service
        self.quality_model = QualityPredictionModel(models_dir=models_dir)
        self._cache: Dict[str, QualityPredictionResponse] = {}

    def extract_features(self, study_id: str) -> Dict[str, Any]:
        """Extract all 4 categories of technical features from the active reconstruction."""
        slices = self.dicom_service.get_series_slices(study_id)
        vol_data = self.volume_service.build_or_get_volume(study_id)
        volume: np.ndarray = vol_data["volume"]
        spacing = vol_data["spacing"]  # [dz, dy, dx]
        mask = self.segmentation_service.get_segmentation_mask(study_id)
        mesh_resp = self.mesh_service.get_mesh_cached(study_id)
        unc_resp = self.uncertainty_service.compute_uncertainty_summary(study_id)

        # 1. DICOM Features
        num_slices = len(slices)
        positions = [
            np.array(s.ImagePositionPatient, dtype=float)
            for s in slices
            if hasattr(s, "ImagePositionPatient") and len(s.ImagePositionPatient) == 3
        ]
        slice_spacing_std_ratio = 0.0
        missing_slice_count = 0
        if len(positions) >= 2:
            diffs = np.array([
                float(np.linalg.norm(positions[i + 1] - positions[i]))
                for i in range(len(positions) - 1)
            ])
            median_dz = float(np.median(diffs))
            mean_dz = float(np.mean(diffs))
            std_dz = float(np.std(diffs))
            if mean_dz > 1e-5:
                slice_spacing_std_ratio = std_dz / mean_dz
            if median_dz > 1e-5:
                for d in diffs:
                    if d > 1.5 * median_dz:
                        missing_slice_count += max(1, int(round(d / median_dz)) - 1)

        orientations = [
            np.array(s.ImageOrientationPatient, dtype=float)
            for s in slices
            if hasattr(s, "ImageOrientationPatient") and len(s.ImageOrientationPatient) == 6
        ]
        orientation_consistency = 1.0
        if len(orientations) >= 2:
            ref_o = orientations[0]
            ref_n = np.cross(ref_o[:3], ref_o[3:])
            ref_n /= max(float(np.linalg.norm(ref_n)), 1e-6)
            sims = []
            for o in orientations[1:]:
                n = np.cross(o[:3], o[3:])
                n /= max(float(np.linalg.norm(n)), 1e-6)
                sims.append(float(np.clip(np.dot(ref_n, n), -1.0, 1.0)))
            orientation_consistency = float(min(sims)) if sims else 1.0

        dicom_features = {
            "slice_count": int(num_slices),
            "dz_mm": round(float(spacing[0]), 4),
            "dy_mm": round(float(spacing[1]), 4),
            "dx_mm": round(float(spacing[2]), 4),
            "slice_spacing_std_ratio": round(slice_spacing_std_ratio, 4),
            "missing_slice_count": int(missing_slice_count),
            "orientation_consistency": round(orientation_consistency, 4),
        }

        # 2. CT Image Intensity Features
        air_voxels = volume[volume < -500.0]
        bg_noise_hu_std = float(np.std(air_voxels)) if len(air_voxels) > 100 else 0.0

        bone_voxels = volume[volume >= 200.0]
        bone_mean_hu = float(np.mean(bone_voxels)) if len(bone_voxels) > 0 else 0.0
        bone_std_hu = float(np.std(bone_voxels)) if len(bone_voxels) > 0 else 0.0

        soft_voxels = volume[(volume >= -100.0) & (volume <= 100.0)]
        soft_mean_hu = float(np.mean(soft_voxels)) if len(soft_voxels) > 0 else 0.0
        contrast_hu = bone_mean_hu - soft_mean_hu

        metal_artifact_ratio = float(np.mean(volume > 2500.0))

        ct_features = {
            "bg_noise_hu_std": round(bg_noise_hu_std, 2),
            "bone_mean_hu": round(bone_mean_hu, 2),
            "bone_std_hu": round(bone_std_hu, 2),
            "contrast_hu": round(contrast_hu, 2),
            "metal_artifact_ratio": round(metal_artifact_ratio, 6),
        }

        # 3. Segmentation Features
        fg_mask = mask > 0
        _, num_components = ndimage.label(fg_mask)
        has_femur = bool(np.any(mask == 1))
        has_tibia = bool(np.any(mask == 2))
        femur_tibia_separated = has_femur and has_tibia

        fg_count = int(np.sum(fg_mask))
        # Boundary irregularity via 3D surface voxel ratio
        boundary_irregularity = 0.0
        if fg_count > 0:
            eroded = ndimage.binary_erosion(fg_mask)
            surface_voxels = int(np.sum(fg_mask & (~eroded)))
            # Ratio normalized by cube-root volume (sphere ~ 4.84)
            boundary_irregularity = float(surface_voxels / (fg_count ** (2.0 / 3.0)))

        seg_conf = (
            round(1.0 - float(unc_resp.stats.mean_entropy), 4)
            if unc_resp.available and unc_resp.stats.mean_entropy is not None
            else None
        )

        seg_features = {
            "segmentation_confidence": seg_conf,
            "uncertainty_mean": unc_resp.stats.mean_entropy if unc_resp.available else None,
            "uncertainty_high_pct": unc_resp.stats.high_pct if unc_resp.available else None,
            "connected_components": int(num_components),
            "femur_tibia_separated": femur_tibia_separated,
            "boundary_irregularity": round(boundary_irregularity, 3),
        }

        # 4. Mesh Features
        total_vertices = 0
        total_faces = 0
        non_manifold_edges = 0
        hole_count = 0
        degenerate_faces = 0
        physical_volume_cm3 = 0.0
        total_area_cm2 = 0.0
        bbox_dims = [0.0, 0.0, 0.0]

        if mesh_resp and mesh_resp.meshes:
            mins = []
            maxs = []
            for m in mesh_resp.meshes.values():
                total_vertices += m.vertex_count
                total_faces += m.face_count
                non_manifold_edges += m.non_manifold_edges
                hole_count += m.boundary_edges
                degenerate_faces += m.degenerate_faces
                physical_volume_cm3 += m.volume_cm3
                total_area_cm2 += m.surface_area_cm2
                mins.append(m.bounding_box_min)
                maxs.append(m.bounding_box_max)
            if mins and maxs:
                g_min = np.min(np.array(mins), axis=0)
                g_max = np.max(np.array(maxs), axis=0)
                bbox_dims = [round(float(g_max[i] - g_min[i]), 2) for i in range(3)]
        else:
            voxel_vol_cm3 = (spacing[0] * spacing[1] * spacing[2]) / 1000.0
            physical_volume_cm3 = float(fg_count * voxel_vol_cm3)

        mesh_defect_count = non_manifold_edges + hole_count + degenerate_faces
        surface_irregularity = 0.0
        if physical_volume_cm3 > 0 and total_area_cm2 > 0:
            # Isoperimetric quotient deviation: A^(3/2) / (6 * sqrt(pi) * V) (>= 1.0 for sphere)
            surface_irregularity = float(
                (total_area_cm2 ** 1.5) / (6.0 * math.sqrt(math.pi) * physical_volume_cm3)
            )

        mesh_features = {
            "total_vertices": int(total_vertices),
            "total_faces": int(total_faces),
            "mesh_defect_count": int(mesh_defect_count),
            "non_manifold_edges": int(non_manifold_edges),
            "hole_count": int(hole_count),
            "degenerate_faces": int(degenerate_faces),
            "surface_irregularity": round(surface_irregularity, 3),
            "physical_volume_cm3": round(physical_volume_cm3, 2),
            "bbox_dimensions_mm": bbox_dims,
            "bbox_max_dim_mm": round(max(bbox_dims), 2) if bbox_dims else 0.0,
        }

        return {
            "DICOM": dicom_features,
            "CT Image": ct_features,
            "Segmentation": seg_features,
            "Mesh": mesh_features,
        }

    def evaluate_reconstruction_intelligence(self, study_id: str) -> QualityPredictionResponse:
        """
        Evaluate technical reconstruction risk using extracted features.
        Uses trained AI tabular model if available, else transparent deterministic rules.
        """
        grouped = self.extract_features(study_id)
        flat: Dict[str, Any] = {}
        for cat_dict in grouped.values():
            flat.update(cat_dict)
        flat["femur_tibia_separated"] = 1.0 if flat.get("femur_tibia_separated") else 0.0

        ai_pred = self.quality_model.predict(flat)

        if ai_pred.get("available"):
            # Build explanations from real tree feature importances
            fi = ai_pred.get("feature_importances", {})
            top_feats = sorted(fi.items(), key=lambda x: x[1], reverse=True)[:6]
            contributions = [
                QualityFeatureContribution(
                    feature_name=k,
                    display_name=k.replace("_", " ").title(),
                    category=self._categorize_feature(k),
                    observed_value=flat.get(k),
                    importance_weight=round(v, 4),
                    risk_direction="increases_risk" if ai_pred["risk_score_normalized"] > 0.35 else "neutral",
                    explanation=f"Model importance weight {v:.3f} based on observed value {flat.get(k)}.",
                )
                for k, v in top_feats
            ]
            inspections = self._build_inspection_recommendations(grouped)
            resp = QualityPredictionResponse(
                study_id=study_id,
                risk_category=ai_pred["risk_category"],
                prediction_source="AI Quality Model",
                is_ai=True,
                model_name=ai_pred["model_name"],
                model_trained=True,
                calibrated_confidence=ai_pred["calibrated_confidence"],
                risk_score_normalized=ai_pred["risk_score_normalized"],
                extracted_features=grouped,
                contributing_factors=contributions,
                recommended_inspection_areas=inspections,
                status_message=ai_pred["status_message"],
            )
            self._cache[study_id] = resp
            return resp

        # Transparent Deterministic Baseline Rules (No trained tabular dataset supplied)
        risk_points = 0.0
        contributions: List[QualityFeatureContribution] = []

        d = grouped["DICOM"]
        ct = grouped["CT Image"]
        seg = grouped["Segmentation"]
        mesh = grouped["Mesh"]

        # Rule 1: Missing slices or spacing irregularity
        if d["missing_slice_count"] > 0 or d["slice_spacing_std_ratio"] > 0.05:
            pts = 0.30 if d["missing_slice_count"] > 0 else 0.20
            risk_points += pts
            contributions.append(QualityFeatureContribution(
                feature_name="slice_spacing_std_ratio",
                display_name="Slice Continuity & Pitch Regularity",
                category="DICOM",
                observed_value=f"missing={d['missing_slice_count']}, std_ratio={d['slice_spacing_std_ratio']}",
                importance_weight=pts,
                risk_direction="increases_risk",
                explanation="Irregular Z-axis slice pitch or missing slices can distort anatomical interpolation.",
            ))

        # Rule 2: Low slice coverage
        if d["slice_count"] < 25:
            pts = 0.25 if d["slice_count"] < 15 else 0.12
            risk_points += pts
            contributions.append(QualityFeatureContribution(
                feature_name="slice_count",
                display_name="Z-Axis Slice Count",
                category="DICOM",
                observed_value=d["slice_count"],
                importance_weight=pts,
                risk_direction="increases_risk",
                explanation="Low slice count limits anatomical coverage and produces staircase artifacts.",
            ))

        # Rule 3: Femur and Tibia separation
        if not seg["femur_tibia_separated"]:
            risk_points += 0.30
            contributions.append(QualityFeatureContribution(
                feature_name="femur_tibia_separated",
                display_name="Femur / Tibia Joint Separation",
                category="Segmentation",
                observed_value=False,
                importance_weight=0.30,
                risk_direction="increases_risk",
                explanation="Femur and tibia could not be isolated as two distinct anatomical structures.",
            ))

        # Rule 4: Mesh topology defects (holes, non-manifold edges)
        if mesh["total_faces"] > 0 and (mesh["hole_count"] > 0 or mesh["non_manifold_edges"] > 0):
            pts = 0.28 if mesh["non_manifold_edges"] > 50 else 0.18
            risk_points += pts
            contributions.append(QualityFeatureContribution(
                feature_name="mesh_defect_count",
                display_name="Mesh Topology (Holes & Non-Manifold Edges)",
                category="Mesh",
                observed_value=f"holes={mesh['hole_count']}, non_manifold={mesh['non_manifold_edges']}",
                importance_weight=pts,
                risk_direction="increases_risk",
                explanation="Open boundary cuts (FOV truncation) or non-manifold edges reduce watertight STL printability.",
            ))

        # Rule 5: Segmentation uncertainty if available
        if seg["uncertainty_high_pct"] is not None and seg["uncertainty_high_pct"] > 5.0:
            pts = 0.22
            risk_points += pts
            contributions.append(QualityFeatureContribution(
                feature_name="uncertainty_high_pct",
                display_name="High Uncertainty Voxel Fraction",
                category="Segmentation",
                observed_value=f"{seg['uncertainty_high_pct']}%",
                importance_weight=pts,
                risk_direction="increases_risk",
                explanation="Elevated model predictive entropy indicates ambiguous boundary regions.",
            ))

        # Rule 6: Metal artifact / high noise
        if ct["metal_artifact_ratio"] > 0.005 or ct["bg_noise_hu_std"] > 120.0:
            pts = 0.15
            risk_points += pts
            contributions.append(QualityFeatureContribution(
                feature_name="metal_artifact_ratio",
                display_name="CT Image Noise & High-HU Spikes",
                category="CT Image",
                observed_value=f"noise_std={ct['bg_noise_hu_std']} HU, high_hu={ct['metal_artifact_ratio']}",
                importance_weight=pts,
                risk_direction="increases_risk",
                explanation="Elevated background noise or hyper-dense metal artifacts (>2500 HU) can corrupt bone boundaries.",
            ))

        # Add positive/stabilizing indicators if risk is low
        if d["orientation_consistency"] > 0.99:
            contributions.append(QualityFeatureContribution(
                feature_name="orientation_consistency",
                display_name="DICOM Orientation Matrix Consistency",
                category="DICOM",
                observed_value=d["orientation_consistency"],
                importance_weight=0.05,
                risk_direction="reduces_risk",
                explanation="Direction cosines remain uniform across all acquired slices.",
            ))
        if ct["contrast_hu"] > 300.0:
            contributions.append(QualityFeatureContribution(
                feature_name="contrast_hu",
                display_name="Bone-to-Soft-Tissue Contrast",
                category="CT Image",
                observed_value=f"{ct['contrast_hu']} HU",
                importance_weight=0.05,
                risk_direction="reduces_risk",
                explanation="Strong attenuation contrast supports clean cortical boundary thresholding.",
            ))

        risk_score = min(1.0, round(risk_points, 3))
        if risk_score >= 0.55:
            risk_category = "High technical risk"
        elif risk_score >= 0.20:
            risk_category = "Moderate technical risk"
        else:
            risk_category = "Low technical risk"

        contributions.sort(key=lambda c: c.importance_weight, reverse=True)
        inspections = self._build_inspection_recommendations(grouped)

        resp = QualityPredictionResponse(
            study_id=study_id,
            risk_category=risk_category,
            prediction_source="Deterministic Baseline Rules",
            is_ai=False,
            model_name=None,
            model_trained=False,
            calibrated_confidence=None,
            risk_score_normalized=risk_score,
            extracted_features=grouped,
            contributing_factors=contributions[:6],
            recommended_inspection_areas=inspections,
            status_message="AI quality prediction unavailable — deterministic technical audit is active.",
        )
        self._cache[study_id] = resp
        return resp

    def get_cached(self, study_id: str) -> Optional[QualityPredictionResponse]:
        return self._cache.get(study_id)

    @staticmethod
    def _categorize_feature(feat: str) -> str:
        if feat in {"slice_count", "dz_mm", "dy_mm", "dx_mm", "slice_spacing_std_ratio", "missing_slice_count", "orientation_consistency"}:
            return "DICOM"
        if feat in {"bg_noise_hu_std", "bone_mean_hu", "bone_std_hu", "contrast_hu", "metal_artifact_ratio"}:
            return "CT Image"
        if feat in {"segmentation_confidence", "uncertainty_mean", "uncertainty_high_pct", "connected_components", "femur_tibia_separated", "boundary_irregularity"}:
            return "Segmentation"
        return "Mesh"

    @staticmethod
    def _build_inspection_recommendations(grouped: Dict[str, Dict[str, Any]]) -> List[str]:
        recs: List[str] = []
        d = grouped["DICOM"]
        seg = grouped["Segmentation"]
        mesh = grouped["Mesh"]
        ct = grouped["CT Image"]

        if d["missing_slice_count"] > 0 or d["slice_spacing_std_ratio"] > 0.05:
            recs.append("Inspect Coronal and Sagittal views for Z-axis step discontinuities caused by irregular slice spacing.")
        if not seg["femur_tibia_separated"]:
            recs.append("Inspect knee joint space slices and adjust bone HU threshold or apply manual brush separation.")
        if mesh["hole_count"] > 0:
            recs.append(f"Review superior/inferior scan boundary cuts ({mesh['hole_count']} open boundary edges detected; cap mesh before 3D printing).")
        if mesh["non_manifold_edges"] > 0:
            recs.append(f"Inspect surface junctions ({mesh['non_manifold_edges']} non-manifold edges) or apply Laplacian smoothing.")
        if ct["metal_artifact_ratio"] > 0.005:
            recs.append("High-intensity voxels (>2500 HU) detected; inspect slices for orthopedic hardware streak artifacts.")
        if seg["uncertainty_high_pct"] is not None and seg["uncertainty_high_pct"] > 5.0:
            recs.append("Switch to AI Uncertainty overlay and inspect high-entropy axial slices.")
        if not recs:
            recs.append("All technical geometry, HU calibration, and topology indicators are within normal bounds.")
        return recs
