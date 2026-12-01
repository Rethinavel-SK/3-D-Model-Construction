from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


# ==============================================================================
# FEATURE 1: AI SEGMENTATION UNCERTAINTY HEATMAP SCHEMAS
# ==============================================================================

class UncertaintyRegionStats(BaseModel):
    low_uncertainty_voxels: int = 0
    moderate_uncertainty_voxels: int = 0
    high_uncertainty_voxels: int = 0
    low_pct: float = 0.0
    moderate_pct: float = 0.0
    high_pct: float = 0.0
    mean_entropy: Optional[float] = None
    max_entropy: Optional[float] = None
    p95_entropy: Optional[float] = None


class UncertaintyResponse(BaseModel):
    study_id: str
    available: bool
    status: str  # 'available' | 'unavailable'
    method: str  # e.g., 'Predictive Entropy (Softmax)' | 'Unavailable'
    is_ai: bool = False
    model_name: Optional[str] = None
    thresholds: Dict[str, float] = Field(
        default_factory=lambda: {"moderate": 0.25, "high": 0.60}
    )
    stats: UncertaintyRegionStats = Field(default_factory=UncertaintyRegionStats)
    high_uncertainty_slices_axial: List[int] = Field(default_factory=list)
    explanation: str
    disclaimer: str = (
        "High uncertainty reflects model prediction ambiguity and indicates regions "
        "that require careful slice review. It does not automatically mean segmentation failure."
    )


class UncertaintyMeshResponse(BaseModel):
    study_id: str
    available: bool
    status: str
    structures: Dict[str, Dict[str, Any]] = Field(default_factory=dict)
    # Per structure: { "vertex_entropy": List[float], "vertex_colors": List[float] }
    explanation: str


# ==============================================================================
# FEATURE 2: AI RECONSTRUCTION QUALITY & RISK PREDICTOR SCHEMAS
# ==============================================================================

class QualityFeatureContribution(BaseModel):
    feature_name: str
    display_name: str
    category: str  # 'DICOM' | 'CT Image' | 'Segmentation' | 'Mesh'
    observed_value: Any
    importance_weight: float
    risk_direction: str  # 'increases_risk' | 'reduces_risk' | 'neutral'
    explanation: str


class QualityPredictionResponse(BaseModel):
    study_id: str
    risk_category: str  # 'Low technical risk' | 'Moderate technical risk' | 'High technical risk'
    prediction_source: str  # 'AI Quality Model' | 'Deterministic Baseline Rules'
    is_ai: bool
    model_name: Optional[str] = None
    model_trained: bool = False
    calibrated_confidence: Optional[float] = None
    risk_score_normalized: float = Field(
        ..., description="Normalized technical risk index in [0.0, 1.0] (rule-based or model probability)"
    )
    extracted_features: Dict[str, Dict[str, Any]]
    contributing_factors: List[QualityFeatureContribution]
    recommended_inspection_areas: List[str]
    status_message: str
    explainability_note: str = (
        "Feature importance indicates correlation with technical audit indicators, "
        "not causal proof of clinical or surgical error."
    )
    research_disclaimer: str = (
        "Technical reconstruction reliability estimate only. Not a clinical or diagnostic assessment."
    )


# ==============================================================================
# FEATURE 3: AI ANATOMICAL LANDMARK DETECTION & MEASUREMENT SCHEMAS
# ==============================================================================

class AnatomicalLandmark(BaseModel):
    id: str
    name: str
    structure: str  # 'femur' | 'tibia' | 'joint'
    physical_coords_mm: List[float]  # [x, y, z] in original DICOM patient coordinate system
    viewer_coords: List[float]       # [x, y, z] in Three.js Y-up centered space
    voxel_coords: List[float]        # [z, y, x]
    confidence: Optional[float] = None
    method: str  # 'Classical Anatomical Geometry' or AI model name
    is_ai: bool = False
    description: str


class AnatomicalMeasurement(BaseModel):
    id: str
    name: str
    value: float
    unit: str  # 'mm' or 'deg'
    landmark_ids: List[str]
    line_segments_viewer: List[List[List[float]]] = Field(
        default_factory=list,
        description="List of [[x1,y1,z1], [x2,y2,z2]] viewer-space segments for 3D rendering"
    )
    approximate_non_clinical: bool = True
    explanation: str


class LandmarkAnalysisResponse(BaseModel):
    study_id: str
    status: str
    method: str
    is_ai: bool
    model_name: Optional[str] = None
    coordinate_system: Dict[str, Any]
    landmarks: List[AnatomicalLandmark]
    measurements: List[AnatomicalMeasurement]
    notes: List[str] = Field(default_factory=list)
    disclaimer: str = (
        "Estimated geometric measurements derived from reconstructed surface masks. "
        "Not clinically validated for orthopedic surgical planning."
    )


# ==============================================================================
# UNIFIED AI INTELLIGENCE STATUS & REPORT SCHEMAS
# ==============================================================================

class AiIntelligenceStatusResponse(BaseModel):
    study_id: str
    segmentation_ai_active: bool
    segmentation_checkpoint: Optional[str] = None
    quality_model_trained: bool
    quality_checkpoint: Optional[str] = None
    landmark_ai_active: bool
    landmark_checkpoint: Optional[str] = None
    uncertainty_cached: bool
    quality_prediction_cached: bool
    landmarks_cached: bool


class UnifiedAiAnalysisReport(BaseModel):
    study_id: str
    generated_at_iso: str
    model_provenance: Dict[str, Any]
    uncertainty_summary: Optional[UncertaintyResponse] = None
    quality_prediction: Optional[QualityPredictionResponse] = None
    anatomical_analysis: Optional[LandmarkAnalysisResponse] = None
    research_ethics_statement: str
