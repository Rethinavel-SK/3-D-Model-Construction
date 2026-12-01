from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Query, Response

from app.api.dicom import dicom_service
from app.api.reconstruction import (
    volume_service,
    segmentation_service,
    mesh_service,
)
from app.models.ai_model import discover_available_models
from app.services.uncertainty_service import UncertaintyService
from app.services.reconstruction_intelligence_service import ReconstructionIntelligenceService
from app.services.landmark_detection_service import LandmarkDetectionService
from app.services.anatomical_measurement_service import AnatomicalMeasurementService
from app.schemas.ai_intelligence import (
    UncertaintyResponse,
    UncertaintyMeshResponse,
    QualityPredictionResponse,
    LandmarkAnalysisResponse,
    AiIntelligenceStatusResponse,
    UnifiedAiAnalysisReport,
)

router = APIRouter(prefix="/api/ai-intelligence", tags=["AI Intelligence Module"])

uncertainty_service = UncertaintyService(volume_service, segmentation_service, mesh_service)
intelligence_service = ReconstructionIntelligenceService(
    dicom_service, volume_service, segmentation_service, mesh_service, uncertainty_service
)
landmark_service = LandmarkDetectionService(volume_service, segmentation_service)
measurement_service = AnatomicalMeasurementService(landmark_service)


@router.get("/{study_id}/status", response_model=AiIntelligenceStatusResponse)
def get_ai_intelligence_status(study_id: str):
    """Return active AI model availability and cached analysis flags."""
    seg_models = discover_available_models()
    return AiIntelligenceStatusResponse(
        study_id=study_id,
        segmentation_ai_active=seg_models["ai_active"],
        segmentation_checkpoint=seg_models["active_checkpoint"],
        quality_model_trained=intelligence_service.quality_model.is_trained,
        quality_checkpoint=intelligence_service.quality_model.checkpoint_path,
        landmark_ai_active=landmark_service.landmark_model.is_available(),
        landmark_checkpoint=landmark_service.landmark_model.checkpoint_path,
        uncertainty_cached=study_id in uncertainty_service._summary_cache,
        quality_prediction_cached=intelligence_service.get_cached(study_id) is not None,
        landmarks_cached=measurement_service.get_cached(study_id) is not None,
    )


@router.post("/{study_id}/uncertainty", response_model=UncertaintyResponse)
def compute_uncertainty(
    study_id: str,
    moderate_threshold: float = Query(0.25, ge=0.05, le=0.9),
    high_threshold: float = Query(0.60, ge=0.1, le=0.98),
):
    """Compute predictive entropy uncertainty metrics from AI segmentation probabilities."""
    try:
        return uncertainty_service.compute_uncertainty_summary(
            study_id=study_id,
            moderate_threshold=moderate_threshold,
            high_threshold=high_threshold,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Uncertainty analysis failed: {str(e)}")


@router.get("/{study_id}/uncertainty/slice")
def get_uncertainty_slice_overlay(
    study_id: str,
    plane: str = Query("axial"),
    slice_index: int = Query(0),
    high_only: bool = Query(False),
):
    """Return RGBA PNG heatmap overlay synchronized with orthogonal CT slices."""
    try:
        png_bytes = uncertainty_service.render_uncertainty_slice_overlay(
            study_id=study_id,
            plane=plane,
            slice_idx=slice_index,
            high_only=high_only,
        )
        return Response(content=png_bytes, media_type="image/png")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{study_id}/uncertainty/mesh", response_model=UncertaintyMeshResponse)
def get_uncertainty_mesh_overlay(
    study_id: str,
    high_only: bool = Query(False),
):
    """Return per-vertex uncertainty colors mapped onto the 3D Femur and Tibia meshes."""
    try:
        return uncertainty_service.get_mesh_uncertainty_overlay(
            study_id=study_id,
            high_only=high_only,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{study_id}/quality-prediction", response_model=QualityPredictionResponse)
def predict_reconstruction_quality(study_id: str):
    """Extract pipeline features and predict technical reconstruction risk with explainability."""
    try:
        return intelligence_service.evaluate_reconstruction_intelligence(study_id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Quality prediction failed: {str(e)}")


@router.post("/{study_id}/landmarks", response_model=LandmarkAnalysisResponse)
def detect_anatomical_landmarks(study_id: str):
    """Detect knee anatomical landmarks and compute approximate geometric measurements."""
    try:
        return measurement_service.analyze_anatomy(study_id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Landmark analysis failed: {str(e)}")


@router.get("/{study_id}/report", response_model=UnifiedAiAnalysisReport)
def get_unified_ai_report(study_id: str):
    """Generate downloadable unified AI Intelligence analysis report with full provenance."""
    try:
        unc = uncertainty_service.compute_uncertainty_summary(study_id)
        qual = intelligence_service.get_cached(study_id) or intelligence_service.evaluate_reconstruction_intelligence(study_id)
        try:
            anat = measurement_service.get_cached(study_id) or measurement_service.analyze_anatomy(study_id)
        except Exception:
            anat = None

        seg_models = discover_available_models()
        provenance = {
            "segmentation_ai_available": seg_models["ai_active"],
            "segmentation_checkpoint": seg_models["active_checkpoint"],
            "quality_predictor_trained": intelligence_service.quality_model.is_trained,
            "quality_prediction_source": qual.prediction_source,
            "landmark_ai_available": landmark_service.landmark_model.is_available(),
            "landmark_method": anat.method if anat else "Not executed",
            "local_processing_only": True,
        }

        return UnifiedAiAnalysisReport(
            study_id=study_id,
            generated_at_iso=datetime.now(timezone.utc).isoformat(),
            model_provenance=provenance,
            uncertainty_summary=unc,
            quality_prediction=qual,
            anatomical_analysis=anat,
            research_ethics_statement=(
                "ACADEMIC RESEARCH PROTOTYPE (TECHgium 2026). All outputs clearly distinguish "
                "trained AI inference from classical image-processing baselines and deterministic "
                "engineering rules. Not validated for clinical diagnosis or surgical planning."
            ),
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to generate AI report: {str(e)}")
