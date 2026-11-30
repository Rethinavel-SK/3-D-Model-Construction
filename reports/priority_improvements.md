# Anatoma3D — Prioritized Technical Improvement Plan
**Prepared for**: TECHgium Innovation Challenge 2026  
**Focus**: Engineering Rigor, Reconstruction Accuracy & Competition Evaluation  

---

## Priority Classification Scheme
- **Critical (P0)**: Required for a flawless live competition presentation.
- **High Priority (P1)**: Significantly elevates technical depth, reviewer credibility, and research scores.
- **Medium Priority (P2)**: Valuable enhancements that improve usability and error resilience.
- **Optional (P3)**: Advanced extensions for post-competition publication.

---

### Item 1: Real-Time Vectorized Mesh Topology & Watertightness Verification [RESOLVED / P0]
1. **Current Implementation & Limitation**: Previously, the quality check assumed that if Marching Cubes succeeded, the mesh was watertight. In reality, CT volumes truncated at the superior/inferior scanner FOV create open boundary cylinders.
2. **Why It Matters**: STL files sent to surgical 3D printers or FEA biomechanical solvers fail if meshes contain non-manifold edges or holes.
3. **Technical Solution Implemented**: Added `_compute_mesh_topology` in `mesh_service.py` using NumPy vectorized edge counting:
   $$\text{unique\_edges}, \text{counts} = \text{np.unique}(\text{edges}, \text{return\_counts}=\text{True})$$
   Detects boundary edges ($count = 1$), manifold edges ($count = 2$), and non-manifold junctions ($count > 2$).
4. **Impact**: Instant, verifiable detection of open holes and non-manifold edges reflected in the Quality Audit report.
5. **Implementation Difficulty**: Medium (Implemented & Tested).
6. **How to Demonstrate**: Show the Quality Audit modal reporting `0 holes` on complete organs (like the patella) vs. `boundary edges detected` when bone extends beyond the scan FOV.

---

### Item 2: Ground-Truth Spatial Validation Metrics (Dice & Hausdorff Distance) [IMPLEMENTED / P1]
1. **Current Implementation & Limitation**: The application had no built-in benchmark utility to compare a predicted mask against ground-truth segmentations.
2. **Why It Matters**: Competition judges in biomedical tracks frequently ask: *"What is your Dice score, and how did you measure accuracy?"* Fabricating a score is unacceptable; providing a rigorous metric evaluation script demonstrates research maturity.
3. **Technical Solution Implemented**: Created `backend/app/utils/accuracy_metrics.py` implementing:
   - **Dice Similarity Coefficient (DSC)**: $\text{DSC} = \frac{2 |A \cap B|}{|A| + |B|}$
   - **Jaccard Index (IoU)**: $\text{IoU} = \frac{|A \cap B|}{|A \cup B|}$
   - **Relative Volume Error (%)**: $\text{RVE} = \frac{V_{pred} - V_{gt}}{V_{gt}} \times 100$
   - **95% Surface Hausdorff Distance (HD)** in true physical millimeters:
     $$d_H(X, Y) = \max \left( \sup_{x \in X} \inf_{y \in Y} d(x, y), \, \sup_{y \in Y} \inf_{x \in X} d(x, y) \right)$$
4. **Impact**: Allows immediate benchmarking whenever annotated datasets (e.g., OAI, SKI10) are evaluated.
5. **Implementation Difficulty**: Medium (Implemented & Unit-Tested).
6. **How to Demonstrate**: Run `test_accuracy_metrics()` live or showcase the validation report.

---

### Item 3: Multi-Series Disambiguation & Body-Part Anomaly Detection [P1]
1. **Current Implementation & Limitation**: If a user uploads an archive containing multiple scan acquisitions (e.g., a localizer scout scan + a diagnostic thin-slice bone reconstruction), or an exam from another body region (e.g. chest), the system currently selects the first series automatically.
2. **Why It Matters**: Scout scans have low slice counts (e.g., 1–3 slices) with wide spacing ($10\text{ mm}$), while diagnostic helical scans have hundreds of slices ($0.5\text{--}1.5\text{ mm}$).
3. **Recommended Improvement**: 
   - Add automated ranking in `DicomService`: rank series by highest slice count and presence of bone-specific kernel tags (e.g., `B70s`, `B30f`, `Bone`).
   - Flag a warning if the DICOM tag `BodyPartExamined != 'KNEE'` or if the Z-extent exceeds typical knee anatomy.
4. **Impact**: Prevents accidental reconstruction of localizer scout scans or wrong anatomical regions.
5. **Implementation Difficulty**: Low to Medium.

---

### Item 4: Interactive Slice-Synchronized 3D Cutting Plane in Viewport [P2]
1. **Current Implementation & Limitation**: The 2D slice viewer and 3D mesh viewer exist side-by-side, but the 3D viewer does not render a visual plane showing where the current slice sits inside the 3D knee model.
2. **Why It Matters**: Showing a semi-transparent colored plane inside the 3D model that moves up and down as the user drags the slice slider provides immediate intuitive visual proof of geometric co-registration.
3. **Recommended Improvement**: In `ThreeMeshViewer.tsx`, render a Three.js `<Plane>` mesh with horizontal position $Y = \text{currentSliceIndex} \cdot dz - \text{center}_Z$, updating in real time as the slice slider moves.
4. **Impact**: Extremely high visual and technical demonstration value for competition judges.
5. **Implementation Difficulty**: Low.

---

### Item 5: Automated Binary STL Re-Import & Dimensional Verification [P2]
1. **Current Implementation & Limitation**: STL files are generated and exported, but verification of the written STL file requires external software (e.g., MeshLab or 3D Slicer).
2. **Why It Matters**: Demonstrating that the exported binary STL can be read back and that its bounding box matches the DICOM coordinates proves full file-format compliance.
3. **Recommended Improvement**: Add an automated test endpoint or CLI verification script that parses the binary STL header, reads facet normals, and checks bounding box dimensions against the voxel tensor.
4. **Impact**: Conclusive proof of export integrity.
5. **Implementation Difficulty**: Low.
