import io
from typing import Dict, Any, Optional, List, Tuple
import numpy as np
from PIL import Image

from app.models.ai_model import KneeSegmentationModelInterface
from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.services.mesh_service import MeshService
from app.schemas.ai_intelligence import (
    UncertaintyResponse,
    UncertaintyRegionStats,
    UncertaintyMeshResponse,
)


LOW_THRESHOLD = 0.25
HIGH_THRESHOLD = 0.60


class UncertaintyService:
    """
    Computes and visualizes voxel-level segmentation uncertainty from genuine AI
    class probability distributions (predictive entropy / Monte Carlo dropout).

    Never fabricates uncertainty values from deterministic binary masks.
    When no trained AI segmentation model inference is available, returns an explicit
    'unavailable' status with instructions for model configuration.
    """

    def __init__(
        self,
        volume_service: VolumeService,
        segmentation_service: SegmentationService,
        mesh_service: MeshService,
    ):
        self.volume_service = volume_service
        self.segmentation_service = segmentation_service
        self.mesh_service = mesh_service
        self._summary_cache: Dict[str, UncertaintyResponse] = {}

    def compute_uncertainty_summary(
        self,
        study_id: str,
        moderate_threshold: float = LOW_THRESHOLD,
        high_threshold: float = HIGH_THRESHOLD,
    ) -> UncertaintyResponse:
        """
        Compute voxel-level predictive entropy statistics across the segmented anatomy
        and identify axial slices with high uncertainty requiring manual inspection.
        """
        prob_data = self.segmentation_service.get_probability_data(study_id)
        if not prob_data or prob_data.get("entropy") is None:
            return UncertaintyResponse(
                study_id=study_id,
                available=False,
                status="unavailable",
                method="Unavailable (Requires AI Probability Maps)",
                is_ai=False,
                model_name=None,
                thresholds={"moderate": moderate_threshold, "high": high_threshold},
                stats=UncertaintyRegionStats(),
                high_uncertainty_slices_axial=[],
                explanation=(
                    "AI uncertainty estimation is unavailable until a trained MONAI/PyTorch "
                    "segmentation model checkpoint is supplied in data/models/ and executed in AI mode. "
                    "Classical HU thresholding produces deterministic binary masks without probability distributions."
                ),
            )

        entropy = prob_data["entropy"].astype(np.float32)
        if prob_data.get("probabilities") is not None and entropy is None:
            entropy = KneeSegmentationModelInterface.compute_predictive_entropy(
                prob_data["probabilities"]
            )

        # Restrict statistics to non-air anatomical region or segmented foreground + margin
        # so empty air corners don't dilute mean uncertainty
        mask = self.segmentation_service.get_segmentation_mask(study_id)
        roi = mask > 0
        if np.sum(roi) == 0:
            roi = np.ones_like(entropy, dtype=bool)

        roi_vals = entropy[roi]
        low_count = int(np.sum(roi_vals < moderate_threshold))
        mod_count = int(np.sum((roi_vals >= moderate_threshold) & (roi_vals < high_threshold)))
        high_count = int(np.sum(roi_vals >= high_threshold))
        total = max(1, low_count + mod_count + high_count)

        # Find top axial slices containing highest concentration of high-uncertainty voxels
        high_map = (entropy >= high_threshold) & roi
        per_slice_high = np.sum(high_map, axis=(1, 2))
        top_slices = [
            int(idx)
            for idx in np.argsort(per_slice_high)[::-1]
            if per_slice_high[idx] > 0
        ][:10]

        method_label = (
            "Monte Carlo Dropout Predictive Entropy"
            if prob_data.get("method") == "mc_dropout_entropy"
            else "Predictive Entropy (Softmax Probability Map)"
        )

        resp = UncertaintyResponse(
            study_id=study_id,
            available=True,
            status="available",
            method=method_label,
            is_ai=True,
            model_name=prob_data.get("model_name"),
            thresholds={"moderate": moderate_threshold, "high": high_threshold},
            stats=UncertaintyRegionStats(
                low_uncertainty_voxels=low_count,
                moderate_uncertainty_voxels=mod_count,
                high_uncertainty_voxels=high_count,
                low_pct=round(low_count / total * 100.0, 2),
                moderate_pct=round(mod_count / total * 100.0, 2),
                high_pct=round(high_count / total * 100.0, 2),
                mean_entropy=round(float(np.mean(roi_vals)), 4),
                max_entropy=round(float(np.max(roi_vals)), 4),
                p95_entropy=round(float(np.percentile(roi_vals, 95)), 4),
            ),
            high_uncertainty_slices_axial=sorted(top_slices),
            explanation=(
                f"Computed normalized Shannon entropy across {total:,} anatomical voxels using {method_label}. "
                f"{round(high_count / total * 100.0, 2)}% of voxels exhibit high ambiguity (H >= {high_threshold:.2f})."
            ),
        )
        self._summary_cache[study_id] = resp
        return resp

    def render_uncertainty_slice_overlay(
        self,
        study_id: str,
        plane: str = "axial",
        slice_idx: int = 0,
        high_only: bool = False,
        moderate_threshold: float = LOW_THRESHOLD,
        high_threshold: float = HIGH_THRESHOLD,
    ) -> bytes:
        """
        Render an RGBA PNG heatmap overlay synchronized pixel-for-pixel with
        VolumeService.extract_orthogonal_slice().
        """
        prob_data = self.segmentation_service.get_probability_data(study_id)
        vol_data = self.volume_service.build_or_get_volume(study_id)
        volume = vol_data["volume"]
        spacing = vol_data["spacing"]
        Z, Y, X = volume.shape

        plane_l = plane.lower()
        if plane_l == "axial":
            idx = int(np.clip(slice_idx, 0, Z - 1))
            aspect_ratio = spacing[1] / spacing[2]
            shape_2d = (Y, X)
        elif plane_l == "coronal":
            idx = int(np.clip(slice_idx, 0, Y - 1))
            aspect_ratio = spacing[0] / spacing[2]
            shape_2d = (Z, X)
        elif plane_l == "sagittal":
            idx = int(np.clip(slice_idx, 0, X - 1))
            aspect_ratio = spacing[0] / spacing[1]
            shape_2d = (Z, Y)
        else:
            raise ValueError(f"Unknown plane '{plane}'")

        # If unavailable, return fully transparent image of exact target aspect
        if not prob_data or prob_data.get("entropy") is None:
            rgba = np.zeros((shape_2d[0], shape_2d[1], 4), dtype=np.uint8)
        else:
            entropy = prob_data["entropy"]
            if plane_l == "axial":
                slice_ent = entropy[idx, :, :]
            elif plane_l == "coronal":
                slice_ent = entropy[::-1, idx, :]
            else:
                slice_ent = entropy[::-1, :, idx]

            rgba = np.zeros((slice_ent.shape[0], slice_ent.shape[1], 4), dtype=np.uint8)

            # High uncertainty: Rose/Red (#EF4444 -> 239, 68, 68)
            high_mask = slice_ent >= high_threshold
            rgba[high_mask] = [239, 68, 68, 220]

            if not high_only:
                # Moderate uncertainty: Amber (#F59E0B -> 245, 158, 11)
                mod_mask = (slice_ent >= moderate_threshold) & (slice_ent < high_threshold)
                rgba[mod_mask] = [245, 158, 11, 165]

                # Low uncertainty (within slight non-zero ambiguity > 0.05): Cyan (#0EA5E9 -> 14, 165, 233)
                low_mask = (slice_ent >= 0.05) & (slice_ent < moderate_threshold)
                rgba[low_mask] = [14, 165, 233, 60]

        orig_h, orig_w = rgba.shape[0], rgba.shape[1]
        target_h = (
            int(round(orig_h * aspect_ratio))
            if aspect_ratio > 1.05 or aspect_ratio < 0.95
            else orig_h
        )
        pil_img = Image.fromarray(rgba, mode="RGBA")
        if target_h != orig_h:
            pil_img = pil_img.resize((orig_w, target_h), resample=Image.Resampling.NEAREST)

        buf = io.BytesIO()
        pil_img.save(buf, format="PNG")
        return buf.getvalue()

    def get_mesh_uncertainty_overlay(
        self,
        study_id: str,
        high_only: bool = False,
        moderate_threshold: float = LOW_THRESHOLD,
        high_threshold: float = HIGH_THRESHOLD,
    ) -> UncertaintyMeshResponse:
        """
        Sample voxel-level entropy back onto 3D mesh vertices in physical space
        for synchronized 3D femur/tibia uncertainty visualization.
        """
        prob_data = self.segmentation_service.get_probability_data(study_id)
        if not prob_data or prob_data.get("entropy") is None:
            return UncertaintyMeshResponse(
                study_id=study_id,
                available=False,
                status="unavailable",
                structures={},
                explanation="AI uncertainty 3D vertex mapping unavailable without probability maps.",
            )

        mesh_resp = self.mesh_service.get_mesh_cached(study_id)
        if not mesh_resp or not mesh_resp.threejs_data:
            return UncertaintyMeshResponse(
                study_id=study_id,
                available=False,
                status="no_mesh",
                structures={},
                explanation="Generate 3D meshes first before mapping surface uncertainty.",
            )

        vol_data = self.volume_service.build_or_get_volume(study_id)
        spacing = vol_data["spacing"]  # [dz, dy, dx]
        entropy = prob_data["entropy"]
        mask = self.segmentation_service.get_segmentation_mask(study_id)
        Z, Y, X = entropy.shape

        all_bone_voxels = np.argwhere(mask > 0)
        center_voxel = np.mean(all_bone_voxels, axis=0)
        center_mm = np.array([
            center_voxel[2] * spacing[2],
            center_voxel[1] * spacing[1],
            center_voxel[0] * spacing[0],
        ], dtype=float)

        structures_out: Dict[str, Dict[str, Any]] = {}
        for struct_key, data in mesh_resp.threejs_data.items():
            pos = np.array(data["positions"], dtype=np.float32).reshape(-1, 3)
            # Invert Three.js centered transform back to voxel indices [z, y, x]:
            # x_centered = x_phys - center_mm[0]
            # y_centered = z_phys - center_mm[2]
            # z_centered = -(y_phys - center_mm[1])
            x_phys = pos[:, 0] + center_mm[0]
            z_phys = pos[:, 1] + center_mm[2]
            y_phys = -pos[:, 2] + center_mm[1]

            vx = np.clip(np.round(x_phys / spacing[2]).astype(int), 0, X - 1)
            vy = np.clip(np.round(y_phys / spacing[1]).astype(int), 0, Y - 1)
            vz = np.clip(np.round(z_phys / spacing[0]).astype(int), 0, Z - 1)

            vert_ent = entropy[vz, vy, vx]
            colors = np.zeros((len(vert_ent), 3), dtype=np.float32)

            # Default low uncertainty color: cool cyan/slate
            if high_only:
                colors[:] = [0.35, 0.45, 0.55]  # muted neutral slate
            else:
                colors[:] = [0.06, 0.65, 0.91]  # cyan-500

            if not high_only:
                mod_idx = (vert_ent >= moderate_threshold) & (vert_ent < high_threshold)
                colors[mod_idx] = [0.96, 0.62, 0.04]  # amber-500

            high_idx = vert_ent >= high_threshold
            colors[high_idx] = [0.94, 0.27, 0.27]  # red-500

            structures_out[struct_key] = {
                "vertex_entropy": np.round(vert_ent, 4).tolist(),
                "vertex_colors": np.round(colors.flatten(), 4).tolist(),
                "high_uncertainty_vertices": int(np.sum(high_idx)),
            }

        return UncertaintyMeshResponse(
            study_id=study_id,
            available=True,
            status="available",
            structures=structures_out,
            explanation="Mapped voxel predictive entropy onto 3D surface mesh vertices.",
        )
