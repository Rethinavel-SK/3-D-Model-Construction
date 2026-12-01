import os
from typing import Dict, Any, Optional, Tuple
import numpy as np


LANDMARK_IDS = [
    "distal_femur_center",
    "medial_femoral_condyle",
    "lateral_femoral_condyle",
    "proximal_tibia_center",
    "medial_tibial_plateau",
    "lateral_tibial_plateau",
    "knee_joint_center",
]


class LandmarkModelInterface:
    """
    Interface for MONAI / PyTorch 3D Heatmap-based or Coordinate-Regression
    Anatomical Landmark Detection Models.

    Expected input: Resampled/normalized 3D CT volume (1, 1, D, H, W)
    Expected output: (1, 7, D, H, W) spatial heatmaps or (1, 7, 3) normalized voxel coordinates.

    If no trained checkpoint exists in data/models/, `is_available()` returns False
    and the service transparently uses Classical Anatomical Geometry Estimation.
    """

    def __init__(self, models_dir: str = "data/models"):
        self.models_dir = models_dir
        self.checkpoint_path = self._find_checkpoint()
        self.is_loaded = False
        self.model = None
        self.model_name = "Knee-Landmark-3D-HeatmapNet"
        self._try_load()

    def _find_checkpoint(self) -> Optional[str]:
        if not os.path.exists(self.models_dir):
            return None
        for root, _, files in os.walk(self.models_dir):
            for f in files:
                if "landmark" in f.lower() and f.endswith((".pt", ".pth", ".onnx", ".bin")):
                    return os.path.join(root, f)
        return None

    def _try_load(self):
        if not self.checkpoint_path or not os.path.exists(self.checkpoint_path):
            self.is_loaded = False
            return
        try:
            import torch
            self.model = torch.load(self.checkpoint_path, map_location=torch.device("cpu"))
            if hasattr(self.model, "eval"):
                self.model.eval()
            self.is_loaded = True
        except Exception:
            self.is_loaded = False
            self.model = None

    def is_available(self) -> bool:
        return self.is_loaded

    def predict_landmarks_voxel(
        self, volume_hu: np.ndarray, spacing: Tuple[float, float, float]
    ) -> Dict[str, Dict[str, Any]]:
        """
        Execute AI landmark inference when a trained checkpoint is loaded.
        Returns mapping: landmark_id -> {"voxel": [z, y, x], "confidence": float}.
        """
        if not self.is_available() or self.model is None:
            raise RuntimeError(
                "No trained landmark detection checkpoint found in data/models/. "
                "Using Classical Anatomical Geometry Estimation instead."
            )

        import torch
        clipped = np.clip(volume_hu, -200, 1500)
        normalized = ((clipped + 200.0) / 1700.0).astype(np.float32)

        with torch.no_grad():
            tensor_in = torch.from_numpy(normalized).unsqueeze(0).unsqueeze(0).float()
            out = self.model(tensor_in).cpu().numpy()[0]

        results: Dict[str, Dict[str, Any]] = {}
        # Support either 3D heatmaps [7, D, H, W] or direct coordinate regression [7, 3]
        if out.ndim == 4 and out.shape[0] >= len(LANDMARK_IDS):
            for idx, lm_id in enumerate(LANDMARK_IDS):
                hmap = out[idx]
                flat_idx = int(np.argmax(hmap))
                coords = np.unravel_index(flat_idx, hmap.shape)
                conf = float(np.clip(np.max(hmap), 0.0, 1.0))
                results[lm_id] = {
                    "voxel": [float(coords[0]), float(coords[1]), float(coords[2])],
                    "confidence": conf,
                }
        elif out.ndim == 2 and out.shape[0] >= len(LANDMARK_IDS) and out.shape[1] == 3:
            D, H, W = volume_hu.shape
            for idx, lm_id in enumerate(LANDMARK_IDS):
                # Assume normalized [0, 1] coords in [z, y, x]
                z = float(np.clip(out[idx, 0], 0.0, 1.0) * (D - 1))
                y = float(np.clip(out[idx, 1], 0.0, 1.0) * (H - 1))
                x = float(np.clip(out[idx, 2], 0.0, 1.0) * (W - 1))
                results[lm_id] = {"voxel": [z, y, x], "confidence": None}
        else:
            raise RuntimeError(f"Unsupported landmark model output shape: {out.shape}")

        return results
