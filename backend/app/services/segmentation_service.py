import os
import time
from typing import Dict, Any, Optional, List, Tuple
import numpy as np
from scipy import ndimage

from app.services.volume_service import VolumeService
from app.models.ai_model import KneeSegmentationModelInterface, discover_available_models
from app.schemas.reconstruction import SegmentationRequest, SegmentationResponse, StructureInfo

class SegmentationService:
    def __init__(self, volume_service: VolumeService, processed_dir: str = "data/processed"):
        self.volume_service = volume_service
        self.processed_dir = processed_dir
        self._mask_cache: Dict[str, Dict[str, Any]] = {}
        # Cache of genuine AI probability maps & entropy per study
        self._probability_cache: Dict[str, Dict[str, Any]] = {}
        # Undo history for manual edits: study_id -> list of previous mask copies
        self._undo_history: Dict[str, List[np.ndarray]] = {}

    def get_mask_path(self, study_id: str) -> str:
        folder = os.path.join(self.processed_dir, study_id)
        os.makedirs(folder, exist_ok=True)
        return os.path.join(folder, "segmentation.npz")

    def get_probability_path(self, study_id: str) -> str:
        folder = os.path.join(self.processed_dir, study_id)
        os.makedirs(folder, exist_ok=True)
        return os.path.join(folder, "uncertainty_probs.npz")

    def get_probability_data(self, study_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve genuine AI softmax probability / entropy maps if cached."""
        if study_id in self._probability_cache:
            return self._probability_cache[study_id]
        prob_path = self.get_probability_path(study_id)
        if os.path.exists(prob_path):
            try:
                loaded = np.load(prob_path, allow_pickle=True)
                data = {
                    "entropy": loaded["entropy"],
                    "probabilities": loaded["probabilities"] if "probabilities" in loaded else None,
                    "method": str(loaded["method"]) if "method" in loaded else "predictive_entropy",
                    "model_name": str(loaded["model_name"]) if "model_name" in loaded else "Knee-UNet-3D-MONAI",
                }
                self._probability_cache[study_id] = data
                return data
            except Exception:
                return None
        return None

    def _clear_probability_cache(self, study_id: str) -> None:
        if study_id in self._probability_cache:
            del self._probability_cache[study_id]
        prob_path = self.get_probability_path(study_id)
        if os.path.exists(prob_path):
            try:
                os.remove(prob_path)
            except Exception:
                pass

    def run_segmentation(self, study_id: str, request: SegmentationRequest) -> SegmentationResponse:
        """
        Executes anatomical segmentation on the 3D volume.
        Supports Mode 1 (Classical Threshold with anatomical separation) and Mode 2 (AI segmentation).
        """
        start_time = time.time()
        vol_data = self.volume_service.build_or_get_volume(study_id)
        volume: np.ndarray = vol_data["volume"] # [Z, Y, X] HU
        spacing = vol_data["spacing"]          # [dz, dy, dx] mm
        voxel_vol_cm3 = (spacing[0] * spacing[1] * spacing[2]) / 1000.0

        notes: List[str] = []
        is_ai = False
        model_name = None
        model_version = None
        uncertainty_available = False
        confidence_score = None

        if request.method == "ai":
            # Check if AI model checkpoint is available
            models_info = discover_available_models()
            if models_info["ai_active"]:
                ai_interface = KneeSegmentationModelInterface(models_info["active_checkpoint"])
                try:
                    ai_out = ai_interface.predict_with_probabilities(volume, tuple(spacing))
                    seg_mask = ai_out["labels"]
                    probs = ai_out["probabilities"]
                    uncertainty = ai_out["entropy"]
                    is_ai = True
                    model_name = ai_interface.model_metadata["name"]
                    model_version = ai_interface.model_metadata["version"]
                    if uncertainty is not None:
                        uncertainty_available = True
                        confidence_score = float(1.0 - np.clip(np.mean(uncertainty), 0, 1))
                        prob_payload = {
                            "entropy": uncertainty.astype(np.float32),
                            "probabilities": probs.astype(np.float16),
                            "method": ai_out["method"],
                            "model_name": model_name,
                        }
                        self._probability_cache[study_id] = prob_payload
                        np.savez_compressed(
                            self.get_probability_path(study_id),
                            entropy=prob_payload["entropy"],
                            probabilities=prob_payload["probabilities"],
                            method=prob_payload["method"],
                            model_name=model_name,
                        )
                    notes.append(f"AI segmentation completed using {model_name} v{model_version} (probability maps preserved).")
                except Exception as e:
                    notes.append(f"AI segmentation failed: {str(e)}. Automatically falling back to classical bone threshold segmentation.")
                    seg_mask = self._classical_threshold_segmentation(volume, spacing, request)
                    self._clear_probability_cache(study_id)
                    notes.append("Applied classical bone threshold segmentation fallback.")
            else:
                notes.append("No compatible AI checkpoint found in data/models/. Using classical anatomical thresholding pipeline.")
                notes.append("To activate AI mode, supply a MONAI-compatible knee segmentation checkpoint.")
                seg_mask = self._classical_threshold_segmentation(volume, spacing, request)
                self._clear_probability_cache(study_id)
        else:
            # Mode 1: Classical Thresholding
            seg_mask = self._classical_threshold_segmentation(volume, spacing, request)
            self._clear_probability_cache(study_id)
            notes.append("Segmented using classical Hounsfield Unit thresholding and anatomical morphology.")

        # Calculate structure statistics
        # Labels: 1 = Femur, 2 = Tibia/Fibula, 3 = Patella (or other bone)
        structures: List[StructureInfo] = []
        label_definitions = [
            (1, "Femur", "#38BDF8"),       # Cyan
            (2, "Tibia", "#34D399"),       # Emerald
            (3, "Patella", "#FBBF24"),     # Amber
        ]

        for label_id, name, color in label_definitions:
            voxel_count = int(np.sum(seg_mask == label_id))
            vol_cm3 = float(voxel_count * voxel_vol_cm3)
            if voxel_count > 0:
                structures.append(StructureInfo(
                    label_id=label_id,
                    name=name,
                    color=color,
                    voxel_count=voxel_count,
                    volume_cm3=round(vol_cm3, 2)
                ))

        # If no structures were separated (e.g. separate_bones was False), label 1 is All Bone
        if not structures and np.sum(seg_mask > 0) > 0:
            total_voxels = int(np.sum(seg_mask > 0))
            structures.append(StructureInfo(
                label_id=1,
                name="Bone Structure",
                color="#38BDF8",
                voxel_count=total_voxels,
                volume_cm3=round(total_voxels * voxel_vol_cm3, 2)
            ))

        # Save to cache and disk
        duration = time.time() - start_time
        mask_data = {
            "mask": seg_mask,
            "method": "ai" if is_ai else "threshold",
            "is_ai": is_ai,
            "structures": structures,
            "timestamp": time.time()
        }
        self._mask_cache[study_id] = mask_data
        np.savez_compressed(self.get_mask_path(study_id), mask=seg_mask)

        return SegmentationResponse(
            study_id=study_id,
            method="AI Segmentation" if is_ai else "Classical Thresholding",
            model_name=model_name,
            model_version=model_version,
            is_ai=is_ai,
            status="completed",
            processing_time_sec=round(duration, 3),
            structures=structures,
            confidence_score=confidence_score,
            uncertainty_available=uncertainty_available,
            notes=notes
        )

    def _classical_threshold_segmentation(
        self, 
        volume: np.ndarray, 
        spacing: List[float], 
        request: SegmentationRequest
    ) -> np.ndarray:
        """
        Segment knee bones using CT Hounsfield Units, morphological operations,
        and anatomical separation of Femur vs Tibia.
        """
        lower = request.threshold_lower
        upper = request.threshold_upper

        # Step 1: HU Thresholding
        bone_mask = (volume >= lower) & (volume <= upper)

        # Step 2: Hole filling if requested
        if request.fill_holes:
            # Slice-by-slice hole filling is anatomically reliable and prevents bridging
            for z in range(bone_mask.shape[0]):
                bone_mask[z] = ndimage.binary_fill_holes(bone_mask[z])

        # Step 3: Remove small noise objects
        if request.remove_small_objects_size > 0:
            labeled_vol, num_features = ndimage.label(bone_mask)
            if num_features > 0:
                sizes = ndimage.sum(bone_mask, labeled_vol, range(num_features + 1))
                mask_sizes = sizes < request.remove_small_objects_size
                remove_pixel = mask_sizes[labeled_vol]
                bone_mask[remove_pixel] = False

        if not request.separate_bones:
            return bone_mask.astype(np.uint8)

        # Step 4: Anatomical Separation of Femur vs Tibia
        # The knee joint creates an anatomical gap between the distal femur (superior)
        # and proximal tibia (inferior).
        # We find the connected components and classify by centroid Z coordinate.
        labeled_vol, num_features = ndimage.label(bone_mask)
        if num_features == 0:
            return np.zeros_like(volume, dtype=np.uint8)

        # Calculate volume size and centroid for each connected component
        component_info = []
        for feat_id in range(1, num_features + 1):
            comp_mask = (labeled_vol == feat_id)
            voxel_cnt = int(np.sum(comp_mask))
            if voxel_cnt < 200: # Ignore tiny floating fragments
                continue
            coords = np.argwhere(comp_mask)
            center_z = float(np.mean(coords[:, 0]))
            center_y = float(np.mean(coords[:, 1]))
            center_x = float(np.mean(coords[:, 2]))
            component_info.append({
                "id": feat_id,
                "size": voxel_cnt,
                "center_z": center_z,
                "center_y": center_y,
                "center_x": center_x,
                "z_min": int(np.min(coords[:, 0])),
                "z_max": int(np.max(coords[:, 0]))
            })

        # Sort components by size (descending)
        component_info.sort(key=lambda c: c["size"], reverse=True)

        seg_mask = np.zeros_like(volume, dtype=np.uint8)

        if len(component_info) == 1:
            # Single large connected bone; check if joint gap can be split at minimum cross-section
            seg_mask[bone_mask] = 1 # Femur
        elif len(component_info) >= 2:
            # The two largest components in a knee CT are almost always the Femur and Tibia
            c1 = component_info[0]
            c2 = component_info[1]

            # In standard axial CT order:
            # Low Z = Superior (Femur) or High Z = Superior depending on scan direction.
            # Compare Z centroids: lower Z = Femur (1), higher Z = Tibia (2)
            if c1["center_z"] < c2["center_z"]:
                femur_comp = c1
                tibia_comp = c2
            else:
                femur_comp = c2
                tibia_comp = c1

            seg_mask[labeled_vol == femur_comp["id"]] = 1 # Femur
            seg_mask[labeled_vol == tibia_comp["id"]] = 2 # Tibia

            # Assign remaining smaller components (fibula, patella, condyle fragments)
            for c in component_info[2:]:
                # If closer to tibia Z, merge with tibia (label 2) or fibula
                if abs(c["center_z"] - tibia_comp["center_z"]) < abs(c["center_z"] - femur_comp["center_z"]):
                    seg_mask[labeled_vol == c["id"]] = 2 # Tibia / Fibula
                elif c["center_y"] < femur_comp["center_y"] - 15:
                    # Anterior anterior structure is Patella (label 3)
                    seg_mask[labeled_vol == c["id"]] = 3 # Patella
                else:
                    seg_mask[labeled_vol == c["id"]] = 1 # Femur fragment

        return seg_mask

    def get_segmentation_mask(self, study_id: str) -> np.ndarray:
        """Retrieve current segmentation mask."""
        if study_id in self._mask_cache:
            return self._mask_cache[study_id]["mask"]

        mask_path = self.get_mask_path(study_id)
        if os.path.exists(mask_path):
            loaded = np.load(mask_path)
            mask = loaded["mask"]
            self._mask_cache[study_id] = {"mask": mask, "method": "cached"}
            return mask

        # If not yet segmented, run default classical segmentation
        req = SegmentationRequest()
        self.run_segmentation(study_id, req)
        return self._mask_cache[study_id]["mask"]

    def apply_manual_edit(
        self,
        study_id: str,
        slice_plane: str, # axial, coronal, sagittal
        slice_idx: int,
        brush_coords: List[List[int]], # list of [row, col]
        action: str, # 'add' or 'remove'
        target_label: int = 1
    ) -> Dict[str, Any]:
        """
        Supports manual review and editing of segmentation slices.
        Saves snapshot to undo stack before modifying voxels.
        """
        current_mask = self.get_segmentation_mask(study_id).copy()

        # Save to undo history (keep max 10 steps)
        if study_id not in self._undo_history:
            self._undo_history[study_id] = []
        self._undo_history[study_id].append(current_mask.copy())
        if len(self._undo_history[study_id]) > 10:
            self._undo_history[study_id].pop(0)

        Z, Y, X = current_mask.shape
        plane = slice_plane.lower()

        val = target_label if action == 'add' else 0

        for r, c in brush_coords:
            if plane == 'axial' and 0 <= slice_idx < Z and 0 <= r < Y and 0 <= c < X:
                current_mask[slice_idx, r, c] = val
            elif plane == 'coronal' and 0 <= slice_idx < Y:
                # Coronal inverted Z
                z_coord = Z - 1 - r
                if 0 <= z_coord < Z and 0 <= c < X:
                    current_mask[z_coord, slice_idx, c] = val
            elif plane == 'sagittal' and 0 <= slice_idx < X:
                z_coord = Z - 1 - r
                if 0 <= z_coord < Z and 0 <= c < Y:
                    current_mask[z_coord, c, slice_idx] = val

        self._mask_cache[study_id]["mask"] = current_mask
        np.savez_compressed(self.get_mask_path(study_id), mask=current_mask)

        return {"status": "success", "study_id": study_id, "action": action, "points_edited": len(brush_coords)}

    def undo_manual_edit(self, study_id: str) -> Dict[str, Any]:
        """Restores previous segmentation mask from undo history."""
        if study_id not in self._undo_history or not self._undo_history[study_id]:
            return {"status": "empty_history", "message": "No actions to undo"}

        previous_mask = self._undo_history[study_id].pop()
        self._mask_cache[study_id]["mask"] = previous_mask
        np.savez_compressed(self.get_mask_path(study_id), mask=previous_mask)

        return {"status": "undone", "remaining_undo_steps": len(self._undo_history[study_id])}
