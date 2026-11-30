# Anatoma3D — Backend Service

FastAPI-powered 3D medical image reconstruction and quality evaluation service.

## Requirements
- Python 3.11+
- Dependencies: `fastapi`, `uvicorn`, `pydicom`, `SimpleITK`, `numpy`, `scipy`, `scikit-image`, `scikit-learn`, `python-multipart`, `pillow`

## Running Backend
From the workspace root directory:
```bash
python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000 --reload
```
API docs available at `http://localhost:8000/docs`.

## Running Backend Automated Tests
```bash
python -m pytest backend/tests -v
```
All tests verify DICOM validation, physical spacing preservation, 3D volume reconstruction, classical & AI segmentation contracts, Marching Cubes surface extraction, and quality audit checks.
