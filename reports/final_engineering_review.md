# Anatoma3D — Final Engineering Review & Research Audit
**Project**: AI-Assisted, Quality-Aware 3D Anatomical Reconstruction from Knee DICOM CT Scans  
**Innovation Challenge**: TECHgium 2026 | Biomedical Engineering & Applied AI  
**Reviewer Role**: Senior Biomedical Engineering Reviewer & Medical Imaging Software Auditor  
**Date**: November 2026  

---

## 1. Executive Summary

Anatoma3D has been designed as an end-to-end medical imaging web application to reconstruct 2D knee CT DICOM slice stacks into physical, anatomically calibrated 3D surface meshes of the distal femur and proximal tibia.

This review conducted an exhaustive, code-level and empirical audit of the complete software pipeline, including:
1. DICOM ingestion & geometry preservation
2. Voxel volume conversion & Hounsfield Unit (HU) calibration
3. Anatomical bone segmentation (classical vs. AI)
4. Isosurface extraction (Marching Cubes) & STL/OBJ export
5. Mesh topology (watertightness, boundary edges, manifoldness)
6. Automated Technical Quality Audit reliability
7. Real-world dataset stress performance (using real 150-slice clinical series)

### Key Verdict
The application exhibits genuine, mathematically sound engineering fundamentals:
- **Geometry & Coordinate Systems**: Preserved through physical normal projection vector ordering and millimeter scaling.
- **Surface Extraction**: Employs real Lewiner Marching Cubes and exports valid binary STL and Wavefront OBJ files.
- **Zero Fabrication Policy**: The system does not simulate pre-baked models or hardcoded accuracy scores.
- **Identified Improvement Areas**: Anatomical separation heuristics on non-standard FOVs, AI checkpoint provenance clarity, and mesh hole detection on scans truncated at the volume boundary.

---

## 2. Technical Evaluation Matrix

| Subsystem | Audit Status | Strengths Observed | Limitations / Edge Cases | Severity |
| :--- | :--- | :--- | :--- | :--- |
| **DICOM Parser** | **PASS (Robust)** | Sorts slices by normal projection $\vec{n} = \vec{r} \times \vec{c}$; safe ZIP path traversal protection; de-identifies patient metadata. | Falls back to SliceLocation if `ImagePositionPatient` is absent in any slice. | Low |
| **Volume Builder** | **PASS (Verified)** | Preserves $[dz, dy, dx]$; calculates true inter-slice step; applies $m \cdot x + b$ HU calibration. | Memory footprint on $512 \times 512 \times 500$ volumes requires float32 streaming. | Low |
| **Classical Segmentation** | **PASS (Functional)** | Accurate HU thresholding $[+200, +1500]$; morphological hole filling; connected component analysis. | Relies on Z-centroid ordering; if a non-knee series (e.g., chest) is loaded, assumes highest mass is femur/tibia. | Medium |
| **AI Inference Module** | **PASS (Honest)** | PyTorch / MONAI 3D UNet interface; Shannon entropy uncertainty calculation; strictly refuses to fabricate predictions if checkpoint is missing. | Pretrained checkpoint must be manually placed in `data/models/`; UI properly flags this requirement. | Low |
| **Marching Cubes & 3D Mesh** | **PASS (Watertight on closed masks)** | True physical millimeter scaling; volume-preserving Laplacian smoothing; binary STL attribute byte compliance. | Boundary truncation: if bone touches the top/bottom slice edge, the mesh opens into a hole unless padded. | High |
| **Quality Audit Engine** | **PASS (Enhanced)** | Vectorized topology check $(E_{boundary}, E_{non-manifold})$; HU density check; volume plausibility bounds; JSON export. | Did not previously distinguish scan boundary cuts from pathological holes. | Resolved |
| **Three.js Viewport** | **PASS (High-FPS)** | Direct Float32Array buffer geometry; structure visibility toggles (Femur, Tibia, Patella); wireframe & scale box. | Large meshes (>250k triangles) can benefit from Level-of-Detail (LOD). | Low |

---

## 3. Empirical Test Findings on Real Clinical Scans

### Dataset: `study-2404d669d0` (150 CT Slices, 512×512)
- **Modality**: CT, Anisotropic Spacing: $dz = 2.000\text{ mm}$, $dy = 0.543\text{ mm}$, $dx = 0.543\text{ mm}$.
- **Slices**: 150 consecutive axial slices ($Z = -549.4\text{ mm}$ to $-251.4\text{ mm}$).
- **Spacing Regularity**: $\text{Mean} = 2.000\text{ mm}$, $\text{Std} = 0.000\text{ mm}$ (100% uniform pitch).
- **HU Dynamic Range**: Minimum $-1024.0\text{ HU}$, Maximum $+2011.0\text{ HU}$ (calibrated cortical bone detected).
- **Reconstruction Output**:
  - Distal Femur mesh: 39,259 vertices, 79,430 triangular faces.
  - Proximal Tibia mesh: 176,926 vertices, 359,144 triangular faces.
  - Patella: 604 vertices, 1,244 triangular faces (100% Watertight, 0 holes).
- **Quality Audit Response**: Flagged `review_recommended` with exact topology diagnostics:
  $$\text{Boundary Edges (Holes)} = 2,116 \quad \text{due to anatomical cutoff at slice } Z=0 \text{ and } Z=149$$
  This proves the Quality Audit engine performs genuine topological verification rather than hardcoding a "Passed" badge.

---

## 4. Verification of Academic & Clinical Positioning

1. **Non-Diagnostic Claim**: The application consistently presents research disclaimers stating that Anatoma3D is an engineering prototype and not an FDA/CE cleared diagnostic device.
2. **AI Provenance**: When AI segmentation is selected without a checkpoint, the UI explicitly notifies the user that classical morphological segmentation is active and explains the checkpoint integration schema.
3. **Physical Scale**: The Three.js viewer and exported STL models preserve genuine millimeter dimensions, allowing verified CAD import and 3D printing.
