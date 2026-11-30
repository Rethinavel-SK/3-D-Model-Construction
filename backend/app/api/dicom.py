import os
import uuid
import shutil
from typing import List, Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Response, Query
from fastapi.responses import JSONResponse

from app.services.dicom_service import DicomService
from app.utils.dicom_parser import safe_extract_zip, create_synthetic_knee_ct_dicom
from app.schemas.reconstruction import ScanUploadResponse, SeriesSummary, SliceMetadata

router = APIRouter(prefix="/api/dicom", tags=["DICOM Processing"])
dicom_service = DicomService()

@router.post("/upload", response_model=ScanUploadResponse)
async def upload_dicom_files(
    files: List[UploadFile] = File(...),
    series_description: Optional[str] = Form(None)
):
    """
    Accepts uploaded DICOM files or a ZIP archive containing a DICOM series.
    Safely unpacks, validates headers, and sorts slices spatially.
    """
    study_id = f"study-{uuid.uuid4().hex[:10]}"
    study_dir = dicom_service.get_study_dir(study_id)
    os.makedirs(study_dir, exist_ok=True)

    saved_paths = []
    try:
        for file in files:
            safe_name = os.path.basename(file.filename or "upload.dcm")
            file_dest = os.path.join(study_dir, safe_name)

            with open(file_dest, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)

            # Check if this is a ZIP archive
            if safe_name.lower().endswith(".zip"):
                extracted = safe_extract_zip(file_dest, os.path.join(study_dir, "extracted"))
                saved_paths.extend(extracted)
                # Remove raw zip to save space
                try:
                    os.remove(file_dest)
                except Exception:
                    pass
            else:
                saved_paths.append(file_dest)

        result = dicom_service.process_uploaded_files(study_id, saved_paths)
        return ScanUploadResponse(
            study_id=study_id,
            status="success",
            series_list=result["series_list"],
            selected_series_uid=result["selected_series_uid"],
            total_files=result["total_files"],
            warnings=result["warnings"]
        )
    except Exception as e:
        # Clean up on failure
        dicom_service.delete_study(study_id)
        raise HTTPException(status_code=400, detail=f"Failed to process DICOM upload: {str(e)}")

@router.post("/synthetic-demo", response_model=ScanUploadResponse)
def create_demo_knee_scan():
    """
    Generates a high-fidelity synthetic knee CT scan (Femur, Tibia, Patella with HU densities)
    for instant verification and demo without needing external DICOM files.
    """
    study_id = f"demo-knee-{uuid.uuid4().hex[:8]}"
    study_dir = dicom_service.get_study_dir(study_id)
    
    create_synthetic_knee_ct_dicom(study_dir, num_slices=40, size=128)
    result = dicom_service.process_uploaded_files(study_id, [])
    
    return ScanUploadResponse(
        study_id=study_id,
        status="demo_created",
        series_list=result["series_list"],
        selected_series_uid=result["selected_series_uid"],
        total_files=result["total_files"],
        warnings=["Synthetic test volume generated for software verification (TECHgium)."]
    )

@router.get("/{study_id}/metadata", response_model=List[SeriesSummary])
def get_study_metadata(study_id: str):
    try:
        slices = dicom_service.get_series_slices(study_id)
        if not slices:
            raise HTTPException(status_code=404, detail="No slices found for study")
        # Pull cached summary
        cached = dicom_service._cache.get(study_id)
        if cached:
            return cached["summaries"]
        res = dicom_service.process_uploaded_files(study_id, [])
        return res["series_list"]
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/{study_id}/slices", response_model=List[SliceMetadata])
def get_slices_list(study_id: str, series_uid: Optional[str] = None):
    try:
        return dicom_service.get_slice_metadata_list(study_id, series_uid)
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/{study_id}/slice/{slice_index}")
def get_slice_image(
    study_id: str, 
    slice_index: int,
    series_uid: Optional[str] = None,
    window_center: Optional[float] = Query(None, description="Window center HU"),
    window_width: Optional[float] = Query(None, description="Window width HU")
):
    try:
        png_bytes, stats = dicom_service.render_slice_image(
            study_id=study_id,
            slice_index=slice_index,
            series_uid=series_uid,
            window_center=window_center,
            window_width=window_width
        )
        return Response(content=png_bytes, media_type="image/png")
    except IndexError:
        raise HTTPException(status_code=404, detail="Slice index out of bounds")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{study_id}")
def delete_study(study_id: str):
    """Deletes temporary files associated with the study."""
    success = dicom_service.delete_study(study_id)
    return {"status": "deleted" if success else "failed", "study_id": study_id}
