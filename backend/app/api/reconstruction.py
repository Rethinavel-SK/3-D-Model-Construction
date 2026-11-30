import os
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Query, Response, Body
from fastapi.responses import FileResponse

from app.api.dicom import dicom_service
from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.services.mesh_service import MeshService
from app.services.quality_service import QualityService
from app.models.ai_model import discover_available_models
from app.schemas.reconstruction import (
    VolumeMetadataResponse,
    SegmentationRequest,
    SegmentationResponse,
    MeshGenerationRequest,
    MeshResponse,
    QualityReportResponse
)

router = APIRouter(prefix="/api/reconstruction", tags=["3D Reconstruction Pipeline"])

volume_service = VolumeService(dicom_service)
segmentation_service = SegmentationService(volume_service)
mesh_service = MeshService(volume_service, segmentation_service)
quality_service = QualityService(dicom_service, volume_service, segmentation_service, mesh_service)

@router.post("/{study_id}/volume", response_model=VolumeMetadataResponse)
def create_volume(study_id: str, series_uid: Optional[str] = None):
    """Reconstruct 3D voxel volume from DICOM series, preserving physical coordinate geometry."""
    try:
        return volume_service.get_volume_metadata(study_id, series_uid)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to build 3D volume: {str(e)}")

@router.get("/{study_id}/volume/metadata", response_model=VolumeMetadataResponse)
def get_volume_metadata(study_id: str):
    try:
        return volume_service.get_volume_metadata(study_id)
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/{study_id}/orthogonal-slice")
def get_orthogonal_slice(
    study_id: str,
    plane: str = Query("axial", description="'axial', 'coronal', or 'sagittal'"),
    slice_index: int = Query(0, description="Slice index along the selected orthogonal plane"),
    window_center: float = Query(300.0, description="HU Window Center"),
    window_width: float = Query(1500.0, description="HU Window Width")
):
    """
    Returns an orthogonal slice (Axial, Coronal, Sagittal) with true physical aspect ratio.
    """
    try:
        png_bytes, meta = volume_service.extract_orthogonal_slice(
            study_id=study_id,
            plane=plane,
            slice_idx=slice_index,
            window_center=window_center,
            window_width=window_width
        )
        return Response(content=png_bytes, media_type="image/png")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/{study_id}/segment", response_model=SegmentationResponse)
def run_segmentation(study_id: str, request: SegmentationRequest):
    """
    Run anatomical segmentation: Mode 1 (Classical Bone Thresholding) or Mode 2 (AI Segmentation).
    """
    try:
        return segmentation_service.run_segmentation(study_id, request)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Segmentation failed: {str(e)}")

@router.post("/{study_id}/segment/edit")
def manual_brush_edit(
    study_id: str,
    plane: str = Body("axial"),
    slice_index: int = Body(0),
    points: List[List[int]] = Body(...),
    action: str = Body("add"),
    label: int = Body(1)
):
    """Apply manual voxel brush edit to a slice during human review."""
    try:
        return segmentation_service.apply_manual_edit(
            study_id=study_id,
            slice_plane=plane,
            slice_idx=slice_index,
            brush_coords=points,
            action=action,
            target_label=label
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/{study_id}/segment/undo")
def undo_manual_edit(study_id: str):
    """Undo the last manual edit operation."""
    try:
        return segmentation_service.undo_manual_edit(study_id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/{study_id}/mesh", response_model=MeshResponse)
def generate_3d_mesh(study_id: str, request: MeshGenerationRequest):
    """
    Generate 3D surface meshes for Femur, Tibia, and other structures using Marching Cubes.
    Returns Three.js-ready geometry buffer data and creates OBJ/STL download files.
    """
    try:
        return mesh_service.generate_meshes(study_id, request)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Mesh generation failed: {str(e)}")

@router.get("/{study_id}/mesh/{structure}")
def download_mesh(
    study_id: str,
    structure: str,
    format: str = Query("obj", description="'obj' or 'stl'")
):
    """Download reconstructed 3D surface mesh as standard OBJ or STL."""
    mesh_dir = mesh_service.get_mesh_dir(study_id)
    clean_name = structure.lower().strip()
    ext = "obj" if format.lower() == "obj" else "stl"
    file_path = os.path.join(mesh_dir, f"{clean_name}.{ext}")

    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=404, 
            detail=f"Mesh file for '{structure}' in format '{format}' not found. Please trigger mesh generation first."
        )

    media_type = "model/obj" if ext == "obj" else "model/stl"
    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=f"{study_id}_{clean_name}.{ext}"
    )

@router.get("/{study_id}/quality", response_model=QualityReportResponse)
def get_quality_report(study_id: str):
    """Run technical quality assessment and return comprehensive validation report."""
    try:
        return quality_service.evaluate_reconstruction_quality(study_id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Quality evaluation failed: {str(e)}")

@router.get("/{study_id}/status")
def get_study_status(study_id: str):
    """Check processing status of study."""
    has_vol = study_id in volume_service._volume_cache or os.path.exists(volume_service.get_study_cache_path(study_id))
    has_mask = study_id in segmentation_service._mask_cache or os.path.exists(segmentation_service.get_mask_path(study_id))
    has_mesh = mesh_service.get_mesh_cached(study_id) is not None

    return {
        "study_id": study_id,
        "volume_ready": has_vol,
        "segmentation_ready": has_mask,
        "mesh_ready": has_mesh,
        "active_models": discover_available_models()["ai_active"]
    }

@router.get("/ai/models")
def get_ai_models_status():
    """Discover available AI model checkpoints and interface specifications."""
    return discover_available_models()
