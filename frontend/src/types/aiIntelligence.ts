export interface UncertaintyRegionStats {
  low_uncertainty_voxels: number;
  moderate_uncertainty_voxels: number;
  high_uncertainty_voxels: number;
  low_pct: number;
  moderate_pct: number;
  high_pct: number;
  mean_entropy?: number | null;
  max_entropy?: number | null;
  p95_entropy?: number | null;
}

export interface UncertaintyResponse {
  study_id: string;
  available: boolean;
  status: 'available' | 'unavailable';
  method: string;
  is_ai: boolean;
  model_name?: string | null;
  thresholds: { moderate: number; high: number };
  stats: UncertaintyRegionStats;
  high_uncertainty_slices_axial: number[];
  explanation: string;
  disclaimer: string;
}

export interface UncertaintyMeshStructure {
  vertex_entropy: number[];
  vertex_colors: number[];
  high_uncertainty_vertices: number;
}

export interface UncertaintyMeshResponse {
  study_id: string;
  available: boolean;
  status: string;
  structures: Record<string, UncertaintyMeshStructure>;
  explanation: string;
}

export interface QualityFeatureContribution {
  feature_name: string;
  display_name: string;
  category: string;
  observed_value: any;
  importance_weight: number;
  risk_direction: 'increases_risk' | 'reduces_risk' | 'neutral';
  explanation: string;
}

export interface QualityPredictionResponse {
  study_id: string;
  risk_category: 'Low technical risk' | 'Moderate technical risk' | 'High technical risk';
  prediction_source: string;
  is_ai: boolean;
  model_name?: string | null;
  model_trained: boolean;
  calibrated_confidence?: number | null;
  risk_score_normalized: number;
  extracted_features: Record<string, Record<string, any>>;
  contributing_factors: QualityFeatureContribution[];
  recommended_inspection_areas: string[];
  status_message: string;
  explainability_note: string;
  research_disclaimer: string;
}

export interface AnatomicalLandmark {
  id: string;
  name: string;
  structure: string;
  physical_coords_mm: [number, number, number];
  viewer_coords: [number, number, number];
  voxel_coords: [number, number, number];
  confidence?: number | null;
  method: string;
  is_ai: boolean;
  description: string;
}

export interface AnatomicalMeasurement {
  id: string;
  name: string;
  value: number;
  unit: string;
  landmark_ids: string[];
  line_segments_viewer: number[][][];
  approximate_non_clinical: boolean;
  explanation: string;
}

export interface LandmarkAnalysisResponse {
  study_id: string;
  status: string;
  method: string;
  is_ai: boolean;
  model_name?: string | null;
  coordinate_system: Record<string, any>;
  landmarks: AnatomicalLandmark[];
  measurements: AnatomicalMeasurement[];
  notes: string[];
  disclaimer: string;
}

export interface AiIntelligenceStatusResponse {
  study_id: string;
  segmentation_ai_active: boolean;
  segmentation_checkpoint?: string | null;
  quality_model_trained: boolean;
  quality_checkpoint?: string | null;
  landmark_ai_active: boolean;
  landmark_checkpoint?: string | null;
  uncertainty_cached: boolean;
  quality_prediction_cached: boolean;
  landmarks_cached: boolean;
}
