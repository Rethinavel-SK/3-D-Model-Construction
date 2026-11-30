import os
import shutil
import pytest
import numpy as np
import pydicom

from app.utils.dicom_parser import create_synthetic_knee_ct_dicom, sort_dicom_slices
from app.services.dicom_service import DicomService
from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.services.mesh_service import MeshService
from app.services.quality_service import QualityService
from app.schemas.reconstruction import SegmentationRequest, MeshGenerationRequest

TEST_DATA_DIR = "backend/tests/test_data"

@pytest.fixture(scope="module")
def sample_study():
    """Generates a synthetic test DICOM series and cleans up after test run."""
    study_id = "test-knee-study"
    dest_dir = os.path.join(TEST_DATA_DIR, study_id)
    os.makedirs(dest_dir, exist_ok=True)
    create_synthetic_knee_ct_dicom(dest_dir, num_slices=20, size=64)
    yield study_id, dest_dir
    # Cleanup
    shutil.rmtree(TEST_DATA_DIR, ignore_errors=True)
    if os.path.exists(f"data/processed/{study_id}"):
        shutil.rmtree(f"data/processed/{study_id}", ignore_errors=True)

def test_dicom_service_reading_and_sorting(sample_study):
    study_id, dest_dir = sample_study
    service = DicomService(storage_dir=TEST_DATA_DIR)
    
    summary = service.process_uploaded_files(study_id, [])
    assert summary["study_id"] == study_id
    assert len(summary["series_list"]) >= 1
    
    primary = summary["series_list"][0]
    assert primary.num_slices == 20
    assert primary.rows == 64
    assert primary.columns == 64
    assert primary.spacing_regular is True

    # Test slice rendering
    png_bytes, stats = service.render_slice_image(study_id, slice_index=5)
    assert len(png_bytes) > 0
    assert stats["slice_index"] == 5

def test_volume_service_reconstruction(sample_study):
    study_id, _ = sample_study
    dicom_svc = DicomService(storage_dir=TEST_DATA_DIR)
    vol_svc = VolumeService(dicom_svc, processed_dir="data/processed")

    vol_data = vol_svc.build_or_get_volume(study_id)
    assert "volume" in vol_data
    assert vol_data["volume"].shape == (20, 64, 64)
    assert len(vol_data["spacing"]) == 3
    # Spacing z, y, x
    assert vol_data["spacing"][0] > 0
    assert vol_data["spacing"][1] > 0
    assert vol_data["spacing"][2] > 0

    meta = vol_svc.get_volume_metadata(study_id)
    assert meta.num_slices == 20
    assert meta.dimensions == [20, 64, 64]

    # Orthogonal slices test
    for plane in ["axial", "coronal", "sagittal"]:
        png_bytes, slice_meta = vol_svc.extract_orthogonal_slice(study_id, plane=plane, slice_idx=5)
        assert len(png_bytes) > 0
        assert slice_meta["plane"] == plane

def test_segmentation_service_classical(sample_study):
    study_id, _ = sample_study
    dicom_svc = DicomService(storage_dir=TEST_DATA_DIR)
    vol_svc = VolumeService(dicom_svc, processed_dir="data/processed")
    seg_svc = SegmentationService(vol_svc, processed_dir="data/processed")

    req = SegmentationRequest(
        method="threshold",
        threshold_lower=200.0,
        threshold_upper=3000.0,
        separate_bones=True
    )
    resp = seg_svc.run_segmentation(study_id, req)
    assert resp.status == "completed"
    assert resp.is_ai is False
    assert len(resp.structures) >= 1

    mask = seg_svc.get_segmentation_mask(study_id)
    assert mask.shape == (20, 64, 64)
    assert np.sum(mask > 0) > 0

def test_mesh_generation_and_export(sample_study):
    study_id, _ = sample_study
    dicom_svc = DicomService(storage_dir=TEST_DATA_DIR)
    vol_svc = VolumeService(dicom_svc, processed_dir="data/processed")
    seg_svc = SegmentationService(vol_svc, processed_dir="data/processed")
    mesh_svc = MeshService(vol_svc, seg_svc, processed_dir="data/processed")

    req = MeshGenerationRequest(smooth_iterations=1, step_size=1)
    mesh_resp = mesh_svc.generate_meshes(study_id, req)

    assert mesh_resp.status == "completed"
    assert len(mesh_resp.meshes) > 0
    assert len(mesh_resp.threejs_data) > 0

    for name, info in mesh_resp.meshes.items():
        assert info.vertex_count > 0
        assert info.face_count > 0
        assert info.surface_area_cm2 > 0
        assert info.volume_cm3 >= 0

        # Check export files exist
        mesh_dir = mesh_svc.get_mesh_dir(study_id)
        assert os.path.exists(os.path.join(mesh_dir, f"{name}.obj"))
        assert os.path.exists(os.path.join(mesh_dir, f"{name}.stl"))

def test_quality_service_evaluation(sample_study):
    study_id, _ = sample_study
    dicom_svc = DicomService(storage_dir=TEST_DATA_DIR)
    vol_svc = VolumeService(dicom_svc, processed_dir="data/processed")
    seg_svc = SegmentationService(vol_svc, processed_dir="data/processed")
    mesh_svc = MeshService(vol_svc, seg_svc, processed_dir="data/processed")
    quality_svc = QualityService(dicom_svc, vol_svc, seg_svc, mesh_svc)

    report = quality_svc.evaluate_reconstruction_quality(study_id)
    assert report.total_checks > 0
    assert report.overall_status in ["passed", "review_recommended", "error"]
    assert len(report.checks) > 0
    assert "ACADEMIC RESEARCH PROTOTYPE" in report.research_disclaimer
