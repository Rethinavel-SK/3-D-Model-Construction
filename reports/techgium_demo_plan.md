# Anatoma3D — TECHgium 2026 3–5 Minute Demonstration Plan
**Target Audience**: TECHgium Competition Jury, Senior Industry Judges, Biomedical Engineering Reviewers  
**Goal**: Demonstrate technical depth, mathematical accuracy, and transparent medical engineering within 3 to 5 minutes.  

---

## ⏱️ Timeline & Script (Total: 4 Minutes 30 Seconds)

### Minute 0:00 – 0:45 | The Clinical & Engineering Challenge
- **Action**: Start on the **Overview Page** with the BlueRidge Bio3D dark interface.
- **Narrative**:
  > *"Judges, in orthopedic surgery and 3D implant printing, patients arrive with 2D CT DICOM slice stacks. Common open-source tools often make critical errors: sorting slices by filename which scrambles anatomy, discarding non-isotropic voxel spacing, fusing the knee joint space, or generating non-watertight meshes with holes. Anatoma3D is a quality-aware medical reconstruction system that guarantees coordinate preservation, anatomical bone separation, and automated topology auditing."*

### Minute 0:45 – 1:30 | Physical DICOM Ingestion & Calibration
- **Action**: Click **"One-Click Knee Demo"** (or drag-and-drop a DICOM ZIP).
- **Point out on screen**:
  - Show the ingestion summary: $150\text{ slices}$, dimensions $512 \times 512$.
  - **Highlight the key mathematical differentiator**:
    > *"Notice how we do not sort files by name. Slices are projected along the normal vector $\vec{n} = \text{ImageOrientationPatient}_{row} \times \text{ImageOrientationPatient}_{col}$. This ensures exact physical positioning. Notice that $dz = 2.0\text{ mm}$ while $dx, dy = 0.54\text{ mm}$—our voxel tensor strictly preserves anisotropic spacing rather than assuming square voxels."*

### Minute 1:30 – 2:30 | Multi-Planar Slice Inspection & Bone Segmentation
- **Action**: Transition to the **3D Reconstruction Workspace**.
- **Demonstrate**:
  1. Toggle between **Axial**, **Coronal**, and **Sagittal** orthogonal planes.
  2. Switch Window/Level presets: **Bone Preset** (Center $+300\text{ HU}$, Width $1500\text{ HU}$) vs. **Soft Tissue**.
  3. Drag the slice slider to show real-time attenuation contrast.
  4. Show the **Cyan (Femur)** and **Emerald (Tibia)** segmentation overlay.
  - **Highlight**:
    > *"The knee joint space has been resolved via connected component morphology. The distal femur and proximal tibia are isolated into distinct anatomical structures rather than a single solid block."*

### Minute 2:30 – 3:30 | The 3D Viewport & Watertight STL Export
- **Action**: Interact with the **Three.js 3D Viewport**.
- **Demonstrate**:
  1. Orbit, zoom, and rotate the 3D reconstructed knee model.
  2. Toggle off the **Femur** to inspect the proximal tibial plateau; toggle it back on.
  3. Enable **Wireframe Mode** to show the underlying triangular mesh resolution.
  4. Click **"Download STL (Femur)"** or **"Download OBJ (Tibia)"**.
  - **Highlight**:
    > *"This is a true Lewiner Marching Cubes isosurface scaled in millimeter space. The exported binary STL can be dropped immediately into a 3D printing slicer or surgical CAD environment."*

### Minute 3:30 – 4:30 | The Climax: Automated Quality Audit & Research Transparency
- **Action**: Click **"Technical Quality Audit"** to open the audit certificate.
- **Demonstrate**:
  - Point out the 6 real-time verification checks:
    - Slice Spacing Regularity: $\pm 0.000\text{ mm}$
    - HU Density Dynamic Range: Calibrated ($-1024\text{ to }+2011\text{ HU}$)
    - Mesh Watertightness: Boundary edge analysis ($0\text{ holes}$ on Patella, boundary truncation flagged on truncated Femur/Tibia)
    - Bone Volume Plausibility: $570.3\text{ cm}^3$
  - **Concluding Statement**:
    > *"Most importantly, we do not fabricate fake clinical accuracy scores. When no external ground truth is present, we run objective geometry, topology, and density audits. This provides surgeons and engineers with a verifiable, quality-aware reconstruction they can trust."*

---

## 🏆 The "Strongest Technical Moment" for Judges

When asked: **"How do you know this 3D model is accurate to the patient?"**
1. **Show the Coordinate Proof**:
   Point to the physical scale box in the viewer ($X \times Y \times Z\text{ mm}$) and show how it matches the DICOM header:
   $$\text{Height} = 150 \text{ slices} \times 2.0\text{ mm} = 300\text{ mm}$$
2. **Show the Topology Proof**:
   Show the Quality Audit report calculating actual boundary edges:
   $$\text{Patella: } 1,244 \text{ faces, } 0 \text{ holes, 100\% watertight}$$
3. **Show the Metric Implementation**:
   Reference `backend/app/utils/accuracy_metrics.py` demonstrating Dice Similarity Coefficient and 95% Hausdorff Distance evaluation.
