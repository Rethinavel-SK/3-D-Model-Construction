import { create } from 'zustand';
import {
  SeriesSummary,
  VolumeMetadata,
  SegmentationResponse,
  MeshResponse,
  QualityReport
} from '../types/dicom';

interface ReconState {
  // Active study & navigation
  activeTab: 'dashboard' | 'upload' | 'workspace';
  studyId: string | null;
  seriesList: SeriesSummary[];
  selectedSeries: SeriesSummary | null;
  volumeMetadata: VolumeMetadata | null;

  // Slice viewer state
  orthogonalPlane: 'axial' | 'coronal' | 'sagittal';
  currentSliceIndex: number;
  maxSliceIndex: number;
  windowPreset: 'bone' | 'soft_tissue' | 'full';
  windowCenter: number;
  windowWidth: number;
  showSegmentationOverlay: boolean;

  // Manual brush edit tool
  isEditMode: boolean;
  brushAction: 'add' | 'remove';
  brushSize: number;
  brushLabel: number; // 1 = Femur, 2 = Tibia

  // Segmentation state
  segmentationMethod: 'threshold' | 'ai';
  thresholdLower: number;
  thresholdUpper: number;
  separateBones: boolean;
  fillHoles: boolean;
  removeSmallObjects: boolean;
  segmentationResult: SegmentationResponse | null;

  // 3D Mesh state
  meshResponse: MeshResponse | null;
  smoothIterations: number;
  visibleStructures: Record<string, boolean>; // e.g. { femur: true, tibia: true, patella: true }
  wireframeMode: boolean;
  showAxes: boolean;
  showScale: boolean;

  // Quality Report
  qualityReport: QualityReport | null;
  isQualityModalOpen: boolean;

  // Global loading & errors
  isLoading: boolean;
  loadingMessage: string;
  errorMessage: string | null;

  // Actions
  setActiveTab: (tab: 'dashboard' | 'upload' | 'workspace') => void;
  setStudy: (studyId: string, seriesList: SeriesSummary[]) => void;
  setVolumeMetadata: (meta: VolumeMetadata) => void;
  setOrthogonalPlane: (plane: 'axial' | 'coronal' | 'sagittal') => void;
  setCurrentSliceIndex: (idx: number) => void;
  setWindowPreset: (preset: 'bone' | 'soft_tissue' | 'full') => void;
  setWindowValues: (center: number, width: number) => void;
  toggleSegmentationOverlay: () => void;

  setEditMode: (enabled: boolean) => void;
  setBrushAction: (action: 'add' | 'remove') => void;
  setBrushSize: (size: number) => void;
  setBrushLabel: (label: number) => void;

  setSegmentationMethod: (method: 'threshold' | 'ai') => void;
  setThresholdLower: (val: number) => void;
  setThresholdUpper: (val: number) => void;
  setSeparateBones: (val: boolean) => void;
  setFillHoles: (val: boolean) => void;
  setSegmentationResult: (res: SegmentationResponse | null) => void;

  setMeshResponse: (res: MeshResponse | null) => void;
  setSmoothIterations: (val: number) => void;
  toggleStructureVisibility: (structureKey: string) => void;
  toggleWireframe: () => void;
  toggleAxes: () => void;
  toggleScale: () => void;

  setQualityReport: (report: QualityReport | null) => void;
  setQualityModalOpen: (open: boolean) => void;

  setLoading: (loading: boolean, message?: string) => void;
  setError: (err: string | null) => void;
  resetAll: () => void;
}

export const useReconStore = create<ReconState>((set, get) => ({
  activeTab: 'dashboard',
  studyId: null,
  seriesList: [],
  selectedSeries: null,
  volumeMetadata: null,

  orthogonalPlane: 'axial',
  currentSliceIndex: 0,
  maxSliceIndex: 0,
  windowPreset: 'bone',
  windowCenter: 300,
  windowWidth: 1500,
  showSegmentationOverlay: true,

  isEditMode: false,
  brushAction: 'add',
  brushSize: 3,
  brushLabel: 1,

  segmentationMethod: 'threshold',
  thresholdLower: 200,
  thresholdUpper: 3000,
  separateBones: true,
  fillHoles: true,
  removeSmallObjects: true,
  segmentationResult: null,

  meshResponse: null,
  smoothIterations: 2,
  visibleStructures: { femur: true, tibia: true, patella: true },
  wireframeMode: false,
  showAxes: true,
  showScale: true,

  qualityReport: null,
  isQualityModalOpen: false,

  isLoading: false,
  loadingMessage: '',
  errorMessage: null,

  setActiveTab: (tab) => set({ activeTab: tab }),

  setStudy: (studyId, seriesList) => {
    const primary = seriesList.length > 0 ? seriesList[0] : null;
    const slices = primary ? primary.num_slices : 0;
    set({
      studyId,
      seriesList,
      selectedSeries: primary,
      currentSliceIndex: Math.floor(slices / 2),
      maxSliceIndex: Math.max(0, slices - 1),
      errorMessage: null,
    });
  },

  setVolumeMetadata: (meta) => {
    // [Z, Y, X]
    const zSlices = meta.dimensions[0];
    set({
      volumeMetadata: meta,
      maxSliceIndex: zSlices - 1,
      currentSliceIndex: Math.floor(zSlices / 2),
    });
  },

  setOrthogonalPlane: (plane) => {
    const meta = get().volumeMetadata;
    let maxIdx = 0;
    if (meta) {
      if (plane === 'axial') maxIdx = meta.dimensions[0] - 1;
      else if (plane === 'coronal') maxIdx = meta.dimensions[1] - 1;
      else if (plane === 'sagittal') maxIdx = meta.dimensions[2] - 1;
    }
    set({
      orthogonalPlane: plane,
      maxSliceIndex: Math.max(0, maxIdx),
      currentSliceIndex: Math.floor(maxIdx / 2),
    });
  },

  setCurrentSliceIndex: (idx) => set({ currentSliceIndex: idx }),

  setWindowPreset: (preset) => {
    if (preset === 'bone') {
      set({ windowPreset: preset, windowCenter: 300, windowWidth: 1500 });
    } else if (preset === 'soft_tissue') {
      set({ windowPreset: preset, windowCenter: 40, windowWidth: 400 });
    } else {
      set({ windowPreset: preset, windowCenter: 500, windowWidth: 2500 });
    }
  },

  setWindowValues: (center, width) => set({ windowCenter: center, windowWidth: width }),

  toggleSegmentationOverlay: () => set((s) => ({ showSegmentationOverlay: !s.showSegmentationOverlay })),

  setEditMode: (enabled) => set({ isEditMode: enabled }),
  setBrushAction: (action) => set({ brushAction: action }),
  setBrushSize: (size) => set({ brushSize: size }),
  setBrushLabel: (label) => set({ brushLabel: label }),

  setSegmentationMethod: (method) => set({ segmentationMethod: method }),
  setThresholdLower: (val) => set({ thresholdLower: val }),
  setThresholdUpper: (val) => set({ thresholdUpper: val }),
  setSeparateBones: (val) => set({ separateBones: val }),
  setFillHoles: (val) => set({ fillHoles: val }),
  setSegmentationResult: (res) => set({ segmentationResult: res }),

  setMeshResponse: (res) => {
    const visible: Record<string, boolean> = {};
    if (res && res.meshes) {
      Object.keys(res.meshes).forEach((k) => {
        visible[k] = true;
      });
    }
    set({ meshResponse: res, visibleStructures: visible });
  },

  setSmoothIterations: (val) => set({ smoothIterations: val }),

  toggleStructureVisibility: (key) =>
    set((s) => ({
      visibleStructures: {
        ...s.visibleStructures,
        [key]: !s.visibleStructures[key],
      },
    })),

  toggleWireframe: () => set((s) => ({ wireframeMode: !s.wireframeMode })),
  toggleAxes: () => set((s) => ({ showAxes: !s.showAxes })),
  toggleScale: () => set((s) => ({ showScale: !s.showScale })),

  setQualityReport: (report) => set({ qualityReport: report }),
  setQualityModalOpen: (open) => set({ isQualityModalOpen: open }),

  setLoading: (loading, message = '') => set({ isLoading: loading, loadingMessage: message }),
  setError: (err) => set({ errorMessage: err }),

  resetAll: () =>
    set({
      studyId: null,
      seriesList: [],
      selectedSeries: null,
      volumeMetadata: null,
      segmentationResult: null,
      meshResponse: null,
      qualityReport: null,
      errorMessage: null,
    }),
}));
