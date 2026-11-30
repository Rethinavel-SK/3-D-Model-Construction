import os
import io
from typing import Dict, Any, Optional, Tuple, List
import numpy as np
from PIL import Image
from app.services.dicom_service import DicomService
from app.schemas.reconstruction import VolumeMetadataResponse

class VolumeService:
    def __init__(self, dicom_service: DicomService, processed_dir: str = "data/processed"):
        self.dicom_service = dicom_service
        self.processed_dir = processed_dir
        os.makedirs(self.processed_dir, exist_ok=True)
        self._volume_cache: Dict[str, Dict[str, Any]] = {}

    def get_study_cache_path(self, study_id: str) -> str:
        study_folder = os.path.join(self.processed_dir, study_id)
        os.makedirs(study_folder, exist_ok=True)
        return os.path.join(study_folder, "volume.npz")

    def build_or_get_volume(self, study_id: str, series_uid: Optional[str] = None) -> Dict[str, Any]:
        """
        Builds a calibrated 3D voxel volume (HU) from sorted DICOM slices,
        preserving physical voxel spacing and coordinate geometry.
        """
        if study_id in self._volume_cache:
            return self._volume_cache[study_id]

        cache_path = self.get_study_cache_path(study_id)
        if os.path.exists(cache_path):
            try:
                loaded = np.load(cache_path, allow_pickle=True)
                vol_data = {
                    "volume": loaded["volume"],
                    "spacing": loaded["spacing"].tolist(),
                    "origin": loaded["origin"].tolist(),
                    "direction": loaded["direction"].tolist(),
                    "min_hu": float(loaded["min_hu"]),
                    "max_hu": float(loaded["max_hu"]),
                    "mean_hu": float(loaded["mean_hu"]),
                }
                self._volume_cache[study_id] = vol_data
                return vol_data
            except Exception:
                pass # Rebuild if corrupted

        # Reconstruct from DICOM slices
        slices = self.dicom_service.get_series_slices(study_id, series_uid)
        if not slices:
            raise ValueError(f"No slices available for study {study_id}.")

        ref = slices[0]
        num_slices = len(slices)
        rows = int(ref.Rows)
        cols = int(ref.Columns)

        # Allocate 3D array: [Z, Y, X]
        volume = np.zeros((num_slices, rows, cols), dtype=np.float32)

        for z, s in enumerate(slices):
            slope = float(getattr(s, 'RescaleSlope', 1.0))
            intercept = float(getattr(s, 'RescaleIntercept', 0.0))
            raw = s.pixel_array.astype(np.float32)
            volume[z, :, :] = raw * slope + intercept

        # Spacing: [dz, dy, dx]
        dx = float(ref.PixelSpacing[1]) if hasattr(ref, 'PixelSpacing') else 1.0
        dy = float(ref.PixelSpacing[0]) if hasattr(ref, 'PixelSpacing') else 1.0
        
        # Calculate true physical dz from slice positions if available
        if num_slices > 1 and hasattr(slices[0], 'ImagePositionPatient') and hasattr(slices[1], 'ImagePositionPatient'):
            p0 = np.array(slices[0].ImagePositionPatient, dtype=float)
            p1 = np.array(slices[1].ImagePositionPatient, dtype=float)
            dz = float(np.linalg.norm(p1 - p0))
        elif hasattr(ref, 'SliceThickness'):
            dz = float(ref.SliceThickness)
        else:
            dz = 1.0

        spacing = [dz, dy, dx]

        # Origin: [x, y, z]
        origin = [0.0, 0.0, 0.0]
        if hasattr(ref, 'ImagePositionPatient'):
            origin = [float(x) for x in ref.ImagePositionPatient]

        # Direction: 3x3 direction cosines flattened
        direction = [1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0]
        if hasattr(ref, 'ImageOrientationPatient') and len(ref.ImageOrientationPatient) == 6:
            r = np.array(ref.ImageOrientationPatient[:3], dtype=float)
            c = np.array(ref.ImageOrientationPatient[3:], dtype=float)
            s = np.cross(r, c)
            direction = [r[0], r[1], r[2], c[0], c[1], c[2], s[0], s[1], s[2]]

        vol_data = {
            "volume": volume,
            "spacing": spacing,
            "origin": origin,
            "direction": direction,
            "min_hu": float(np.min(volume)),
            "max_hu": float(np.max(volume)),
            "mean_hu": float(np.mean(volume)),
        }

        # Cache to disk for persistence and memory
        np.savez_compressed(
            cache_path,
            volume=volume,
            spacing=np.array(spacing, dtype=float),
            origin=np.array(origin, dtype=float),
            direction=np.array(direction, dtype=float),
            min_hu=vol_data["min_hu"],
            max_hu=vol_data["max_hu"],
            mean_hu=vol_data["mean_hu"]
        )

        self._volume_cache[study_id] = vol_data
        return vol_data

    def get_volume_metadata(self, study_id: str, series_uid: Optional[str] = None) -> VolumeMetadataResponse:
        vol = self.build_or_get_volume(study_id, series_uid)
        volume_array = vol["volume"]
        spacing = vol["spacing"]
        shape = list(volume_array.shape) # [Z, Y, X]
        physical_size_mm = [shape[i] * spacing[i] for i in range(3)]

        return VolumeMetadataResponse(
            study_id=study_id,
            dimensions=shape,
            spacing=spacing,
            origin=vol["origin"],
            direction=vol["direction"],
            min_hu=vol["min_hu"],
            max_hu=vol["max_hu"],
            mean_hu=vol["mean_hu"],
            physical_size_mm=physical_size_mm,
            num_slices=shape[0]
        )

    def extract_orthogonal_slice(
        self,
        study_id: str,
        plane: str, # 'axial', 'coronal', 'sagittal'
        slice_idx: int,
        window_center: float = 300.0,
        window_width: float = 1500.0
    ) -> Tuple[bytes, Dict[str, Any]]:
        """
        Extract an orthogonal slice (Axial, Coronal, Sagittal) with proper physical aspect ratio.
        """
        vol = self.build_or_get_volume(study_id)
        volume: np.ndarray = vol["volume"] # [Z, Y, X]
        spacing = vol["spacing"]          # [dz, dy, dx]
        Z, Y, X = volume.shape

        plane = plane.lower()
        if plane == 'axial':
            idx = np.clip(slice_idx, 0, Z - 1)
            slice_2d = volume[idx, :, :]
            aspect_ratio = spacing[1] / spacing[2] # dy / dx
            max_idx = Z - 1
        elif plane == 'coronal':
            idx = np.clip(slice_idx, 0, Y - 1)
            # Y slice: shape is [Z, X]
            # Invert Z so superior is at the top of the image
            slice_2d = volume[::-1, idx, :]
            aspect_ratio = spacing[0] / spacing[2] # dz / dx
            max_idx = Y - 1
        elif plane == 'sagittal':
            idx = np.clip(slice_idx, 0, X - 1)
            # X slice: shape is [Z, Y]
            # Invert Z so superior is at top
            slice_2d = volume[::-1, :, idx]
            aspect_ratio = spacing[0] / spacing[1] # dz / dy
            max_idx = X - 1
        else:
            raise ValueError(f"Unknown plane '{plane}'. Must be 'axial', 'coronal', or 'sagittal'.")

        # Windowing
        lower = window_center - 0.5 * window_width
        upper = window_center + 0.5 * window_width
        windowed = np.clip(slice_2d, lower, upper)
        norm = (windowed - lower) / max(upper - lower, 1e-4) * 255.0
        img_array = norm.astype(np.uint8)

        # Handle physical aspect ratio if voxel spacing is anisotropic
        orig_h, orig_w = img_array.shape
        target_h = int(round(orig_h * aspect_ratio)) if aspect_ratio > 1.05 or aspect_ratio < 0.95 else orig_h
        target_w = orig_w

        pil_img = Image.fromarray(img_array)
        if target_h != orig_h or target_w != orig_w:
            pil_img = pil_img.resize((target_w, target_h), resample=Image.Resampling.BILINEAR)

        buf = io.BytesIO()
        pil_img.save(buf, format="PNG")
        png_bytes = buf.getvalue()

        meta = {
            "plane": plane,
            "slice_index": int(idx),
            "max_slice_index": int(max_idx),
            "window_center": window_center,
            "window_width": window_width,
            "dimensions": [pil_img.height, pil_img.width]
        }
        return png_bytes, meta
