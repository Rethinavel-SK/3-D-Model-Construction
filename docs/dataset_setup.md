# Dataset Setup & Public Knee CT Repositories

## 1. Supported Input Formats
- Single CT series packaged as `.zip`.
- Individual `.dcm` DICOM CT slice files.
- Modality: **CT** (Computed Tomography).

## 2. Recommended Public Benchmark Datasets
For testing and training knee segmentation models:
1. **The Cancer Imaging Archive (TCIA)**:
   - *CT Lymphoma / Soft-tissue Sarcoma / Osteoarthritis datasets*.
   - Free download via NBIA Data Retriever.
2. **Knee Osteoarthritis Initiative (OAI)**:
   - Longitudinal knee CT/MRI scans.
3. **Medical Segmentation Decathlon (MSD)**:
   - Standard reference tasks and evaluation benchmarks.

## 3. Built-in Synthetic Test Generator
If you do not have external DICOM files on hand, use the **One-Click Synthetic Knee CT Demo** in the application interface:
- Simulates realistic anatomical distal femoral condyles, proximal tibial plateau, patella, and fibula.
- Synthesizes realistic Hounsfield Units: Cortical bone (1000–1400 HU), Trabecular bone (350–550 HU), Soft tissue (10–40 HU), and Background air (-1000 HU).
- Fully exercises the complete end-to-end pipeline: slice sorting, 3D volume construction, multi-planar reconstruction, Marching Cubes surface extraction, and technical quality audit.
