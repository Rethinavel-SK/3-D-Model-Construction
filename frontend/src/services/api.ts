import axios from 'axios';
import {
  ScanUploadResponse,
  SeriesSummary,
  VolumeMetadata,
  SegmentationResponse,
  MeshResponse,
  QualityReport
} from '../types/dicom';
import {
  UncertaintyResponse,
  UncertaintyMeshResponse,
  QualityPredictionResponse,
  LandmarkAnalysisResponse,
  AiIntelligenceStatusResponse,
} from '../types/aiIntelligence';

// Determine API base URL dynamically
const getApiBase = () => {
  if (typeof window !== 'undefined') {
    if (window.location.port === '8000') {
      return '/api';
    }
  }
  return 'http://localhost:8000/api';
};

const apiClient = axios.create({
  baseURL: getApiBase(),
  timeout: 120000,
});

export const api = {
  // DICOM endpoints
  uploadDicomFiles: async (files: File[]): Promise<ScanUploadResponse> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    const resp = await apiClient.post<ScanUploadResponse>('/dicom/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return resp.data;
  },

  createSyntheticDemoScan: async (): Promise<ScanUploadResponse> => {
    const resp = await apiClient.post<ScanUploadResponse>('/dicom/synthetic-demo');
    return resp.data;
  },

  getStudyMetadata: async (studyId: string): Promise<SeriesSummary[]> => {
    const resp = await apiClient.get<SeriesSummary[]>(`/dicom/${studyId}/metadata`);
    return resp.data;
  },

  getSliceImageUrl: (
    studyId: string,
    sliceIndex: number,
    windowCenter?: number,
    windowWidth?: number
  ): string => {
    const base = getApiBase();
    let url = `${base}/dicom/${studyId}/slice/${sliceIndex}`;
    const params = new URLSearchParams();
    if (windowCenter !== undefined) params.append('window_center', windowCenter.toString());
    if (windowWidth !== undefined) params.append('window_width', windowWidth.toString());
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  },

  deleteStudy: async (studyId: string): Promise<{ status: string }> => {
    const resp = await apiClient.delete(`/dicom/${studyId}`);
    return resp.data;
  },

  // 3D Reconstruction endpoints
  createVolume: async (studyId: string): Promise<VolumeMetadata> => {
    const resp = await apiClient.post<VolumeMetadata>(`/reconstruction/${studyId}/volume`);
    return resp.data;
  },

  getVolumeMetadata: async (studyId: string): Promise<VolumeMetadata> => {
    const resp = await apiClient.get<VolumeMetadata>(`/reconstruction/${studyId}/volume/metadata`);
    return resp.data;
  },

  getOrthogonalSliceUrl: (
    studyId: string,
    plane: 'axial' | 'coronal' | 'sagittal',
    sliceIndex: number,
    windowCenter: number = 300,
    windowWidth: number = 1500
  ): string => {
    const base = getApiBase();
    return `${base}/reconstruction/${studyId}/orthogonal-slice?plane=${plane}&slice_index=${sliceIndex}&window_center=${windowCenter}&window_width=${windowWidth}`;
  },

  runSegmentation: async (
    studyId: string,
    params: {
      method: 'threshold' | 'ai';
      threshold_lower: number;
      threshold_upper: number;
      separate_bones: boolean;
      remove_small_objects_size: number;
      fill_holes: boolean;
    }
  ): Promise<SegmentationResponse> => {
    const resp = await apiClient.post<SegmentationResponse>(`/reconstruction/${studyId}/segment`, params);
    return resp.data;
  },

  applyBrushEdit: async (
    studyId: string,
    data: {
      plane: string;
      slice_index: number;
      points: [number, number][];
      action: 'add' | 'remove';
      label: number;
    }
  ) => {
    const resp = await apiClient.post(`/reconstruction/${studyId}/segment/edit`, data);
    return resp.data;
  },

  undoBrushEdit: async (studyId: string) => {
    const resp = await apiClient.post(`/reconstruction/${studyId}/segment/undo`);
    return resp.data;
  },

  generate3dMesh: async (
    studyId: string,
    params: { smooth_iterations: number; step_size: number }
  ): Promise<MeshResponse> => {
    const resp = await apiClient.post<MeshResponse>(`/reconstruction/${studyId}/mesh`, params);
    return resp.data;
  },

  getQualityReport: async (studyId: string): Promise<QualityReport> => {
    const resp = await apiClient.get<QualityReport>(`/reconstruction/${studyId}/quality`);
    return resp.data;
  },

  getAiModelsInfo: async () => {
    const resp = await apiClient.get('/reconstruction/ai/models');
    return resp.data;
  },

  checkBackendHealth: async () => {
    const resp = await apiClient.get('/health');
    return resp.data;
  },

  // AI Intelligence Module endpoints
  getAiIntelligenceStatus: async (studyId: string): Promise<AiIntelligenceStatusResponse> => {
    const resp = await apiClient.get<AiIntelligenceStatusResponse>(`/ai-intelligence/${studyId}/status`);
    return resp.data;
  },

  computeUncertainty: async (studyId: string): Promise<UncertaintyResponse> => {
    const resp = await apiClient.post<UncertaintyResponse>(`/ai-intelligence/${studyId}/uncertainty`);
    return resp.data;
  },

  getUncertaintySliceUrl: (
    studyId: string,
    plane: 'axial' | 'coronal' | 'sagittal',
    sliceIndex: number,
    highOnly: boolean = false
  ): string => {
    const base = getApiBase();
    return `${base}/ai-intelligence/${studyId}/uncertainty/slice?plane=${plane}&slice_index=${sliceIndex}&high_only=${highOnly}`;
  },

  getUncertaintyMesh: async (
    studyId: string,
    highOnly: boolean = false
  ): Promise<UncertaintyMeshResponse> => {
    const resp = await apiClient.get<UncertaintyMeshResponse>(
      `/ai-intelligence/${studyId}/uncertainty/mesh?high_only=${highOnly}`
    );
    return resp.data;
  },

  predictReconstructionQuality: async (studyId: string): Promise<QualityPredictionResponse> => {
    const resp = await apiClient.post<QualityPredictionResponse>(`/ai-intelligence/${studyId}/quality-prediction`);
    return resp.data;
  },

  detectLandmarks: async (studyId: string): Promise<LandmarkAnalysisResponse> => {
    const resp = await apiClient.post<LandmarkAnalysisResponse>(`/ai-intelligence/${studyId}/landmarks`);
    return resp.data;
  },

  getUnifiedAiReport: async (studyId: string): Promise<any> => {
    const resp = await apiClient.get(`/ai-intelligence/${studyId}/report`);
    return resp.data;
  }
};
