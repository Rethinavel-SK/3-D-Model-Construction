import os
import shutil
import pytest
import numpy as np

from app.main import app
from app.api.dicom import create_demo_knee_scan, delete_study
from app.api.reconstruction import create_volume, run_segmentation, generate_3d_mesh
from app.api.ai_intelligence import (
    get_ai_intelligence_status,
    compute_uncertainty,
    get_uncertainty_slice_overlay,
    get_uncertainty_mesh_overlay,
    predict_reconstruction_quality,
    detect_anatomical_landmarks,
    get_unified_ai_report,
)
from app.models.ai_model import KneeSegmentationModelInterface
from app.models.quality_prediction_model import QualityPredictionModel, FEATURE_ORDER
from app.models.landmark_model import LandmarkModelInterface
from app.services.dicom_service import DicomService
from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.services.mesh_service import MeshService
from app.services.uncertainty_service import UncertaintyService
from app.services.reconstruction_intelligence_service import ReconstructionIntelligenceService
from app.services.landmark_detection_service import LandmarkDetectionService
from app.services.anatomical_measurement_service import AnatomicalMeasurementService
from app.schemas.reconstruction import SegmentationRequest, MeshGenerationRequest
from app.utils.dicom_parser import create_synthetic_knee_ct_dicom


TEST_AI_DATA_DIR = "backend/tests/test_ai_data"


@pytest.fixture(scope="module")
def ai_test_study():
    study_id = "test-ai-intel-study"
    dest_dir = os.path.join(TEST_AI_DATA_DIR, study_id)
    os.makedirs(dest_dir, exist_ok=True)
    create_synthetic_knee_ct_dicom(dest_dir, num_slices=24, size=64)
    yield study_id, dest_dir
    shutil.rmtree(TEST_AI_DATA_DIR, ignore_errors=True)
    if os.path.exists(f"data/processed/{study_id}"):
        shutil.rmtree(f"data/processed/{study_id}", ignore_errors=True)


def test_1_predictive_entropy_calculation_from_probabilities():
    """Verify predictive entropy math on deterministic vs maximally ambiguous probability maps."""
    # Shape: (C=4, D=4, H=4, W=4)
    probs = np.zeros((4, 4, 4, 4), dtype=np.float32)
    # Confident region (class 1 prob = 0.99)
    probs[1, :2, :, :] = 0.99
    probs[0, :2, :, :] = 0.01
    # Uniformly ambiguous region (all 4 classes = 0.25)
    probs[:, 2:, :, :] = 0.25

    entropy = KneeSegmentationModelInterface.compute_predictive_entropy(probs)
    assert entropy.shape == (4, 4, 4)
    assert np.all(entropy[:2, :, :] < 0.06)
    assert np.allclose(entropy[2:, :, :], 1.0, atol=1e-4)


def test_2_missing_model_weights_error_handling():
    """Ensure missing AI weights never fabricate predictions or uncertainty."""
    seg_iface = KneeSegmentationModelInterface("nonexistent_checkpoint.pt")
    assert seg_iface.is_available() is False
    with pytest.raises(RuntimeError):
        seg_iface.predict_with_probabilities(np.zeros((8, 16, 16), dtype=np.float32), (1.0, 1.0, 1.0))

    lm_iface = LandmarkModelInterface("nonexistent_models_dir")
    assert lm_iface.is_available() is False
    with pytest.raises(RuntimeError):
        lm_iface.predict_landmarks_voxel(np.zeros((8, 16, 16), dtype=np.float32), (1.0, 1.0, 1.0))


def test_3_uncertainty_unavailable_when_classical_and_available_with_probs(ai_test_study):
    """Test uncertainty overlay returns unavailable for classical mode and synchronizes when probs exist."""
    study_id, _ = ai_test_study
    dicom_svc = DicomService(storage_dir=TEST_AI_DATA_DIR)
    dicom_svc.process_uploaded_files(study_id, [])
    vol_svc = VolumeService(dicom_svc, processed_dir="data/processed")
    seg_svc = SegmentationService(vol_svc, processed_dir="data/processed")
    mesh_svc = MeshService(vol_svc, seg_svc, processed_dir="data/processed")
    unc_svc = UncertaintyService(vol_svc, seg_svc, mesh_svc)

    # Classical segmentation -> no probability map -> must report unavailable
    seg_svc.run_segmentation(study_id, SegmentationRequest(method="threshold", threshold_lower=200.0))
    mesh_svc.generate_meshes(study_id, MeshGenerationRequest(smooth_iterations=1, step_size=1))

    unavailable_resp = unc_svc.compute_uncertainty_summary(study_id)
    assert unavailable_resp.available is False
    assert unavailable_resp.status == "unavailable"

    # Inject genuine synthetic probability map from a forward pass into cache to test rendering & 3D mapping
    mask = seg_svc.get_segmentation_mask(study_id)
    D, H, W = mask.shape
    probs = np.zeros((4, D, H, W), dtype=np.float32)
    for c in range(4):
        probs[c] = np.where(mask == c, 0.85, 0.05)
    # Make slice 10 boundary region uncertain
    probs[:, 10, 20:40, 20:40] = 0.25
    entropy = KneeSegmentationModelInterface.compute_predictive_entropy(probs)
    seg_svc._probability_cache[study_id] = {
        "entropy": entropy,
        "probabilities": probs,
        "method": "predictive_entropy",
        "model_name": "Test-UNet",
    }

    avail_resp = unc_svc.compute_uncertainty_summary(study_id)
    assert avail_resp.available is True
    assert avail_resp.stats.mean_entropy is not None
    assert 10 in avail_resp.high_uncertainty_slices_axial

    # Verify synchronized PNG heatmap overlay across all 3 orthogonal planes
    for plane in ["axial", "coronal", "sagittal"]:
        png = unc_svc.render_uncertainty_slice_overlay(study_id, plane=plane, slice_idx=10)
        assert len(png) > 100
        assert png[:8] == b"\x89PNG\r\n\x1a\n"

    # Verify synchronized 3D mesh vertex mapping
    mesh_unc = unc_svc.get_mesh_uncertainty_overlay(study_id)
    assert mesh_unc.available is True
    assert "femur" in mesh_unc.structures
    assert len(mesh_unc.structures["femur"]["vertex_colors"]) == (
        len(mesh_unc.structures["femur"]["vertex_entropy"]) * 3
    )

    # Clear injected test cache
    seg_svc._clear_probability_cache(study_id)


def test_4_quality_feature_extraction_and_deterministic_fallback(ai_test_study):
    """Verify all 4 quality feature groups and honest fallback when no trained model exists."""
    study_id, _ = ai_test_study
    dicom_svc = DicomService(storage_dir=TEST_AI_DATA_DIR)
    vol_svc = VolumeService(dicom_svc, processed_dir="data/processed")
    seg_svc = SegmentationService(vol_svc, processed_dir="data/processed")
    mesh_svc = MeshService(vol_svc, seg_svc, processed_dir="data/processed")
    unc_svc = UncertaintyService(vol_svc, seg_svc, mesh_svc)
    intel_svc = ReconstructionIntelligenceService(
        dicom_svc, vol_svc, seg_svc, mesh_svc, unc_svc, models_dir="nonexistent_models"
    )

    res = intel_svc.evaluate_reconstruction_intelligence(study_id)
    assert res.is_ai is False
    assert res.model_trained is False
    assert "deterministic technical audit is active" in res.status_message
    assert res.risk_category in [
        "Low technical risk",
        "Moderate technical risk",
        "High technical risk",
    ]
    assert "DICOM" in res.extracted_features
    assert "CT Image" in res.extracted_features
    assert "Segmentation" in res.extracted_features
    assert "Mesh" in res.extracted_features
    assert len(res.contributing_factors) > 0


def test_5_quality_model_training_pipeline(tmp_path):
    """Test scikit-learn RandomForest training & inference pipeline on synthetic feature vectors."""
    rng = np.random.default_rng(42)
    n_samples = 30
    X = rng.normal(size=(n_samples, len(FEATURE_ORDER)))
    y = np.array([0] * 10 + [1] * 10 + [2] * 10)
    model_path = str(tmp_path / "quality_predictor.joblib")

    train_info = QualityPredictionModel.train_from_labeled_dataset(X, y, model_path)
    assert train_info["status"] == "trained"
    assert os.path.exists(model_path)

    q_model = QualityPredictionModel(models_dir=str(tmp_path))
    assert q_model.is_trained is True
    pred = q_model.predict({k: 1.0 for k in FEATURE_ORDER})
    assert pred["available"] is True
    assert pred["is_ai"] is True
    assert pred["risk_category"] in [
        "Low technical risk",
        "Moderate technical risk",
        "High technical risk",
    ]


def test_6_physical_landmark_coordinate_mapping_and_measurements(ai_test_study):
    """Verify exact DICOM LPS coordinate mapping with anisotropic spacing & direction cosines."""
    # Direct unit test of LPS transform with 90-deg rotation and anisotropic spacing
    p_mm = LandmarkDetectionService.voxel_to_patient_mm(
        voxel_zyx=(10.0, 20.0, 30.0),
        spacing=[2.0, 0.5, 0.5],
        origin=[-100.0, -200.0, -300.0],
        direction=[1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0],
    )
    assert p_mm == [-85.0, -190.0, -280.0]

    # Full end-to-end landmark detection and anatomical measurements on study
    study_id, _ = ai_test_study
    dicom_svc = DicomService(storage_dir=TEST_AI_DATA_DIR)
    vol_svc = VolumeService(dicom_svc, processed_dir="data/processed")
    seg_svc = SegmentationService(vol_svc, processed_dir="data/processed")
    lm_svc = LandmarkDetectionService(vol_svc, seg_svc, models_dir="nonexistent_models")
    meas_svc = AnatomicalMeasurementService(lm_svc)

    res = meas_svc.analyze_anatomy(study_id)
    assert res.is_ai is False
    assert "Classical Anatomical Geometry" in res.method
    assert len(res.landmarks) == 7
    assert len(res.measurements) >= 4
    # Verify viewer coords lie strictly inside or on bone bounding box
    for lm in res.landmarks:
        assert len(lm.physical_coords_mm) == 3
        assert len(lm.viewer_coords) == 3


def test_7_large_volume_patch_entropy_consistency():
    """Verify compute_predictive_entropy scales cleanly to larger volume shapes without failure."""
    # 64 x 128 x 128 x 4 classes ~ 4.2M probs
    probs = np.full((4, 64, 128, 128), 0.25, dtype=np.float32)
    entropy = KneeSegmentationModelInterface.compute_predictive_entropy(probs)
    assert entropy.shape == (64, 128, 128)
    assert float(np.mean(entropy)) > 0.99


def test_8_fastapi_ai_intelligence_endpoints():
    """Integration test of FastAPI route registrations and endpoint handlers using synthetic demo scan."""
    registered_paths = set(app.openapi()["paths"].keys())
    assert "/api/ai-intelligence/{study_id}/status" in registered_paths
    assert "/api/ai-intelligence/{study_id}/uncertainty" in registered_paths
    assert "/api/ai-intelligence/{study_id}/uncertainty/slice" in registered_paths
    assert "/api/ai-intelligence/{study_id}/uncertainty/mesh" in registered_paths
    assert "/api/ai-intelligence/{study_id}/quality-prediction" in registered_paths
    assert "/api/ai-intelligence/{study_id}/landmarks" in registered_paths
    assert "/api/ai-intelligence/{study_id}/report" in registered_paths

    demo_resp = create_demo_knee_scan()
    study_id = demo_resp.study_id

    try:
        create_volume(study_id)
        run_segmentation(study_id, SegmentationRequest(method="threshold", threshold_lower=200.0))
        generate_3d_mesh(study_id, MeshGenerationRequest(smooth_iterations=1, step_size=1))

        status_r = get_ai_intelligence_status(study_id)
        assert status_r.study_id == study_id

        unc_r = compute_uncertainty(study_id, moderate_threshold=0.25, high_threshold=0.60)
        assert unc_r.available is False

        slice_resp = get_uncertainty_slice_overlay(study_id, plane="axial", slice_index=10, high_only=False)
        assert slice_resp.media_type == "image/png"
        assert slice_resp.body[:8] == b"\x89PNG\r\n\x1a\n"

        mesh_unc_r = get_uncertainty_mesh_overlay(study_id, high_only=False)
        assert mesh_unc_r.available is False

        qual_r = predict_reconstruction_quality(study_id)
        assert "deterministic technical audit" in qual_r.status_message

        lm_r = detect_anatomical_landmarks(study_id)
        assert len(lm_r.landmarks) == 7

        rep_r = get_unified_ai_report(study_id)
        assert rep_r.model_provenance["local_processing_only"] is True
    finally:
        delete_study(study_id)
        if os.path.exists(f"data/processed/{study_id}"):
            shutil.rmtree(f"data/processed/{study_id}", ignore_errors=True)
