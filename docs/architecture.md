# System Architecture — Anatoma3D

AI-Assisted, Quality-Aware 3D Anatomical Reconstruction from DICOM CT Scans
TECHgium Academic Research & Engineering Challenge 2026

---

## 1. Architectural Overview

```
                                      [ Client Browser ]
                                      React 18 + Three.js
                                               │
                                               │ REST API / Axios
                                               ▼
                                      [ FastAPI Backend ]
                                               │
               ┌───────────────────────┬───────┴───────────────┬────────────────────────┐
               ▼                       ▼                       ▼                        ▼
       [ DICOM Service ]       [ Volume Service ]     [ Segmentation Svc ]      [ Mesh Service ]
       - pydicom / SimpleITK   - 3D Voxel Array       - Classical HU Thresh     - Marching Cubes
       - Spatial Sorting       - HU Calibration       - Morphological Filter    - Laplacian Smoothing
       - Coordinate Origin     - Orthogonal Planes    - AI MONAI UNet           - OBJ & STL Export
               │                       │                       │                        │
               └───────────────────────┴───────┬───────────────┴────────────────────────┘
                                               ▼
                                    [ Quality Assessment ]
                                    - Slice Continuity
                                    - Density Range Checks
                                    - Watertight Geometry
                                    - Research Audit Report
```

## 2. Component Breakdown

### 2.1 Backend Micro-Pipelines
1. **DICOM Ingestion (`app/services/dicom_service.py`)**:
   - Safe zip handling with path traversal prevention.
   - Slices are sorted strictly using physical 3D spatial geometry:
     $$\vec{n} = \vec{r} \times \vec{c}$$
     $$\text{Position} = \vec{P} \cdot \vec{n}$$
   - Slice spacing consistency and uniform delta-Z validation.
   - Automatic patient de-identification and metadata anonymization.

2. **3D Volume Reconstruction (`app/services/volume_service.py`)**:
   - Stacks 2D sorted slices into an aligned numpy 3D voxel volume.
   - Converts raw pixel values to calibrated Hounsfield Units:
     $$\text{HU} = \text{Pixel} \times \text{RescaleSlope} + \text{RescaleIntercept}$$
   - Preserves physical voxel dimensions ($dz, dy, dx$) and direction cosines.
   - Supports multi-planar orthogonal slice rendering (Axial, Coronal, Sagittal) with anisotropic aspect ratio correction.

3. **Segmentation Pipeline (`app/services/segmentation_service.py`)**:
   - **Mode 1 (Classical)**: HU thresholding (default 200–3000 HU), 3D connected components, slice-wise morphological hole filling, and anatomical separation of the distal femur and proximal tibia by relative vertical centroids.
   - **Mode 2 (AI Segmentation)**: Pluggable MONAI/PyTorch 3D UNet interface expecting normalized $(1, 1, D, H, W)$ tensors. If no checkpoint is mounted, it explicitly falls back to classical segmentation and displays transparent warnings.

4. **3D Surface Meshing (`app/services/mesh_service.py`)**:
   - Generates watertight isosurface meshes using Marching Cubes (`skimage.measure.marching_cubes`).
   - Scales vertices by physical spacing ($dz, dy, dx$) to ensure millimeter accuracy.
   - Applies volume-preserving Laplacian smoothing to remove voxel stair-stepping.
   - Exports both Wavefront OBJ (with smooth vertex normals) and binary STL.
   - Generates direct Three.js buffer data for zero-latency client rendering.

5. **Quality Assessment Engine (`app/services/quality_service.py`)**:
   - Comprehensive audit checking slice count, spacing irregularities, HU dynamic range, volume plausibility, anatomical separation, and mesh watertightness.
   - Outputs full machine-readable JSON reports.
