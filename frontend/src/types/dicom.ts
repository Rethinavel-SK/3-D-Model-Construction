export interface SeriesSummary {
  series_instance_uid: string;
  series_description: string;
  series_number: number;
  modality: string;
  num_slices: number;
  rows: number;
  columns: number;
  pixel_spacing: [number, number];
  slice_thickness: number;
  patient_id: string;
  patient_name: string;
  study_date?: string;
  window_center: number;
  window_width: number;
  rescale_intercept: number;
  rescale_slope: number;
  spacing_regular: boolean;
  estimated_z_spacing: number;
}

export interface ScanUploadResponse {
  study_id: string;
  status: string;
  series_list: SeriesSummary[];
  selected_series_uid: string;
  total_files: number;
  warnings: string[];
}

export interface VolumeMetadata {
  study_id: string;
  dimensions: [number, number, number]; // [Z, Y, X]
  spacing: [number, number, number];    // [dz, dy, dx] mm
  origin: [number, number, number];
  direction: number[];
  min_hu: number;
  max_hu: number;
  mean_hu: number;
  physical_size_mm: [number, number, number];
  num_slices: number;
}

export interface StructureInfo {
  label_id: number;
  name: string;
  color: string;
  voxel_count: number;
  volume_cm3: number;
}

export interface SegmentationResponse {
  study_id: string;
  method: string;
  model_name?: string;
  model_version?: string;
  is_ai: boolean;
  status: string;
  processing_time_sec: number;
  structures: StructureInfo[];
  confidence_score?: number;
  uncertainty_available: boolean;
  notes: string[];
}

export interface MeshInfo {
  structure_name: string;
  vertex_count: number;
  face_count: number;
  surface_area_cm2: number;
  volume_cm3: number;
  bounding_box_min: [number, number, number];
  bounding_box_max: [number, number, number];
  obj_url: string;
  stl_url: string;
}

export interface ThreeJsMeshPayload {
  name: string;
  color: string;
  positions: number[];
  normals: number[];
  indices: number[];
  vertex_count: number;
  face_count: number;
}

export interface MeshResponse {
  study_id: string;
  status: string;
  processing_time_sec: number;
  meshes: Record<string, MeshInfo>;
  threejs_data: Record<string, ThreeJsMeshPayload>;
}

export interface QualityCheckItem {
  check_name: string;
  passed: boolean;
  severity: 'info' | 'warning' | 'error';
  details: string;
}

export interface QualityReport {
  study_id: string;
  overall_status: 'passed' | 'review_recommended' | 'error';
  quality_label: string;
  total_checks: number;
  passed_checks: number;
  warnings: string[];
  checks: QualityCheckItem[];
  mesh_statistics: Record<string, any>;
  volume_statistics: {
    dimensions: number[];
    voxel_spacing_mm: number[];
    total_bone_volume_cm3: number;
    hu_range: [number, number];
  };
  segmentation_info: {
    has_femur: boolean;
    has_tibia: boolean;
    total_voxels: number;
  };
  duration_sec: number;
  research_disclaimer: string;
}
