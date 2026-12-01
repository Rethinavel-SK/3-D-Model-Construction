from typing import Dict, Any, List, Optional, Tuple
import numpy as np

from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.models.landmark_model import LandmarkModelInterface
from app.schemas.ai_intelligence import AnatomicalLandmark


class LandmarkDetectionService:
    """
    Detects 7 core knee anatomical landmarks on the reconstructed femur and tibia:
      1. Distal Femur Center
      2. Medial Femoral Condyle Region
      3. Lateral Femoral Condyle Region
      4. Proximal Tibia Center
      5. Medial Tibial Plateau Region
      6. Lateral Tibial Plateau Region
      7. Approximate Knee Joint Center

    Uses a trained MONAI/PyTorch 3D Landmark model when available; otherwise
    executes Classical Anatomical Geometry Estimation and clearly labels it
    as non-AI classical estimation.

    All landmarks are mapped strictly into both:
      - Original DICOM physical patient coordinate system (mm, origin + direction cosines * spacing)
      - Three.js Y-up centered 3D viewer space (matching MeshService coordinates)
    """

    def __init__(
        self,
        volume_service: VolumeService,
        segmentation_service: SegmentationService,
        models_dir: str = "data/models",
    ):
        self.volume_service = volume_service
        self.segmentation_service = segmentation_service
        self.landmark_model = LandmarkModelInterface(models_dir=models_dir)

    @staticmethod
    def voxel_to_patient_mm(
        voxel_zyx: Tuple[float, float, float],
        spacing: List[float],
        origin: List[float],
        direction: List[float],
    ) -> List[float]:
        """
        Transform voxel coordinates [vz, vy, vx] to original DICOM patient coordinates [x, y, z] mm:
            P_patient = origin + (vx * dx) * row_dir + (vy * dy) * col_dir + (vz * dz) * slice_normal
        """
        vz, vy, vx = float(voxel_zyx[0]), float(voxel_zyx[1]), float(voxel_zyx[2])
        dz, dy, dx = float(spacing[0]), float(spacing[1]), float(spacing[2])

        r = np.array(direction[0:3], dtype=float)
        c = np.array(direction[3:6], dtype=float)
        s = np.array(direction[6:9], dtype=float)
        orig = np.array(origin, dtype=float)

        p = orig + (vx * dx) * r + (vy * dy) * c + (vz * dz) * s
        return [round(float(p[0]), 2), round(float(p[1]), 2), round(float(p[2]), 2)]

    @staticmethod
    def voxel_to_viewer_coords(
        voxel_zyx: Tuple[float, float, float],
        spacing: List[float],
        center_mm: np.ndarray,
    ) -> List[float]:
        """
        Transform voxel coordinates [vz, vy, vx] into Three.js Y-up centered space
        matching MeshService.generate_meshes() 1:1.
        """
        vz, vy, vx = float(voxel_zyx[0]), float(voxel_zyx[1]), float(voxel_zyx[2])
        x_phys = vx * float(spacing[2])
        y_phys = vy * float(spacing[1])
        z_phys = vz * float(spacing[0])

        x_c = x_phys - float(center_mm[0])
        y_c = z_phys - float(center_mm[2])      # Superior-inferior vertical Y-up
        z_c = -(y_phys - float(center_mm[1]))   # Anterior-posterior Z
        return [round(x_c, 2), round(y_c, 2), round(z_c, 2)]

    def detect_landmarks(self, study_id: str) -> Dict[str, Any]:
        vol_data = self.volume_service.build_or_get_volume(study_id)
        volume: np.ndarray = vol_data["volume"]
        spacing: List[float] = vol_data["spacing"]
        origin: List[float] = vol_data["origin"]
        direction: List[float] = vol_data["direction"]
        mask: np.ndarray = self.segmentation_service.get_segmentation_mask(study_id)

        all_bone = np.argwhere(mask > 0)
        if len(all_bone) == 0:
            raise ValueError("Segmentation mask is empty; run bone segmentation before landmark detection.")

        center_voxel = np.mean(all_bone, axis=0)
        center_mm = np.array([
            center_voxel[2] * spacing[2],
            center_voxel[1] * spacing[1],
            center_voxel[0] * spacing[0],
        ], dtype=float)

        notes: List[str] = []
        is_ai = False
        model_name = None
        method_label = "Classical Anatomical Geometry Estimation"

        raw_landmarks: Dict[str, Dict[str, Any]] = {}

        if self.landmark_model.is_available():
            try:
                ai_preds = self.landmark_model.predict_landmarks_voxel(volume, tuple(spacing))
                is_ai = True
                model_name = self.landmark_model.model_name
                method_label = f"AI Landmark Model ({model_name})"
                raw_landmarks = ai_preds
                notes.append(f"Landmarks localized using trained checkpoint {model_name}.")
            except Exception as e:
                notes.append(f"AI landmark inference failed ({str(e)}); using classical geometry baseline.")

        if not raw_landmarks:
            raw_landmarks, geom_notes = self._estimate_classical_landmarks(mask, spacing)
            notes.extend(geom_notes)

        metadata_defs = {
            "distal_femur_center": ("Distal Femur Center", "femur", "Centroid of the distal femoral articular region."),
            "medial_femoral_condyle": ("Medial Femoral Condyle", "femur", "Medial aspect peak/centroid on the distal femoral condyle."),
            "lateral_femoral_condyle": ("Lateral Femoral Condyle", "femur", "Lateral aspect peak/centroid on the distal femoral condyle."),
            "proximal_tibia_center": ("Proximal Tibia Center", "tibia", "Centroid of the proximal tibial plateau region."),
            "medial_tibial_plateau": ("Medial Tibial Plateau", "tibia", "Medial articular plateau surface region."),
            "lateral_tibial_plateau": ("Lateral Tibial Plateau", "tibia", "Lateral articular plateau surface region."),
            "knee_joint_center": ("Approx. Knee Joint Center", "joint", "Midpoint between distal femur center and proximal tibia center."),
        }

        landmarks: List[AnatomicalLandmark] = []
        for lm_id, info in metadata_defs.items():
            if lm_id not in raw_landmarks:
                continue
            vz, vy, vx = raw_landmarks[lm_id]["voxel"]
            conf = raw_landmarks[lm_id].get("confidence")
            p_mm = self.voxel_to_patient_mm((vz, vy, vx), spacing, origin, direction)
            v_coords = self.voxel_to_viewer_coords((vz, vy, vx), spacing, center_mm)
            landmarks.append(
                AnatomicalLandmark(
                    id=lm_id,
                    name=info[0],
                    structure=info[1],
                    physical_coords_mm=p_mm,
                    viewer_coords=v_coords,
                    voxel_coords=[round(vz, 2), round(vy, 2), round(vx, 2)],
                    confidence=round(float(conf), 3) if conf is not None else None,
                    method=method_label,
                    is_ai=is_ai,
                    description=info[2],
                )
            )

        return {
            "study_id": study_id,
            "is_ai": is_ai,
            "method": method_label,
            "model_name": model_name,
            "coordinate_system": {
                "patient_space": "DICOM LPS (mm)",
                "origin_mm": origin,
                "spacing_dz_dy_dx_mm": spacing,
                "direction_cosines": direction,
                "viewer_space": "Three.js Y-up Centered (mm)",
                "viewer_center_offset_mm": [round(float(x), 2) for x in center_mm.tolist()],
            },
            "landmarks": landmarks,
            "notes": notes,
            "mask": mask,
            "spacing": spacing,
        }

    @staticmethod
    def _estimate_classical_landmarks(
        mask: np.ndarray, spacing: List[float]
    ) -> Tuple[Dict[str, Dict[str, Any]], List[str]]:
        """
        Classical geometry estimation from segmented Femur (1) and Tibia (2) masks.
        Determines joint-facing ends dynamically regardless of inferior/superior slice order.
        """
        notes: List[str] = [
            "No trained landmark AI model loaded in data/models/. Using Classical Anatomical Geometry Estimation."
        ]
        femur_pts = np.argwhere(mask == 1)
        tibia_pts = np.argwhere(mask == 2)

        if len(femur_pts) == 0 or len(tibia_pts) == 0:
            raise ValueError(
                "Both Femur and Tibia must be segmented separately to estimate knee landmarks."
            )

        femur_z_mean = float(np.mean(femur_pts[:, 0]))
        tibia_z_mean = float(np.mean(tibia_pts[:, 0]))

        # Determine which Z side faces the knee joint
        femur_toward_high_z = femur_z_mean < tibia_z_mean

        # 1. Distal Femur ROI (closest 20% of Z range toward joint)
        f_zmin, f_zmax = float(np.min(femur_pts[:, 0])), float(np.max(femur_pts[:, 0]))
        f_span = max(1.0, f_zmax - f_zmin)
        if femur_toward_high_z:
            f_distal_mask = femur_pts[:, 0] >= (f_zmax - 0.22 * f_span)
        else:
            f_distal_mask = femur_pts[:, 0] <= (f_zmin + 0.22 * f_span)
        f_distal = femur_pts[f_distal_mask]
        if len(f_distal) == 0:
            f_distal = femur_pts

        distal_femur_center = np.mean(f_distal, axis=0)

        # Split femoral condyles around distal femur X centroid (medial vs lateral)
        f_cx = float(distal_femur_center[2])
        f_left_pts = f_distal[f_distal[:, 2] < f_cx]
        f_right_pts = f_distal[f_distal[:, 2] >= f_cx]
        if len(f_left_pts) == 0:
            f_left_pts = f_distal
        if len(f_right_pts) == 0:
            f_right_pts = f_distal

        # Find articular peak condyles (closer to joint Z and centered in lateral/medial half)
        med_femoral_condyle = np.array([
            np.percentile(f_left_pts[:, 0], 70 if femur_toward_high_z else 30),
            np.mean(f_left_pts[:, 1]),
            np.percentile(f_left_pts[:, 2], 35),
        ])
        lat_femoral_condyle = np.array([
            np.percentile(f_right_pts[:, 0], 70 if femur_toward_high_z else 30),
            np.mean(f_right_pts[:, 1]),
            np.percentile(f_right_pts[:, 2], 65),
        ])

        # 2. Proximal Tibia ROI (closest 20% of Z range toward joint)
        t_zmin, t_zmax = float(np.min(tibia_pts[:, 0])), float(np.max(tibia_pts[:, 0]))
        t_span = max(1.0, t_zmax - t_zmin)
        if femur_toward_high_z:
            t_prox_mask = tibia_pts[:, 0] <= (t_zmin + 0.22 * t_span)
        else:
            t_prox_mask = tibia_pts[:, 0] >= (t_zmax - 0.22 * t_span)
        t_prox = tibia_pts[t_prox_mask]
        if len(t_prox) == 0:
            t_prox = tibia_pts

        proximal_tibia_center = np.mean(t_prox, axis=0)

        t_cx = float(proximal_tibia_center[2])
        t_left_pts = t_prox[t_prox[:, 2] < t_cx]
        t_right_pts = t_prox[t_prox[:, 2] >= t_cx]
        if len(t_left_pts) == 0:
            t_left_pts = t_prox
        if len(t_right_pts) == 0:
            t_right_pts = t_prox

        # Plateau surface lies at the extreme joint-facing edge of proximal tibia
        med_tibial_plateau = np.array([
            np.percentile(t_left_pts[:, 0], 20 if femur_toward_high_z else 80),
            np.mean(t_left_pts[:, 1]),
            np.percentile(t_left_pts[:, 2], 35),
        ])
        lat_tibial_plateau = np.array([
            np.percentile(t_right_pts[:, 0], 20 if femur_toward_high_z else 80),
            np.mean(t_right_pts[:, 1]),
            np.percentile(t_right_pts[:, 2], 65),
        ])

        # 3. Approximate Knee Joint Center = midpoint between distal femur articular apex and tibial plateau center
        f_apex_z = float(np.percentile(f_distal[:, 0], 90 if femur_toward_high_z else 10))
        t_plat_z = float(np.percentile(t_prox[:, 0], 10 if femur_toward_high_z else 90))
        knee_joint_center = np.array([
            0.5 * (f_apex_z + t_plat_z),
            0.5 * (distal_femur_center[1] + proximal_tibia_center[1]),
            0.5 * (distal_femur_center[2] + proximal_tibia_center[2]),
        ])

        notes.append(
            "Medial/Lateral condyle and plateau assignments use image X-axis symmetry; "
            "verify laterality (Left vs Right knee) against patient orientation."
        )

        landmarks_dict = {
            "distal_femur_center": {"voxel": distal_femur_center.tolist(), "confidence": None},
            "medial_femoral_condyle": {"voxel": med_femoral_condyle.tolist(), "confidence": None},
            "lateral_femoral_condyle": {"voxel": lat_femoral_condyle.tolist(), "confidence": None},
            "proximal_tibia_center": {"voxel": proximal_tibia_center.tolist(), "confidence": None},
            "medial_tibial_plateau": {"voxel": med_tibial_plateau.tolist(), "confidence": None},
            "lateral_tibial_plateau": {"voxel": lat_tibial_plateau.tolist(), "confidence": None},
            "knee_joint_center": {"voxel": knee_joint_center.tolist(), "confidence": None},
        }
        return landmarks_dict, notes
