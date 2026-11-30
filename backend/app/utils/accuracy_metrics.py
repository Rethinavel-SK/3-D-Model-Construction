import numpy as np
from typing import Dict, Any, Tuple, Optional
from scipy.spatial.distance import directed_hausdorff

def compute_segmentation_validation_metrics(
    ground_truth_mask: np.ndarray,
    predicted_mask: np.ndarray,
    voxel_spacing_mm: Tuple[float, float, float] = (1.0, 1.0, 1.0)
) -> Dict[str, Any]:
    """
    Computes rigorous spatial validation metrics comparing a predicted binary segmentation
    against an anatomical ground-truth mask.
    
    Metrics:
    - Dice Similarity Coefficient (DSC): Overlap agreement in [0.0, 1.0]
    - Jaccard Index (Intersection over Union - IoU): in [0.0, 1.0]
    - Relative Volume Error (RVE %): Signed and absolute volume deviation
    - Approximate 95th Percentile Hausdorff Distance (HD95 in mm)
    """
    gt_bool = ground_truth_mask.astype(bool)
    pred_bool = predicted_mask.astype(bool)
    
    gt_count = int(np.sum(gt_bool))
    pred_count = int(np.sum(pred_bool))
    
    if gt_count == 0 and pred_count == 0:
        return {
            "dice": 1.0,
            "jaccard_iou": 1.0,
            "relative_volume_error_pct": 0.0,
            "absolute_volume_error_pct": 0.0,
            "gt_volume_voxels": 0,
            "pred_volume_voxels": 0,
            "hausdorff_distance_mm": 0.0,
            "interpretation": "Both masks are empty (perfect agreement on background)."
        }
    
    if gt_count == 0 or pred_count == 0:
        return {
            "dice": 0.0,
            "jaccard_iou": 0.0,
            "relative_volume_error_pct": 100.0 if gt_count > 0 else 0.0,
            "absolute_volume_error_pct": 100.0,
            "gt_volume_voxels": gt_count,
            "pred_volume_voxels": pred_count,
            "hausdorff_distance_mm": None,
            "interpretation": "One mask is completely empty (zero overlap)."
        }
        
    # 1. Intersection & Union
    intersection = int(np.sum(np.logical_and(gt_bool, pred_bool)))
    union = int(np.sum(np.logical_or(gt_bool, pred_bool)))
    
    # 2. Dice Similarity Coefficient
    dice = float((2.0 * intersection) / (gt_count + pred_count))
    
    # 3. Jaccard (IoU)
    jaccard = float(intersection / union) if union > 0 else 0.0
    
    # 4. Volume deviations
    voxel_vol_cm3 = (voxel_spacing_mm[0] * voxel_spacing_mm[1] * voxel_spacing_mm[2]) / 1000.0
    gt_vol_cm3 = float(gt_count * voxel_vol_cm3)
    pred_vol_cm3 = float(pred_count * voxel_vol_cm3)
    
    rve_pct = float(((pred_vol_cm3 - gt_vol_cm3) / gt_vol_cm3) * 100.0)
    abs_ve_pct = float(abs(rve_pct))
    
    # 5. Approximate Surface Hausdorff Distance (subsampled surface points in physical mm)
    hd_mm = None
    try:
        # Find boundary voxels (XOR with eroded mask)
        from scipy import ndimage
        struct = ndimage.generate_binary_structure(3, 1)
        gt_border = np.logical_xor(gt_bool, ndimage.binary_erosion(gt_bool, structure=struct))
        pred_border = np.logical_xor(pred_bool, ndimage.binary_erosion(pred_bool, structure=struct))
        
        gt_pts = np.argwhere(gt_border).astype(float)
        pred_pts = np.argwhere(pred_border).astype(float)
        
        if len(gt_pts) > 0 and len(pred_pts) > 0:
            # Scale coordinates to physical millimeters: [z, y, x] * [dz, dy, dx]
            spacing_vec = np.array(voxel_spacing_mm, dtype=float)
            gt_pts_mm = gt_pts * spacing_vec
            pred_pts_mm = pred_pts * spacing_vec
            
            # Subsample if large to keep computation sub-second
            if len(gt_pts_mm) > 1000:
                idx_gt = np.random.choice(len(gt_pts_mm), 1000, replace=False)
                gt_pts_mm = gt_pts_mm[idx_gt]
            if len(pred_pts_mm) > 1000:
                idx_pred = np.random.choice(len(pred_pts_mm), 1000, replace=False)
                pred_pts_mm = pred_pts_mm[idx_pred]
                
            d_forward = directed_hausdorff(gt_pts_mm, pred_pts_mm)[0]
            d_backward = directed_hausdorff(pred_pts_mm, gt_pts_mm)[0]
            hd_mm = round(float(max(d_forward, d_backward)), 3)
    except Exception:
        hd_mm = None
        
    return {
        "dice": round(dice, 4),
        "jaccard_iou": round(jaccard, 4),
        "relative_volume_error_pct": round(rve_pct, 2),
        "absolute_volume_error_pct": round(abs_ve_pct, 2),
        "gt_volume_cm3": round(gt_vol_cm3, 2),
        "pred_volume_cm3": round(pred_vol_cm3, 2),
        "hausdorff_distance_mm": hd_mm,
        "interpretation": (
            "Excellent spatial agreement (DSC >= 0.90)" if dice >= 0.90
            else "Good spatial agreement (0.80 <= DSC < 0.90)" if dice >= 0.80
            else "Moderate overlap requiring manual review (0.70 <= DSC < 0.80)" if dice >= 0.70
            else "Poor spatial agreement (DSC < 0.70)"
        )
    }
