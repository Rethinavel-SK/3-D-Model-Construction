import os
from typing import Dict, Any, Optional, Tuple
import numpy as np


class KneeSegmentationModelInterface:
    """
    Standard interface for AI segmentation models (PyTorch / MONAI 3D UNet / VNet).
    Preserves full per-voxel softmax probability distributions (C, D, H, W)
    so uncertainty estimation (predictive entropy / MC dropout) operates on
    genuine model probabilities rather than collapsed binary masks.

    Expected input: 3D CT volume tensor of shape (B, C, D, H, W) normalized to [0, 1].
    Expected output: (B, NumClasses, D, H, W) logits/probabilities.
    Class 0: Background
    Class 1: Distal Femur
    Class 2: Proximal Tibia / Fibula
    Class 3: Patella
    """
    LABEL_MAP = {
        0: "Background",
        1: "Femur",
        2: "Tibia",
        3: "Patella",
    }

    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path
        self.is_loaded = False
        self.device = "cpu"
        self.model = None
        self.load_error: Optional[str] = None
        self.model_metadata = {
            "name": "Knee-UNet-3D-MONAI",
            "version": "1.1.0-academic",
            "target_anatomy": ["Distal Femur", "Proximal Tibia", "Patella"],
            "expected_input_spacing_mm": [1.0, 1.0, 1.0],
            "input_shape": "(1, 1, D, H, W)",
            "hu_clip_range": [-200, 1500],
            "framework": "PyTorch / MONAI",
            "supports_probability_maps": True,
            "supports_mc_dropout": True,
        }
        self._try_load()

    def _try_load(self):
        """Attempts to load a trained checkpoint from disk if provided."""
        if not self.model_path or not os.path.exists(self.model_path):
            self.is_loaded = False
            return

        try:
            import torch
            checkpoint = torch.load(self.model_path, map_location=torch.device("cpu"))
            self.model = checkpoint
            self.is_loaded = True
            self.load_error = None
        except Exception as e:
            self.is_loaded = False
            self.load_error = str(e)

    def is_available(self) -> bool:
        return self.is_loaded

    @staticmethod
    def compute_predictive_entropy(probs: np.ndarray) -> np.ndarray:
        """
        Compute normalized Shannon predictive entropy from class probability maps.
        probs: shape (C, D, H, W), values in [0, 1] summing to 1 along axis 0.
        Returns normalized entropy in [0.0, 1.0] where 1.0 = maximum class ambiguity.
        """
        if probs.ndim != 4 or probs.shape[0] < 2:
            raise ValueError(
                f"Expected probability map of shape (C>=2, D, H, W), got {probs.shape}"
            )
        eps = 1e-7
        clipped_probs = np.clip(probs.astype(np.float32), eps, 1.0)
        # Re-normalize defensively
        clipped_probs = clipped_probs / np.sum(clipped_probs, axis=0, keepdims=True)
        raw_entropy = -np.sum(clipped_probs * np.log(clipped_probs), axis=0)
        max_entropy = float(np.log(probs.shape[0]))
        normalized_entropy = np.clip(raw_entropy / max_entropy, 0.0, 1.0)
        return normalized_entropy.astype(np.float32)

    def _run_volume_forward(self, normalized: np.ndarray, mc_dropout: bool = False, mc_passes: int = 5) -> np.ndarray:
        """
        Executes forward pass (with optional patch-based tiling for large volumes
        and optional MC Dropout sampling). Returns mean probabilities (C, D, H, W).
        """
        import torch

        D, H, W = normalized.shape
        use_tiling = (D * H * W) > (64 * 256 * 256)

        if mc_dropout and hasattr(self.model, "train"):
            # Enable dropout layers while keeping batchnorm in eval
            self.model.eval()
            for m in self.model.modules():
                if m.__class__.__name__.startswith("Dropout"):
                    m.train()
            passes = max(2, mc_passes)
        else:
            if hasattr(self.model, "eval"):
                self.model.eval()
            passes = 1

        def infer_tensor(tensor_in: "torch.Tensor") -> np.ndarray:
            with torch.no_grad():
                logits = self.model(tensor_in)
                probs = torch.softmax(logits, dim=1).cpu().numpy()[0]
            return probs

        accum_probs = None
        for _ in range(passes):
            if not use_tiling:
                tensor_in = torch.from_numpy(normalized).unsqueeze(0).unsqueeze(0).float()
                pass_probs = infer_tensor(tensor_in)
            else:
                # Sliding window patch inference to protect memory on large volumes
                patch_d, patch_h, patch_w = min(64, D), min(128, H), min(128, W)
                stride_d = max(1, patch_d // 2)
                stride_h = max(1, patch_h // 2)
                stride_w = max(1, patch_w // 2)

                # Probe output class count using first patch
                probe_in = torch.from_numpy(
                    normalized[:patch_d, :patch_h, :patch_w]
                ).unsqueeze(0).unsqueeze(0).float()
                probe_out = infer_tensor(probe_in)
                num_classes = probe_out.shape[0]

                pass_probs = np.zeros((num_classes, D, H, W), dtype=np.float32)
                count_map = np.zeros((1, D, H, W), dtype=np.float32)

                z_starts = list(range(0, max(1, D - patch_d + 1), stride_d))
                if z_starts[-1] + patch_d < D:
                    z_starts.append(D - patch_d)
                y_starts = list(range(0, max(1, H - patch_h + 1), stride_h))
                if y_starts[-1] + patch_h < H:
                    y_starts.append(H - patch_h)
                x_starts = list(range(0, max(1, W - patch_w + 1), stride_w))
                if x_starts[-1] + patch_w < W:
                    x_starts.append(W - patch_w)

                for zs in z_starts:
                    for ys in y_starts:
                        for xs in x_starts:
                            patch = normalized[zs:zs + patch_d, ys:ys + patch_h, xs:xs + patch_w]
                            p_in = torch.from_numpy(patch).unsqueeze(0).unsqueeze(0).float()
                            p_out = infer_tensor(p_in)
                            pass_probs[:, zs:zs + patch_d, ys:ys + patch_h, xs:xs + patch_w] += p_out
                            count_map[:, zs:zs + patch_d, ys:ys + patch_h, xs:xs + patch_w] += 1.0

                pass_probs /= np.maximum(count_map, 1.0)

            if accum_probs is None:
                accum_probs = pass_probs
            else:
                accum_probs += pass_probs

        return (accum_probs / float(passes)).astype(np.float32)

    def predict_with_probabilities(
        self,
        volume_hu: np.ndarray,
        spacing: Tuple[float, float, float],
        use_mc_dropout: bool = False,
        mc_passes: int = 5,
    ) -> Dict[str, Any]:
        """
        Run real AI inference if trained checkpoint is loaded.
        Preserves full softmax probability maps (C, D, H, W) alongside predictive entropy.
        """
        if not self.is_available():
            raise RuntimeError(
                "No trained PyTorch AI checkpoint currently loaded. "
                "AI segmentation and probability-based uncertainty estimation require a valid "
                "trained checkpoint in data/models/."
            )

        clipped = np.clip(volume_hu, -200, 1500)
        normalized = ((clipped + 200.0) / 1700.0).astype(np.float32)

        try:
            if callable(self.model) or hasattr(self.model, "forward"):
                probs = self._run_volume_forward(
                    normalized, mc_dropout=use_mc_dropout, mc_passes=mc_passes
                )
                pred_labels = np.argmax(probs, axis=0).astype(np.uint8)
                entropy = self.compute_predictive_entropy(probs)
                return {
                    "labels": pred_labels,
                    "probabilities": probs,
                    "entropy": entropy,
                    "method": "mc_dropout_entropy" if use_mc_dropout else "predictive_entropy",
                }
        except Exception as e:
            raise RuntimeError(f"Error executing AI model forward pass: {str(e)}")

        raise RuntimeError("Loaded model does not have a valid callable forward function.")

    def predict(
        self, volume_hu: np.ndarray, spacing: Tuple[float, float, float]
    ) -> Tuple[np.ndarray, Optional[np.ndarray]]:
        """Backwards-compatible prediction method returning (discrete_labels, normalized_entropy)."""
        res = self.predict_with_probabilities(volume_hu, spacing)
        return res["labels"], res["entropy"]


def discover_available_models(models_dir: str = "data/models") -> Dict[str, Any]:
    """Scan models directory for compatible segmentation checkpoints."""
    os.makedirs(models_dir, exist_ok=True)
    checkpoints = []

    for root, _, files in os.walk(models_dir):
        for f in files:
            if f.endswith((".pt", ".pth", ".onnx", ".bin")) and "landmark" not in f.lower():
                checkpoints.append(os.path.join(root, f))

    return {
        "models_dir": os.path.abspath(models_dir),
        "available_checkpoints": checkpoints,
        "active_checkpoint": checkpoints[0] if checkpoints else None,
        "ai_active": len(checkpoints) > 0,
        "documentation": {
            "expected_architecture": "MONAI 3D UNet or VNet",
            "classes": ["0: Background", "1: Femur", "2: Tibia/Fibula", "3: Patella"],
            "input_tensor": "Float32, shape (1, 1, D, H, W), normalized HU [-200, 1500] -> [0.0, 1.0]",
            "checkpoint_guide": "Place knee_segmentation_unet3d.pt in data/models/",
        },
    }
