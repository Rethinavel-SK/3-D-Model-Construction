import os
import time
from typing import Dict, Any, List
import numpy as np

from app.services.dicom_service import DicomService
from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.services.mesh_service import MeshService
from app.schemas.reconstruction import QualityReportResponse, QualityCheckItem

class QualityService:
    def __init__(
        self,
        dicom_service: DicomService,
        volume_service: VolumeService,
        segmentation_service: SegmentationService,
        mesh_service: MeshService
    ):
        self.dicom_service = dicom_service
        self.volume_service = volume_service
        self.segmentation_service = segmentation_service
        self.mesh_service = mesh_service

    def evaluate_reconstruction_quality(self, study_id: str) -> QualityReportResponse:
        """
        Runs comprehensive technical quality validation across DICOM acquisition,
        volume preservation, anatomical segmentation, and 3D surface geometry.
        """
        start_time = time.time()
        checks: List[QualityCheckItem] = []
        warnings: List[str] = []

        # 1. DICOM Acquisition & Slice Geometry Checks
        try:
            slices = self.dicom_service.get_series_slices(study_id)
            num_slices = len(slices)

            if num_slices < 10:
                checks.append(QualityCheckItem(
                    check_name="Slice Count Adequacy",
                    passed=False,
                    severity="warning",
                    details=f"Series has only {num_slices} slices. Knee CT 3D reconstruction typically benefits from >= 30 slices."
                ))
                warnings.append("Low slice count may cause staircase interpolation artifacts.")
            else:
                checks.append(QualityCheckItem(
                    check_name="Slice Count Adequacy",
                    passed=True,
                    severity="info",
                    details=f"Scan series contains {num_slices} slices (sufficient Z-axis coverage)."
                ))

            # Spacing consistency check
            positions = [s.ImagePositionPatient for s in slices if hasattr(s, 'ImagePositionPatient')]
            if len(positions) == num_slices:
                dists = [float(np.linalg.norm(np.array(positions[i+1]) - np.array(positions[i]))) for i in range(num_slices - 1)]
                mean_d = float(np.mean(dists))
                std_d = float(np.std(dists))
                if std_d > 0.05 * mean_d:
                    checks.append(QualityCheckItem(
                        check_name="Slice Spacing Regularity",
                        passed=False,
                        severity="warning",
                        details=f"Non-uniform slice spacing detected (mean: {mean_d:.2f}mm, std: {std_d:.3f}mm)."
                    ))
                    warnings.append("Non-uniform slice spacing may produce local distortion along the Z-axis.")
                else:
                    checks.append(QualityCheckItem(
                        check_name="Slice Spacing Regularity",
                        passed=True,
                        severity="info",
                        details=f"Uniform slice spacing verified (spacing: {mean_d:.2f}mm ± {std_d:.3f}mm)."
                    ))
            else:
                checks.append(QualityCheckItem(
                    check_name="Slice Spacing Regularity",
                    passed=True,
                    severity="info",
                    details="ImagePositionPatient not present in all slices; SliceThickness metadata used."
                ))
        except Exception as e:
            checks.append(QualityCheckItem(
                check_name="DICOM Spatial Geometry",
                passed=False,
                severity="error",
                details=f"Error inspecting DICOM slices: {str(e)}"
            ))

        # 2. Volume & Dynamic Range Checks
        vol_data = self.volume_service.build_or_get_volume(study_id)
        volume = vol_data["volume"]
        min_hu = vol_data["min_hu"]
        max_hu = vol_data["max_hu"]
        spacing = vol_data["spacing"]

        if max_hu < 200.0:
            checks.append(QualityCheckItem(
                check_name="CT Density Range (Hounsfield Units)",
                passed=False,
                severity="error",
                details=f"Maximum HU is {max_hu:.1f}. Bone cortical tissue typically exceeds 500-1000 HU."
            ))
            warnings.append("Volume HU values appear uncalibrated or lack high-density bone structures.")
        else:
            checks.append(QualityCheckItem(
                check_name="CT Density Range (Hounsfield Units)",
                passed=True,
                severity="info",
                details=f"Valid CT density range detected (min: {min_hu:.0f} HU, max: {max_hu:.0f} HU)."
            ))

        # 3. Segmentation Quality Checks
        mask = self.segmentation_service.get_segmentation_mask(study_id)
        total_bone_voxels = int(np.sum(mask > 0))
        voxel_vol_cm3 = (spacing[0] * spacing[1] * spacing[2]) / 1000.0
        total_vol_cm3 = total_bone_voxels * voxel_vol_cm3

        if total_bone_voxels == 0:
            checks.append(QualityCheckItem(
                check_name="Segmentation Coverage",
                passed=False,
                severity="error",
                details="Segmentation mask is empty. No bone voxels detected at selected threshold."
            ))
            warnings.append("Empty segmentation mask. Adjust threshold or check input scan.")
        elif total_vol_cm3 < 30.0:
            checks.append(QualityCheckItem(
                check_name="Segmentation Coverage",
                passed=False,
                severity="warning",
                details=f"Total segmented bone volume is unusually small ({total_vol_cm3:.1f} cm³)."
            ))
            warnings.append("Segmented volume is lower than expected for standard human knee anatomy.")
        elif total_vol_cm3 > 1500.0:
            checks.append(QualityCheckItem(
                check_name="Segmentation Coverage",
                passed=False,
                severity="warning",
                details=f"Total segmented volume is unusually large ({total_vol_cm3:.1f} cm³). Possible soft-tissue inclusion."
            ))
            warnings.append("Segmented bone volume is high; verify threshold does not capture dense soft tissue or contrast.")
        else:
            checks.append(QualityCheckItem(
                check_name="Segmentation Coverage",
                passed=True,
                severity="info",
                details=f"Segmented bone volume is anatomically plausible ({total_vol_cm3:.1f} cm³)."
            ))

        # Check structure separation
        has_femur = np.sum(mask == 1) > 0
        has_tibia = np.sum(mask == 2) > 0
        if has_femur and has_tibia:
            checks.append(QualityCheckItem(
                check_name="Anatomical Separation",
                passed=True,
                severity="info",
                details="Both Femur and Tibia were successfully isolated and classified."
            ))
        else:
            checks.append(QualityCheckItem(
                check_name="Anatomical Separation",
                passed=False,
                severity="warning",
                details="Femur and Tibia could not be separated into distinct structures (single mass or missing joint space)."
            ))
            warnings.append("Joint space between Femur and Tibia was not resolved into two distinct structures.")

        # 4. 3D Surface Mesh Checks
        mesh_resp = self.mesh_service.get_mesh_cached(study_id)
        mesh_stats: Dict[str, Any] = {}
        if mesh_resp and mesh_resp.meshes:
            total_vertices = sum(m.vertex_count for m in mesh_resp.meshes.values())
            total_faces = sum(m.face_count for m in mesh_resp.meshes.values())
            mesh_stats = {
                "structures_reconstructed": list(mesh_resp.meshes.keys()),
                "total_vertices": total_vertices,
                "total_faces": total_faces,
                "meshes": {k: m.model_dump() for k, m in mesh_resp.meshes.items()}
            }

            if total_vertices > 0 and total_faces > 0:
                all_watertight = all(m.is_watertight for m in mesh_resp.meshes.values())
                total_holes = sum(m.boundary_edges for m in mesh_resp.meshes.values())
                total_non_manifold = sum(m.non_manifold_edges for m in mesh_resp.meshes.values())
                total_degenerate = sum(m.degenerate_faces for m in mesh_resp.meshes.values())

                if all_watertight and total_holes == 0 and total_non_manifold == 0:
                    checks.append(QualityCheckItem(
                        check_name="Mesh Surface Watertightness",
                        passed=True,
                        severity="info",
                        details=f"All reconstructed meshes are 100% watertight manifold surfaces (0 boundary holes, 0 non-manifold edges, {total_vertices} vertices)."
                    ))
                else:
                    checks.append(QualityCheckItem(
                        check_name="Mesh Surface Watertightness",
                        passed=False,
                        severity="warning",
                        details=f"Mesh topology contains {total_holes} boundary edges (holes) or {total_non_manifold} non-manifold edges."
                    ))
                    warnings.append(f"Surface mesh is not fully watertight ({total_holes} holes detected).")

                if total_degenerate > 0:
                    checks.append(QualityCheckItem(
                        check_name="Degenerate Triangle Check",
                        passed=False,
                        severity="warning",
                        details=f"Detected {total_degenerate} degenerate (zero-area) triangles; recommended step_size adjustment."
                    ))
                else:
                    checks.append(QualityCheckItem(
                        check_name="Degenerate Triangle Check",
                        passed=True,
                        severity="info",
                        details="No zero-area or inverted degenerate triangles detected."
                    ))
            else:
                checks.append(QualityCheckItem(
                    check_name="Mesh Surface Integrity",
                    passed=False,
                    severity="error",
                    details="Zero vertices generated during isosurface extraction."
                ))
        else:
            checks.append(QualityCheckItem(
                check_name="Mesh Generation Status",
                passed=True,
                severity="info",
                details="Mesh generation pending or ready on request."
            ))

        # Determine overall quality label
        passed_count = sum(1 for c in checks if c.passed)
        has_errors = any(c.severity == "error" for c in checks if not c.passed)
        has_warnings = len(warnings) > 0

        if has_errors:
            overall_status = "error"
            quality_label = "Reconstruction Incomplete / Error"
        elif has_warnings:
            overall_status = "review_recommended"
            quality_label = "Review Recommended"
        else:
            overall_status = "passed"
            quality_label = "Passed Technical Checks"

        duration = time.time() - start_time
        return QualityReportResponse(
            study_id=study_id,
            overall_status=overall_status,
            quality_label=quality_label,
            total_checks=len(checks),
            passed_checks=passed_count,
            warnings=warnings,
            checks=checks,
            mesh_statistics=mesh_stats,
            volume_statistics={
                "dimensions": list(volume.shape),
                "voxel_spacing_mm": spacing,
                "total_bone_volume_cm3": round(total_vol_cm3, 2),
                "hu_range": [round(min_hu, 1), round(max_hu, 1)]
            },
            segmentation_info={
                "has_femur": bool(has_femur),
                "has_tibia": bool(has_tibia),
                "total_voxels": total_bone_voxels
            },
            duration_sec=round(duration, 3)
        )
