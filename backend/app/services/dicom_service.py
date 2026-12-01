import os
import glob
import io
import base64
import shutil
from typing import List, Dict, Any, Optional, Tuple
import numpy as np
from PIL import Image
import pydicom
from pydicom.dataset import FileDataset

from app.utils.dicom_parser import (
    safe_extract_zip, 
    is_valid_dicom_file, 
    sort_dicom_slices
)
from app.schemas.reconstruction import SeriesSummary, SliceMetadata

class DicomService:
    def __init__(self, storage_dir: str = "data/uploads"):
        self.storage_dir = storage_dir
        os.makedirs(self.storage_dir, exist_ok=True)
        # In-memory index of parsed series per study
        self._cache: Dict[str, Dict[str, Any]] = {}

    def get_study_dir(self, study_id: str) -> str:
        return os.path.join(self.storage_dir, study_id)

    def process_uploaded_files(self, study_id: str, uploaded_paths: List[str]) -> Dict[str, Any]:
        """
        Scan all files in study directory, find valid DICOMs, group by series, and sort them.
        """
        study_dir = self.get_study_dir(study_id)
        
        # Discover all candidate files recursively
        all_candidate_files = []
        for root, _, files in os.walk(study_dir):
            for f in files:
                full_path = os.path.join(root, f)
                all_candidate_files.append(full_path)

        # Parse valid DICOM files
        series_dict: Dict[str, List[FileDataset]] = {}
        invalid_count = 0
        
        for file_path in all_candidate_files:
            try:
                ds = pydicom.dcmread(file_path, force=False)
                # Check for pixel data
                if hasattr(ds, 'PixelData') and hasattr(ds, 'SeriesInstanceUID'):
                    series_uid = str(ds.SeriesInstanceUID)
                    if series_uid not in series_dict:
                        series_dict[series_uid] = []
                    series_dict[series_uid].append(ds)
                else:
                    invalid_count += 1
            except Exception:
                invalid_count += 1

        if not series_dict:
            raise ValueError("No valid DICOM CT slices with pixel data found in the uploaded package.")

        # Sort slices spatially for each series and compile summary
        series_summaries: List[SeriesSummary] = []
        warnings: List[str] = []
        
        for series_uid, raw_slices in series_dict.items():
            sorted_slices, spatial_info = sort_dicom_slices(raw_slices)
            series_dict[series_uid] = sorted_slices
            warnings.extend(spatial_info.get("warnings", []))
            
            ref = sorted_slices[0]
            
            # De-identify patient data
            patient_id = "ANON-" + str(getattr(ref, 'PatientID', 'UNKNOWN'))[-4:]
            patient_name = "ANONYMIZED_PATIENT"
            
            # Pixel spacing
            ps = [1.0, 1.0]
            if hasattr(ref, 'PixelSpacing'):
                ps = [float(x) for x in ref.PixelSpacing]
                
            thickness = float(getattr(ref, 'SliceThickness', spatial_info.get('estimated_z_spacing', 1.0)))
            
            summary = SeriesSummary(
                series_instance_uid=series_uid,
                series_description=str(getattr(ref, 'SeriesDescription', f'Series {getattr(ref, "SeriesNumber", 1)}')),
                series_number=int(getattr(ref, 'SeriesNumber', 1)),
                modality=str(getattr(ref, 'Modality', 'CT')),
                num_slices=len(sorted_slices),
                rows=int(ref.Rows),
                columns=int(ref.Columns),
                pixel_spacing=ps,
                slice_thickness=thickness,
                patient_id=patient_id,
                patient_name=patient_name,
                study_date=str(getattr(ref, 'StudyDate', 'Unknown')),
                window_center=float(getattr(ref, 'WindowCenter', 300.0) if not isinstance(getattr(ref, 'WindowCenter', 300.0), pydicom.multival.MultiValue) else getattr(ref, 'WindowCenter')[0]),
                window_width=float(getattr(ref, 'WindowWidth', 1500.0) if not isinstance(getattr(ref, 'WindowWidth', 1500.0), pydicom.multival.MultiValue) else getattr(ref, 'WindowWidth')[0]),
                rescale_intercept=float(getattr(ref, 'RescaleIntercept', 0.0)),
                rescale_slope=float(getattr(ref, 'RescaleSlope', 1.0)),
                spacing_regular=spatial_info.get("spacing_regular", True),
                estimated_z_spacing=float(spatial_info.get("estimated_z_spacing", thickness))
            )
            series_summaries.append(summary)

        # Select series with most slices (typical CT volume series)
        series_summaries.sort(key=lambda s: s.num_slices, reverse=True)
        primary_series_uid = series_summaries[0].series_instance_uid

        # Cache in memory for fast slice serving
        self._cache[study_id] = {
            "series_dict": series_dict,
            "summaries": series_summaries,
            "selected_series_uid": primary_series_uid,
            "warnings": warnings
        }

        return {
            "study_id": study_id,
            "series_list": series_summaries,
            "selected_series_uid": primary_series_uid,
            "total_files": len(all_candidate_files),
            "warnings": warnings
        }

    def get_series_slices(self, study_id: str, series_uid: Optional[str] = None) -> List[FileDataset]:
        """Retrieve sorted slices for a study/series."""
        if study_id not in self._cache:
            # Rehydrate from disk
            self.process_uploaded_files(study_id, [])
            
        data = self._cache[study_id]
        target_uid = series_uid or data["selected_series_uid"]
        if target_uid not in data["series_dict"]:
            raise KeyError(f"Series UID {target_uid} not found in study {study_id}.")
        return data["series_dict"][target_uid]

    def get_slice_metadata_list(self, study_id: str, series_uid: Optional[str] = None) -> List[SliceMetadata]:
        slices = self.get_series_slices(study_id, series_uid)
        result = []
        for idx, s in enumerate(slices):
            pos = [float(p) for p in s.ImagePositionPatient] if hasattr(s, 'ImagePositionPatient') else None
            loc = float(s.SliceLocation) if hasattr(s, 'SliceLocation') else None
            thick = float(s.SliceThickness) if hasattr(s, 'SliceThickness') else None
            inst = int(s.InstanceNumber) if hasattr(s, 'InstanceNumber') else idx + 1
            result.append(SliceMetadata(
                index=idx,
                instance_number=inst,
                slice_location=loc,
                image_position=pos,
                thickness=thick
            ))
        return result

    def render_slice_image(
        self, 
        study_id: str, 
        slice_index: int, 
        series_uid: Optional[str] = None,
        window_center: Optional[float] = None,
        window_width: Optional[float] = None
    ) -> Tuple[bytes, Dict[str, Any]]:
        """
        Convert DICOM slice pixel data to calibrated Hounsfield Units, apply Window/Level,
        and return encoded PNG image bytes with statistics.
        """
        slices = self.get_series_slices(study_id, series_uid)
        if slice_index < 0 or slice_index >= len(slices):
            raise IndexError(f"Slice index {slice_index} out of bounds (0..{len(slices)-1}).")

        ds = slices[slice_index]
        pixels = ds.pixel_array.astype(np.float32)

        # Apply Rescale Slope and Intercept to get Hounsfield Units (HU)
        slope = float(getattr(ds, 'RescaleSlope', 1.0))
        intercept = float(getattr(ds, 'RescaleIntercept', 0.0))
        hu = pixels * slope + intercept

        # Determine Window and Level (Center)
        # Default Bone window: Center 300, Width 1500 (-450 HU to +1050 HU)
        wc = window_center
        ww = window_width
        if wc is None:
            raw_wc = getattr(ds, 'WindowCenter', 300.0)
            wc = float(raw_wc[0] if isinstance(raw_wc, pydicom.multival.MultiValue) else raw_wc)
        if ww is None:
            raw_ww = getattr(ds, 'WindowWidth', 1500.0)
            ww = float(raw_ww[0] if isinstance(raw_ww, pydicom.multival.MultiValue) else raw_ww)

        # Windowing calculation
        # Lower bound = C - 0.5 * W
        # Upper bound = C + 0.5 * W
        lower = wc - 0.5 * ww
        upper = wc + 0.5 * ww

        windowed = np.clip(hu, lower, upper)
        norm = (windowed - lower) / max(upper - lower, 1e-4) * 255.0
        img_array = norm.astype(np.uint8)

        # Convert to PNG via Pillow
        pil_img = Image.fromarray(img_array)
        buf = io.BytesIO()
        pil_img.save(buf, format="PNG")
        png_bytes = buf.getvalue()

        stats = {
            "slice_index": slice_index,
            "min_hu": float(np.min(hu)),
            "max_hu": float(np.max(hu)),
            "mean_hu": float(np.mean(hu)),
            "window_center": wc,
            "window_width": ww,
            "rows": int(ds.Rows),
            "columns": int(ds.Columns)
        }
        return png_bytes, stats

    def delete_study(self, study_id: str) -> bool:
        """Remove study files from disk and cache."""
        study_dir = self.get_study_dir(study_id)
        if os.path.exists(study_dir):
            shutil.rmtree(study_dir, ignore_errors=True)
        if study_id in self._cache:
            del self._cache[study_id]
        return True
