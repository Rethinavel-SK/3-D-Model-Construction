import math
from typing import Dict, Any, List, Optional
import numpy as np

from app.services.landmark_detection_service import LandmarkDetectionService
from app.schemas.ai_intelligence import (
    AnatomicalLandmark,
    AnatomicalMeasurement,
    LandmarkAnalysisResponse,
)


class AnatomicalMeasurementService:
    """
    Computes approximate geometric measurements (in mm and degrees) from detected
    knee anatomical landmarks and segmented bone principal axes.

    All outputs are explicitly labeled as approximate non-clinical measurements
    requiring validation against radiographic reference standards.
    """

    def __init__(self, landmark_service: LandmarkDetectionService):
        self.landmark_service = landmark_service
        self._cache: Dict[str, LandmarkAnalysisResponse] = {}

    @staticmethod
    def _euclidean_mm(p1: List[float], p2: List[float]) -> float:
        return float(np.linalg.norm(np.array(p1, dtype=float) - np.array(p2, dtype=float)))

    @staticmethod
    def _principal_axis_and_length_mm(
        mask: np.ndarray, label_id: int, spacing: List[float]
    ) -> Optional[Dict[str, Any]]:
        """Compute PCA primary anatomical axis and reconstructed segment extent in mm."""
        pts = np.argwhere(mask == label_id)
        if len(pts) < 20:
            return None
        # Convert [z, y, x] to physical mm [x_mm, y_mm, z_mm]
        pts_mm = np.column_stack([
            pts[:, 2] * spacing[2],
            pts[:, 1] * spacing[1],
            pts[:, 0] * spacing[0],
        ])
        mean = np.mean(pts_mm, axis=0)
        centered = pts_mm - mean
        cov = np.cov(centered, rowvar=False)
        eigvals, eigvecs = np.linalg.eigh(cov)
        axis = eigvecs[:, int(np.argmax(eigvals))]
        # Ensure axis points roughly superiorly (+Z or -Z aligned consistently)
        if axis[2] < 0:
            axis = -axis
        proj = centered @ axis
        length_mm = float(np.max(proj) - np.min(proj))
        p_start = mean + float(np.min(proj)) * axis
        p_end = mean + float(np.max(proj)) * axis
        return {
            "axis": axis / max(float(np.linalg.norm(axis)), 1e-6),
            "length_mm": length_mm,
            "p_start_mm": p_start,
            "p_end_mm": p_end,
            "centroid_mm": mean,
        }

    def analyze_anatomy(self, study_id: str) -> LandmarkAnalysisResponse:
        det = self.landmark_service.detect_landmarks(study_id)
        landmarks: List[AnatomicalLandmark] = det["landmarks"]
        mask: np.ndarray = det["mask"]
        spacing: List[float] = det["spacing"]
        center_offset = np.array(det["coordinate_system"]["viewer_center_offset_mm"], dtype=float)

        lm_map: Dict[str, AnatomicalLandmark] = {lm.id: lm for lm in landmarks}
        measurements: List[AnatomicalMeasurement] = []

        def to_viewer(p_mm: np.ndarray) -> List[float]:
            return [
                round(float(p_mm[0] - center_offset[0]), 2),
                round(float(p_mm[2] - center_offset[2]), 2),
                round(float(-(p_mm[1] - center_offset[1])), 2),
            ]

        # 1. Femoral Intercondylar Width (Medial <-> Lateral Condyle)
        if "medial_femoral_condyle" in lm_map and "lateral_femoral_condyle" in lm_map:
            mfc = lm_map["medial_femoral_condyle"]
            lfc = lm_map["lateral_femoral_condyle"]
            dist = self._euclidean_mm(mfc.physical_coords_mm, lfc.physical_coords_mm)
            measurements.append(AnatomicalMeasurement(
                id="femoral_condyle_width",
                name="Approx. Femoral Condylar Span",
                value=round(dist, 2),
                unit="mm",
                landmark_ids=[mfc.id, lfc.id],
                line_segments_viewer=[[mfc.viewer_coords, lfc.viewer_coords]],
                approximate_non_clinical=True,
                explanation="Euclidean distance between estimated medial and lateral femoral condyle regions.",
            ))

        # 2. Tibial Plateau Width
        if "medial_tibial_plateau" in lm_map and "lateral_tibial_plateau" in lm_map:
            mtp = lm_map["medial_tibial_plateau"]
            ltp = lm_map["lateral_tibial_plateau"]
            dist = self._euclidean_mm(mtp.physical_coords_mm, ltp.physical_coords_mm)
            measurements.append(AnatomicalMeasurement(
                id="tibial_plateau_width",
                name="Approx. Tibial Plateau Span",
                value=round(dist, 2),
                unit="mm",
                landmark_ids=[mtp.id, ltp.id],
                line_segments_viewer=[[mtp.viewer_coords, ltp.viewer_coords]],
                approximate_non_clinical=True,
                explanation="Euclidean distance between estimated medial and lateral tibial plateau regions.",
            ))

        # 3. Distal Femur Center <-> Proximal Tibia Center (Joint Region Span)
        if "distal_femur_center" in lm_map and "proximal_tibia_center" in lm_map:
            dfc = lm_map["distal_femur_center"]
            ptc = lm_map["proximal_tibia_center"]
            dist = self._euclidean_mm(dfc.physical_coords_mm, ptc.physical_coords_mm)
            measurements.append(AnatomicalMeasurement(
                id="joint_center_distance",
                name="Approx. Trans-Articular Center Distance",
                value=round(dist, 2),
                unit="mm",
                landmark_ids=[dfc.id, ptc.id],
                line_segments_viewer=[[dfc.viewer_coords, ptc.viewer_coords]],
                approximate_non_clinical=True,
                explanation="3D distance between distal femoral centroid and proximal tibial centroid across the knee joint.",
            ))

        # 4. Reconstructed Femur & Tibia Segment Lengths + Mechanical Alignment Angle via PCA
        femur_pca = self._principal_axis_and_length_mm(mask, 1, spacing)
        tibia_pca = self._principal_axis_and_length_mm(mask, 2, spacing)

        if femur_pca:
            measurements.append(AnatomicalMeasurement(
                id="femur_segment_length",
                name="Reconstructed Femur Segment Length",
                value=round(femur_pca["length_mm"], 2),
                unit="mm",
                landmark_ids=["distal_femur_center"],
                line_segments_viewer=[[to_viewer(femur_pca["p_start_mm"]), to_viewer(femur_pca["p_end_mm"])]],
                approximate_non_clinical=True,
                explanation="Extent of the segmented distal femur along its primary PCA bone axis within scan FOV.",
            ))

        if tibia_pca:
            measurements.append(AnatomicalMeasurement(
                id="tibia_segment_length",
                name="Reconstructed Tibia Segment Length",
                value=round(tibia_pca["length_mm"], 2),
                unit="mm",
                landmark_ids=["proximal_tibia_center"],
                line_segments_viewer=[[to_viewer(tibia_pca["p_start_mm"]), to_viewer(tibia_pca["p_end_mm"])]],
                approximate_non_clinical=True,
                explanation="Extent of the segmented proximal tibia along its primary PCA bone axis within scan FOV.",
            ))

        # 5. Approximate Tibial Plateau Orientation (Angle relative to axial transverse plane)
        if "medial_tibial_plateau" in lm_map and "lateral_tibial_plateau" in lm_map:
            mtp_v = np.array(lm_map["medial_tibial_plateau"].viewer_coords, dtype=float)
            ltp_v = np.array(lm_map["lateral_tibial_plateau"].viewer_coords, dtype=float)
            plat_vec = ltp_v - mtp_v
            horiz_norm = float(math.hypot(plat_vec[0], plat_vec[2]))
            slope_deg = float(math.degrees(math.atan2(abs(plat_vec[1]), max(horiz_norm, 1e-5))))
            measurements.append(AnatomicalMeasurement(
                id="tibial_plateau_tilt",
                name="Approx. Tibial Plateau Coronal Tilt",
                value=round(slope_deg, 2),
                unit="deg",
                landmark_ids=["medial_tibial_plateau", "lateral_tibial_plateau"],
                line_segments_viewer=[],
                approximate_non_clinical=True,
                explanation="Approximate tilt angle of the estimated tibial plateau line relative to the transverse axial plane.",
            ))

        # 6. Approximate Femur-Tibia Axis Angle
        if femur_pca and tibia_pca:
            dot = float(np.clip(np.dot(femur_pca["axis"], tibia_pca["axis"]), -1.0, 1.0))
            angle_deg = float(math.degrees(math.acos(abs(dot))))
            measurements.append(AnatomicalMeasurement(
                id="femur_tibia_axis_angle",
                name="Approx. Femoral-Tibial Axis Deviation",
                value=round(angle_deg, 2),
                unit="deg",
                landmark_ids=["distal_femur_center", "knee_joint_center", "proximal_tibia_center"],
                line_segments_viewer=[],
                approximate_non_clinical=True,
                explanation="Approximate angle between reconstructed distal femur and proximal tibia PCA shaft axes.",
            ))

        resp = LandmarkAnalysisResponse(
            study_id=study_id,
            status="completed",
            method=det["method"],
            is_ai=det["is_ai"],
            model_name=det["model_name"],
            coordinate_system=det["coordinate_system"],
            landmarks=landmarks,
            measurements=measurements,
            notes=det["notes"],
        )
        self._cache[study_id] = resp
        return resp

    def get_cached(self, study_id: str) -> Optional[LandmarkAnalysisResponse]:
        return self._cache.get(study_id)
