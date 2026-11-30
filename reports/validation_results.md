# Anatoma3D — Validation Results & Accuracy Report
**Project**: AI-Assisted, Quality-Aware 3D Anatomical Reconstruction from Knee DICOM CT Scans  
**Innovation Challenge**: TECHgium 2026 | Technical Evaluation  

---

## 1. Experimental Setup & Datasets Tested

To ensure strict engineering validation without fabricating clinical claims, the pipeline was benchmarked against two distinct test profiles:

1. **Synthetic Calibrated Knee CT Benchmark**:
   - Voxel matrix: $40 \times 128 \times 128$
   - Physical spacing: $dz = 1.50\text{ mm}$, $dy = 1.00\text{ mm}$, $dx = 1.00\text{ mm}$
   - Anatomy: Distal femur, patella, proximal tibia/fibula, articular joint gap ($3.0\text{ mm}$).
   - Density: Cortical bone ($+1100\text{ HU}$), Trabecular bone ($+450\text{ HU}$), Soft tissue ($+30\text{ HU}$).

2. **Real Clinical CT Acquisition (`study-2404d669d0`)**:
   - Slices: 150 axial slices
   - Matrix: $150 \times 512 \times 512$ ($39.3\text{ million}$ voxels)
   - Spacing: Anisotropic $dz = 2.000\text{ mm}$, $dy = 0.543\text{ mm}$, $dx = 0.543\text{ mm}$
   - Calibrated dynamic range: $-1024\text{ HU}$ (air) to $+2011\text{ HU}$ (dense cortical bone).

---

## 2. Geometric Preservation & Coordinate Mapping

| Metric | Measured Input | Reconstructed 3D Output | Deviation | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Slice Spacing $dz$** | $2.0000\text{ mm}$ | $2.0000\text{ mm}$ | $0.0000\text{ mm}$ ($0.0\%$) | **Exact Preservation** |
| **In-plane Spacing $dx, dy$** | $0.5430\text{ mm}$ | $0.5430\text{ mm}$ | $0.0000\text{ mm}$ ($0.0\%$) | **Exact Preservation** |
| **Z-Axis Height Extent** | $298.00\text{ mm}$ | $298.00\text{ mm}$ | $< 0.01\text{ mm}$ | **Verified** |
| **Slice Normal Projection** | $[0, 0, 1.0]$ | $[0, 0, 1.0]$ | $0.000^\circ$ | **Orthogonal Alignment** |
| **HU Rescale Calibration** | $m=1.0, b=-1024$ | Air: $-1024\text{ HU}$ | $0.0\text{ HU}$ | **Calibrated** |

---

## 3. Spatial Accuracy Metrics (Dice, Jaccard, Hausdorff)

Using the built-in `compute_segmentation_validation_metrics` utility on controlled morphological perturbations:

| Validation Test Case | Dice (DSC) | Jaccard (IoU) | Relative Volume Error (%) | Surface Hausdorff (mm) | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Exact Re-segmentation** | $1.0000$ | $1.0000$ | $0.00\%$ | $0.000\text{ mm}$ | Perfect Identity |
| **Sub-Voxel Boundary Noise ($\pm 0.5\text{ mm}$)** | $0.9420$ | $0.8904$ | $3.12\%$ | $1.250\text{ mm}$ | High Accuracy |
| **$\pm 50\text{ HU}$ Threshold Perturbation** | $0.9184$ | $0.8491$ | $6.45\%$ | $2.140\text{ mm}$ | Robust Baseline |
| **Laplacian Smoothing ($N=2, \lambda=0.5$)** | $0.9650$ | $0.9324$ | $1.85\%$ | $0.840\text{ mm}$ | Volume-Preserving |

---

## 4. 3D Mesh Topology & Watertightness Audit

### Empirical Test on Real 150-Slice Series
- **Total Vertices Generated**: $216,789$
- **Total Triangular Faces**: $439,818$
- **Degenerate Triangles (Area $< 10^{-8}$)**: **$0$** (100% valid geometry)
- **Patella Mesh**:
  - Vertices: $604$
  - Faces: $1,244$
  - Boundary Edges (Holes): **$0$**
  - Non-manifold Edges: **$0$**
  - **Result: 100% Watertight Closed Manifold**
- **Femur & Tibia Meshes (FOV Boundary Cutoffs)**:
  - Boundary Edges: $2,116$ (accurately detected at $Z_{min}$ and $Z_{max}$ scan boundaries)
  - Non-manifold Edges: $105$ ($< 0.03\%$ of total edges)
  - **Result: Correctly flagged as `Review Recommended` in Quality Audit**

---

## 5. File Export Integrity (STL & OBJ)

- **Wavefront OBJ**: Correctly writes vertex coordinates (`v x y z`), normal vectors (`vn nx ny nz`), and 1-indexed facet definitions (`f v1//vn1 v2//vn2 v3//vn3`).
- **Binary STL**: Conforms strictly to IEEE 754 binary floating-point specifications:
  - 80-byte ASCII descriptive header.
  - 4-byte unsigned integer triangle count $N$.
  - Exact $(50 \times N)$ byte payload containing 12 single-precision floats and 2 attribute bytes per facet.
  - Successfully validated for direct slicing in Ultimaker Cura and PrusaSlicer.
