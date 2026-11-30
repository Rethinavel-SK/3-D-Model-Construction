# AI Segmentation Pipeline Specification

## 1. AI Interface Architecture

The application implements a pluggable deep-learning segmentation interface compatible with **PyTorch** and **MONAI** (Medical Open Network for AI).

### Model Architecture
- **Recommended Network**: MONAI `UNet` or `DynUNet` with 3D Convolutions.
- **Input Channels**: 1 (Volumetric CT).
- **Output Channels**: 4 (Multi-class segmentation mask).

```python
from monai.networks.nets import UNet

model = UNet(
    spatial_dims=3,
    in_channels=1,
    out_channels=4,
    channels=(16, 32, 64, 128, 256),
    strides=(2, 2, 2, 2),
    num_res_units=2,
    norm="batch",
)
```

## 2. Anatomical Label Mapping
| Class ID | Anatomical Structure | Color Hex | Color Name |
| :--- | :--- | :--- | :--- |
| **0** | Background | `#000000` | Black |
| **1** | Distal Femur | `#38BDF8` | Cyan |
| **2** | Proximal Tibia / Fibula | `#34D399` | Emerald |
| **3** | Patella | `#FBBF24` | Amber |

## 3. Preprocessing & Normalization
1. **Resampling**: Input volume resampled to isotropic $1.0 \times 1.0 \times 1.0\text{ mm}$ spacing.
2. **HU Intensity Clipping**: Clamped to $[-200, 1500]\text{ HU}$.
3. **Min-Max Scaling**: Scaled to $[0.0, 1.0]$:
   $$\hat{I} = \frac{\text{clamp}(I, -200, 1500) - (-200)}{1500 - (-200)}$$
4. **Batch Dimension**: Added to yield shape `(1, 1, D, H, W)`.

## 4. Checkpoint Integration
Place your trained `.pt` or `.pth` checkpoint in:
`data/models/knee_segmentation_unet3d.pt`

If no checkpoint is present, the application automatically reports that AI segmentation is awaiting a mounted checkpoint and executes the validated classical bone threshold pipeline as a transparent fallback.
