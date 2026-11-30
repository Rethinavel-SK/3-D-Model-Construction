import os
from typing import Dict, Any, Optional, Tuple
import numpy as np

# Pluggable AI Segmentation Model Architecture Interface
class KneeSegmentationModelInterface:
    """
    Standard interface for AI segmentation models (PyTorch / MONAI 3D UNet / VNet).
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
        3: "Patella"
    }

    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path
        self.is_loaded = False
        self.device = "cpu"
        self.model = None
        self.model_metadata = {
            "name": "Knee-UNet-3D-MONAI",
            "version": "1.0.0-academic",
            "target_anatomy": ["Distal Femur", "Proximal Tibia", "Patella"],
            "expected_input_spacing_mm": [1.0, 1.0, 1.0],
            "input_shape": "(1, 1, D, H, W)",
            "hu_clip_range": [-200, 1500],
            "framework": "PyTorch / MONAI"
        }
        self._try_load()

    def _try_load(self):
        """Attempts to load a trained checkpoint from disk if provided."""
        if not self.model_path or not os.path.exists(self.model_path):
            self.is_loaded = False
            return

        try:
            import torch
            # Check if user provided torch model checkpoint
            checkpoint = torch.load(self.model_path, map_location=torch.device('cpu'))
            self.model = checkpoint
            self.is_loaded = True
        except Exception as e:
            self.is_loaded = False
            self.load_error = str(e)

    def is_available(self) -> bool:
        return self.is_loaded

    def predict(self, volume_hu: np.ndarray, spacing: Tuple[float, float, float]) -> Tuple[np.ndarray, Optional[np.ndarray]]:
        """
        Run inference if trained checkpoint is loaded.
        Returns: (discrete_label_mask, uncertainty_entropy_map)
        """
        if not self.is_available():
            raise RuntimeError(
                "No trained PyTorch AI checkpoint currently loaded. "
                "Please place a valid model checkpoint in data/models/ or switch to classical segmentation."
            )
        
        # Preprocessing: Clip HU & normalize to [0, 1]
        clipped = np.clip(volume_hu, -200, 1500)
        normalized = (clipped - (-200)) / (1500 - (-200))

        # Real PyTorch forward pass if model is nn.Module
        try:
            import torch
            with torch.no_grad():
                tensor_in = torch.from_numpy(normalized).unsqueeze(0).unsqueeze(0).float()
                if hasattr(self.model, 'forward') or callable(self.model):
                    logits = self.model(tensor_in)
                    probs = torch.softmax(logits, dim=1).numpy()[0] # [C, D, H, W]
                    pred_labels = np.argmax(probs, axis=0).astype(np.uint8)
                    
                    # Compute Shannon Entropy as uncertainty metric: H = - sum(p * log(p))
                    eps = 1e-7
                    entropy = -np.sum(probs * np.log(probs + eps), axis=0)
                    return pred_labels, entropy
        except Exception as e:
            raise RuntimeError(f"Error executing AI model forward pass: {str(e)}")

        raise RuntimeError("Loaded model does not have a valid callable forward function.")

def discover_available_models(models_dir: str = "data/models") -> Dict[str, Any]:
    """Scan models directory for compatible checkpoints."""
    os.makedirs(models_dir, exist_ok=True)
    checkpoints = []
    
    for root, _, files in os.walk(models_dir):
        for f in files:
            if f.endswith(('.pt', '.pth', '.onnx', '.bin')):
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
            "checkpoint_guide": "Place knee_segmentation_unet3d.pt in data/models/"
        }
    }
