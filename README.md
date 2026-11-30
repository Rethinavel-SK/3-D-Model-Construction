# Anatoma3D — AI-Assisted, Quality-Aware 3D Anatomical Reconstruction from Knee DICOM CT Scans

> **Academic Research & Engineering Prototype**  
> Developed for the **TECHgium Innovation Challenge 2026**

---

## 📌 Executive Summary

**Anatoma3D** is an end-to-end medical imaging web application that converts a patient's 2D knee CT DICOM image series into an anatomically accurate, interactive 3D reconstruction. It features:
- **Physical Geometry Preservation**: Spatial slice sorting by projection along the slice normal (ImageOrientationPatient & ImagePositionPatient), rather than filenames.
- **Calibrated 3D Voxel Volume**: Conversion of raw attenuation to calibrated Hounsfield Units (HU) with voxel spacing preservation ($dz, dy, dx$).
- **Anatomical Bone Segmentation**: Separation of the distal femur and proximal tibia via morphological heuristics or deep learning (MONAI/PyTorch 3D UNet interface).
- **Watertight 3D Surface Reconstruction**: Marching Cubes isosurface extraction, volume-preserving Laplacian smoothing, and export to **OBJ** and **STL** formats.
- **Automated Technical Quality Audit**: Multi-criteria verification inspecting slice continuity, HU density range, volume plausibility, and mesh integrity.
- **Interactive Medical Split-View UI**: Synchronized multi-planar CT slice viewer (Axial, Coronal, Sagittal) with window/level presets (Bone, Soft Tissue, Full), manual review brush editing, and a Three.js / React Three Fiber 3D viewport.

---

## 🏗️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, React Three Drei, Zustand, Axios, Lucide Icons.
- **Backend**: Python 3.11+, FastAPI, Uvicorn, SimpleITK, pydicom, NumPy, SciPy, scikit-image, scikit-learn, Pillow.
- **AI/ML**: PyTorch / MONAI 3D UNet interface with uncertainty estimation.
- **File Formats**: DICOM CT input, Wavefront OBJ & Binary STL export, JSON quality reports.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.11+
- Node.js v18+ and npm

### 2. Backend Setup
From the repository root directory:
```bash
# 1. Install backend dependencies
python -m pip install -r backend/requirements.txt

# 2. Run backend test suite
python -m pytest backend/tests -v

# 3. Launch the FastAPI server
python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000 --reload
```
The backend API documentation will be accessible at: `http://localhost:8000/docs`

### 3. Frontend Setup
In a new terminal window:
```bash
# 1. Navigate to frontend directory
cd frontend

# 2. Install frontend packages
npm install

# 3. Launch Vite dev server
npm run dev
```
Open your browser and navigate to: `http://localhost:5173`

---

## 🔬 Key Application Features

### 1. One-Click Synthetic Knee CT Demo
For instant evaluation without requiring external patient DICOM archives:
- Click **"One-Click Knee CT Demo"** on the Dashboard or Workspace page.
- Synthesizes an anatomically realistic knee CT series (distal femur, patella, proximal tibia, fibula) with calibrated cortical and trabecular Hounsfield Units.
- Automatically builds the 3D volume and unlocks immediate multi-planar slice inspection and surface reconstruction.

### 2. Multi-Planar Slice Viewer
- Switch seamlessly between **Axial**, **Coronal**, and **Sagittal** orthogonal projections.
- Adjusted dynamically for anisotropic voxel aspect ratios.
- Calibrated Window/Level controls:
  - **Bone**: Window Center 300 HU, Window Width 1500 HU (-450 to +1050 HU).
  - **Soft Tissue**: Window Center 40 HU, Window Width 400 HU (-160 to +240 HU).
  - **Full Dynamic Range**: Center 500 HU, Width 2500 HU.

### 3. Interactive 3D Anatomy Viewport
- Full orbit rotation, pan, zoom, and camera reset.
- Individual anatomical structure visibility toggles (Femur, Tibia, Patella) with distinct anatomical colors.
- Wireframe mesh inspection mode.
- 3D coordinate axes and millimeter scale bounding box.
- Export actual reconstructed **OBJ** and **STL** 3D files.

### 4. Technical Quality Audit & Verification Report
- Evaluates:
  1. Slice Count & Z-axis coverage.
  2. Uniform slice spacing regularity.
  3. CT density dynamic range sanity (HU calibration).
  4. Anatomical bone volume plausibility (e.g., typical adult human knee: 150–900 cm³).
  5. Anatomical separation of joint gap between Femur and Tibia.
  6. Watertight isosurface mesh integrity (vertex & face validation).
- Download full machine-readable JSON reports.

---

## 🛡️ Academic Research & Clinical Disclaimer

> **IMPORTANT**: This software is an **academic research prototype** developed for the TECHgium innovation challenge. It has **not** been certified, cleared, or approved by the FDA, CE, or any regulatory body as a medical device. It is intended solely for research, educational demonstration, and engineering evaluation. It must **never** be used for diagnostic, surgical planning, or clinical treatment purposes.
