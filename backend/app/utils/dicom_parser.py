import os
import zipfile
import shutil
from typing import List, Dict, Any, Tuple, Optional
import numpy as np
import pydicom
from pydicom.dataset import FileDataset, Dataset
from pydicom.uid import generate_uid

def safe_extract_zip(zip_path: str, extract_to: str) -> List[str]:
    """
    Safely extract a ZIP archive with strict path traversal protection.
    Returns list of extracted file paths.
    """
    os.makedirs(extract_to, exist_ok=True)
    extracted_files = []
    
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        for member in zip_ref.infolist():
            # Prevent zip slip vulnerability
            filename = member.filename
            if filename.startswith('/') or filename.startswith('\\') or '..' in filename:
                continue
            
            target_path = os.path.abspath(os.path.join(extract_to, filename))
            target_dir = os.path.abspath(extract_to)
            
            if not target_path.startswith(target_dir):
                continue
            
            if member.is_dir():
                os.makedirs(target_path, exist_ok=True)
            else:
                os.makedirs(os.path.dirname(target_path), exist_ok=True)
                with zip_ref.open(member) as source, open(target_path, "wb") as target:
                    shutil.copyfileobj(source, target)
                extracted_files.append(target_path)
                
    return extracted_files

def is_valid_dicom_file(file_path: str) -> bool:
    """Check whether a file is a readable DICOM file."""
    try:
        with open(file_path, 'rb') as f:
            header = f.read(132)
            if len(header) >= 132 and header[128:132] == b"DICM":
                return True
        # Try reading header with pydicom stop_before_pixels=True
        pydicom.dcmread(file_path, stop_before_pixels=True, force=False)
        return True
    except Exception:
        return False

def sort_dicom_slices(slices: List[FileDataset]) -> Tuple[List[FileDataset], Dict[str, Any]]:
    """
    Sort DICOM slices using 3D physical coordinates (ImagePositionPatient and direction cosines).
    Never rely solely on filenames or instance numbers.
    """
    if not slices:
        return [], {"error": "Empty slice list"}

    ref = slices[0]
    
    # Try using ImageOrientationPatient and ImagePositionPatient
    has_orientation = hasattr(ref, 'ImageOrientationPatient') and len(ref.ImageOrientationPatient) == 6
    has_position = all(hasattr(s, 'ImagePositionPatient') and len(s.ImagePositionPatient) == 3 for s in slices)
    
    warnings = []
    
    if has_orientation and has_position:
        iop = np.array(ref.ImageOrientationPatient, dtype=float)
        row_dir = iop[:3]
        col_dir = iop[3:]
        slice_normal = np.cross(row_dir, col_dir)
        norm = np.linalg.norm(slice_normal)
        if norm > 1e-6:
            slice_normal = slice_normal / norm
        else:
            slice_normal = np.array([0, 0, 1.0])
            warnings.append("Degenerate slice normal derived from orientation patient; default Z axis used.")
        
        # Project ImagePositionPatient onto slice normal
        def get_pos(s):
            pos = np.array(s.ImagePositionPatient, dtype=float)
            return np.dot(pos, slice_normal)
        
        sorted_slices = sorted(slices, key=get_pos)
    elif all(hasattr(s, 'SliceLocation') for s in slices):
        sorted_slices = sorted(slices, key=lambda s: float(s.SliceLocation))
        warnings.append("Sorted by SliceLocation (ImagePositionPatient missing in one or more slices).")
    elif all(hasattr(s, 'InstanceNumber') for s in slices):
        sorted_slices = sorted(slices, key=lambda s: int(s.InstanceNumber))
        warnings.append("Sorted by InstanceNumber (spatial metadata missing).")
    else:
        sorted_slices = slices
        warnings.append("Warning: Could not determine spatial order; preserving read order.")

    # Check slice spacing consistency
    distances = []
    if all(hasattr(s, 'ImagePositionPatient') for s in sorted_slices):
        for i in range(len(sorted_slices) - 1):
            p1 = np.array(sorted_slices[i].ImagePositionPatient, dtype=float)
            p2 = np.array(sorted_slices[i+1].ImagePositionPatient, dtype=float)
            dist = float(np.linalg.norm(p2 - p1))
            distances.append(dist)
    elif all(hasattr(s, 'SliceLocation') for s in sorted_slices):
        for i in range(len(sorted_slices) - 1):
            dist = abs(float(sorted_slices[i+1].SliceLocation) - float(sorted_slices[i].SliceLocation))
            distances.append(dist)

    spacing_regular = True
    estimated_z_spacing = 1.0
    if hasattr(ref, 'SliceThickness'):
        try:
            estimated_z_spacing = float(ref.SliceThickness)
        except Exception:
            pass

    if len(distances) > 0:
        mean_dist = float(np.mean(distances))
        std_dist = float(np.std(distances))
        if mean_dist > 1e-4:
            estimated_z_spacing = mean_dist
        if std_dist > 0.05 * (mean_dist + 1e-5):
            spacing_regular = False
            warnings.append(f"Irregular slice spacing detected: mean={mean_dist:.2f}mm, std={std_dist:.3f}mm.")
            
    info = {
        "spacing_regular": spacing_regular,
        "estimated_z_spacing": estimated_z_spacing,
        "warnings": warnings,
        "slice_count": len(sorted_slices)
    }
    return sorted_slices, info

def create_synthetic_knee_ct_dicom(output_dir: str, num_slices: int = 40, size: int = 128) -> str:
    """
    Creates a realistic synthetic knee CT DICOM series for testing and immediate demo.
    Simulates distal femur, patella, proximal tibia/fibula, joint space, cortical bone HU (800-1400),
    trabecular bone HU (300-600), and soft tissue (-50 to 50 HU).
    """
    os.makedirs(output_dir, exist_ok=True)
    study_uid = generate_uid()
    series_uid = generate_uid()
    
    # 3D spatial grid
    # Z goes from 0 (superior/femur) to num_slices-1 (inferior/tibia)
    # Knee joint center is around slice num_slices // 2
    joint_center_z = num_slices // 2
    pixel_spacing = [0.8, 0.8] # 0.8 mm per pixel
    slice_thickness = 1.5      # 1.5 mm per slice
    
    y_coords, x_coords = np.meshgrid(np.arange(size), np.arange(size), indexing='ij')
    center_y, center_x = size // 2, size // 2
    
    for z in range(num_slices):
        # Base soft tissue background (-50 to +40 HU)
        slice_hu = np.random.normal(loc=10.0, scale=15.0, size=(size, size))
        
        # Soft tissue leg boundary (ellipse)
        leg_mask = ((x_coords - center_x)**2 / (size * 0.42)**2 + 
                    (y_coords - center_y)**2 / (size * 0.40)**2) <= 1.0
        # Air outside leg (-1000 HU)
        slice_hu[~leg_mask] = -1000.0 + np.random.normal(loc=0, scale=10.0, size=(~leg_mask).sum())
        
        # Distal Femur (superior half: z < joint_center_z - 2)
        if z < joint_center_z - 1:
            progress = z / (joint_center_z - 1) # 0 at top, 1 near joint
            # Femoral condyles widen as we approach joint
            r_x = size * (0.16 + 0.10 * progress)
            r_y = size * (0.16 + 0.08 * progress)
            
            # Condyle bifurcation near joint (two condyles)
            if z >= joint_center_z - 8:
                # Lateral & medial condyles
                c1_x = center_x - size * 0.08
                c2_x = center_x + size * 0.08
                condyle1 = ((x_coords - c1_x)**2 / (r_x * 0.6)**2 + (y_coords - center_y)**2 / (r_y * 0.85)**2) <= 1.0
                condyle2 = ((x_coords - c2_x)**2 / (r_x * 0.6)**2 + (y_coords - center_y)**2 / (r_y * 0.85)**2) <= 1.0
                femur_bone = condyle1 | condyle2
            else:
                femur_bone = ((x_coords - center_x)**2 / r_x**2 + (y_coords - center_y)**2 / r_y**2) <= 1.0
            
            # Trabecular interior
            slice_hu[femur_bone] = np.random.normal(loc=450.0, scale=40.0, size=femur_bone.sum())
            
            # Cortical bone rim (high density 1100 HU)
            # Find boundary
            from scipy.ndimage import binary_erosion
            eroded = binary_erosion(femur_bone, iterations=2)
            cortex = femur_bone & ~eroded
            slice_hu[cortex] = np.random.normal(loc=1150.0, scale=60.0, size=cortex.sum())

        # Patella (anterior bone around joint: z from joint_center_z - 6 to joint_center_z + 2)
        if joint_center_z - 6 <= z <= joint_center_z + 2:
            pat_y = center_y - size * 0.28
            pat_x = center_x
            pat_mask = ((x_coords - pat_x)**2 / (size * 0.09)**2 + (y_coords - pat_y)**2 / (size * 0.06)**2) <= 1.0
            slice_hu[pat_mask] = np.random.normal(loc=750.0, scale=50.0, size=pat_mask.sum())
            
        # Proximal Tibia (inferior half: z > joint_center_z + 2)
        if z > joint_center_z + 1:
            progress = (z - (joint_center_z + 2)) / (num_slices - joint_center_z - 2) # 0 near joint, 1 at bottom
            # Tibial plateau narrows down to shaft
            r_x = size * (0.24 - 0.09 * progress)
            r_y = size * (0.20 - 0.07 * progress)
            tib_x = center_x - size * 0.02
            
            tibia_bone = ((x_coords - tib_x)**2 / r_x**2 + (y_coords - center_y)**2 / r_y**2) <= 1.0
            
            # Fibula (smaller lateral bone)
            fib_x = center_x + size * 0.26
            fib_y = center_y + size * 0.05
            fibula_bone = ((x_coords - fib_x)**2 / (size * 0.05)**2 + (y_coords - fib_y)**2 / (size * 0.05)**2) <= 1.0
            
            total_bone = tibia_bone | fibula_bone
            slice_hu[total_bone] = np.random.normal(loc=420.0, scale=40.0, size=total_bone.sum())
            
            from scipy.ndimage import binary_erosion
            eroded = binary_erosion(total_bone, iterations=2)
            cortex = total_bone & ~eroded
            slice_hu[cortex] = np.random.normal(loc=1200.0, scale=70.0, size=cortex.sum())
            
        # Convert HU to 16-bit integer with rescale slope=1, intercept=-1024
        # Stored = HU - Intercept = HU - (-1024) = HU + 1024
        raw_pixels = np.clip(slice_hu + 1024.0, 0, 65535).astype(np.uint16)
        
        # Create standard DICOM dataset
        file_meta = Dataset()
        file_meta.MediaStorageSOPClassUID = '1.2.840.10008.5.1.4.1.1.2' # CT Image Storage
        file_meta.MediaStorageSOPInstanceUID = generate_uid()
        file_meta.TransferSyntaxUID = '1.2.840.10008.1.2' # Implicit VR Little Endian
        
        ds = FileDataset(f"slice_{z:03d}.dcm", {}, file_meta=file_meta, preamble=b"\0" * 128)
        ds.Modality = 'CT'
        ds.StudyInstanceUID = study_uid
        ds.SeriesInstanceUID = series_uid
        ds.SOPInstanceUID = file_meta.MediaStorageSOPInstanceUID
        ds.SOPClassUID = file_meta.MediaStorageSOPClassUID
        
        ds.PatientID = 'SYNTH-KNEE-001'
        ds.PatientName = 'TECHGIUM^ANON^01'
        ds.StudyDescription = 'KNEE CT 3D RECONSTRUCTION EVALUATION'
        ds.SeriesDescription = 'Axial 1.5mm Bone'
        ds.SeriesNumber = 2
        ds.InstanceNumber = z + 1
        
        ds.Rows = size
        ds.Columns = size
        ds.PixelSpacing = pixel_spacing
        ds.SliceThickness = slice_thickness
        ds.SliceLocation = float(z * slice_thickness)
        
        # ImagePositionPatient: [x0, y0, z0]
        ds.ImagePositionPatient = [
            -float(size * pixel_spacing[0] / 2),
            -float(size * pixel_spacing[1] / 2),
            float(z * slice_thickness)
        ]
        # ImageOrientationPatient: axial slice orientation
        ds.ImageOrientationPatient = [1.0, 0.0, 0.0, 0.0, 1.0, 0.0]
        
        ds.RescaleIntercept = -1024.0
        ds.RescaleSlope = 1.0
        ds.WindowCenter = 300.0
        ds.WindowWidth = 1500.0
        
        ds.BitsAllocated = 16
        ds.BitsStored = 16
        ds.HighBit = 15
        ds.PixelRepresentation = 0 # unsigned 16-bit
        ds.SamplesPerPixel = 1
        ds.PhotometricInterpretation = "MONOCHROME2"
        
        ds.PixelData = raw_pixels.tobytes()
        
        file_name = f"slice_{z:03d}.dcm"
        ds.save_as(os.path.join(output_dir, file_name))
        
    return output_dir
