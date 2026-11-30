from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class SliceMetadata(BaseModel):
    index: int
    instance_number: Optional[int] = None
    slice_location: Optional[float] = None
    image_position: Optional[List[float]] = None
    thickness: Optional[float] = None

class SeriesSummary(BaseModel):
    series_instance_uid: str
    series_description: Optional[str] = "CT Series"
    series_number: Optional[int] = 1
    modality: str = "CT"
    num_slices: int
    rows: int
    columns: int
    pixel_spacing: List[float] = [1.0, 1.0]
    slice_thickness: float = 1.0
    patient_id: str = "ANONYMIZED"
    patient_name: str = "ANONYMIZED"
    study_date: Optional[str] = None
    window_center: Optional[float] = 300.0
    window_width: Optional[float] = 1500.0
    rescale_intercept: float = 0.0
    rescale_slope: float = 1.0
    spacing_regular: bool = True
    estimated_z_spacing: float = 1.0

class ScanUploadResponse(BaseModel):
    study_id: str
    status: str
    series_list: List[SeriesSummary]
    selected_series_uid: str
    total_files: int
    warnings: List[str] = []

class VolumeMetadataResponse(BaseModel):
    study_id: str
    dimensions: List[int] = Field(..., description="[Depth, Height, Width] (Z, Y, X)")
    spacing: List[float] = Field(..., description="[dz, dy, dx] in mm")
    origin: List[float] = Field(..., description="[x, y, z] in mm")
    direction: List[float]
    min_hu: float
    max_hu: float
    mean_hu: float
    physical_size_mm: List[float] = Field(..., description="[Z_size, Y_size, X_size] in mm")
    num_slices: int

class SegmentationRequest(BaseModel):
    method: str = Field("threshold", description="'threshold' or 'ai'")
    threshold_lower: float = Field(200.0, description="Lower Hounsfield Unit threshold for bone")
    threshold_upper: float = Field(3000.0, description="Upper Hounsfield Unit threshold for bone")
    separate_bones: bool = Field(True, description="Separate femur and tibia using anatomical heuristics")
    remove_small_objects_size: int = Field(500, description="Minimum voxel size to preserve")
    fill_holes: bool = Field(True, description="Apply morphological hole filling")

class StructureInfo(BaseModel):
    label_id: int
    name: str
    color: str
    voxel_count: int
    volume_cm3: float

class SegmentationResponse(BaseModel):
    study_id: str
    method: str
    model_name: Optional[str] = None
    model_version: Optional[str] = None
    is_ai: bool
    status: str
    processing_time_sec: float
    structures: List[StructureInfo]
    confidence_score: Optional[float] = None
    uncertainty_available: bool = False
    notes: List[str] = []

class MeshGenerationRequest(BaseModel):
    smooth_iterations: int = Field(2, ge=0, le=10, description="Laplacian smoothing iterations")
    step_size: int = Field(1, ge=1, le=4, description="Marching cubes step size")

class MeshInfo(BaseModel):
    structure_name: str
    vertex_count: int
    face_count: int
    surface_area_cm2: float
    volume_cm3: float
    bounding_box_min: List[float]
    bounding_box_max: List[float]
    is_watertight: bool = True
    boundary_edges: int = 0
    non_manifold_edges: int = 0
    degenerate_faces: int = 0
    obj_url: str
    stl_url: str

class MeshResponse(BaseModel):
    study_id: str
    status: str
    processing_time_sec: float
    meshes: Dict[str, MeshInfo]
    threejs_data: Dict[str, Any]

class QualityCheckItem(BaseModel):
    check_name: str
    passed: bool
    severity: str = Field("info", description="'info', 'warning', or 'error'")
    details: str

class QualityReportResponse(BaseModel):
    study_id: str
    overall_status: str
    quality_label: str
    total_checks: int
    passed_checks: int
    warnings: List[str]
    checks: List[QualityCheckItem]
    mesh_statistics: Dict[str, Any]
    volume_statistics: Dict[str, Any]
    segmentation_info: Dict[str, Any]
    duration_sec: float
    research_disclaimer: str = (
        "ACADEMIC RESEARCH PROTOTYPE FOR TECHGIUM CHALLENGE. "
        "Not approved for diagnostic, surgical planning, or clinical medical use."
    )
