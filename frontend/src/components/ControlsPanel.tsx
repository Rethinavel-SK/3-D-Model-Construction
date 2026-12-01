import React from 'react';
import { useReconStore } from '../store/useReconStore';
import { api } from '../services/api';
import { AiIntelligencePanel } from './AiIntelligencePanel';
import {
  Brain,
  Sliders,
  Box,
  ShieldCheck,
  AlertTriangle,
  FileText,
  RefreshCw,
  Sparkles,
  Trash2
} from 'lucide-react';

export const ControlsPanel: React.FC = () => {
  const {
    studyId,
    segmentationMethod,
    thresholdLower,
    thresholdUpper,
    separateBones,
    fillHoles,
    smoothIterations,
    segmentationResult,
    meshResponse,
    qualityReport,
    rightPanelSection,
    isLoading,
    setRightPanelSection,
    setUncertaintySummary,
    setUncertaintyMeshData,
    setSegmentationMethod,
    setThresholdLower,
    setThresholdUpper,
    setSeparateBones,
    setFillHoles,
    setSmoothIterations,
    setSegmentationResult,
    setMeshResponse,
    setQualityReport,
    setQualityModalOpen,
    setLoading,
    setError,
    resetAll,
  } = useReconStore();

  const handleRunSegmentation = async () => {
    if (!studyId) return;
    setLoading(true, 'Running anatomical segmentation...');
    try {
      const resp = await api.runSegmentation(studyId, {
        method: segmentationMethod,
        threshold_lower: thresholdLower,
        threshold_upper: thresholdUpper,
        separate_bones: separateBones,
        remove_small_objects_size: 500,
        fill_holes: fillHoles,
      });
      setSegmentationResult(resp);
      // Sync uncertainty summary automatically after segmentation
      try {
        const uncSummary = await api.computeUncertainty(studyId);
        setUncertaintySummary(uncSummary);
        if (!uncSummary.available) {
          setUncertaintyMeshData(null);
        }
      } catch {
        // Non-blocking
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Segmentation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMesh = async () => {
    if (!studyId) return;
    setLoading(true, 'Extracting 3D surface meshes (Marching Cubes)...');
    try {
      const resp = await api.generate3dMesh(studyId, {
        smooth_iterations: smoothIterations,
        step_size: 1,
      });
      setMeshResponse(resp);

      // Auto-refresh quality assessment report
      const qReport = await api.getQualityReport(studyId);
      setQualityReport(qReport);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Mesh reconstruction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRunQualityCheck = async () => {
    if (!studyId) return;
    setLoading(true, 'Evaluating reconstruction quality...');
    try {
      const qReport = await api.getQualityReport(studyId);
      setQualityReport(qReport);
      setQualityModalOpen(true);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Quality check failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudy = async () => {
    if (!studyId) return;
    if (confirm('Delete all temporary files for this study from the server?')) {
      try {
        await api.deleteStudy(studyId);
        resetAll();
      } catch (err) {
        console.error('Delete study failed:', err);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0E1522] rounded-xl border border-slate-800 shadow-xl overflow-y-auto p-4 gap-4">
      {/* Top Panel Mode Switcher: Reconstruction Controls vs AI Intelligence */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 shrink-0">
        <button
          onClick={() => setRightPanelSection('controls')}
          className={`text-xs py-2 font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            rightPanelSection === 'controls'
              ? 'bg-slate-800 text-cyan-400 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" /> Pipeline
        </button>
        <button
          onClick={() => setRightPanelSection('ai_intelligence')}
          className={`text-xs py-2 font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            rightPanelSection === 'ai_intelligence'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Brain className="w-3.5 h-3.5" /> AI Intelligence
        </button>
      </div>

      {rightPanelSection === 'ai_intelligence' ? (
        <AiIntelligencePanel />
      ) : (
        <>
      {/* 1. Segmentation Section */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" /> Anatomical Segmentation
          </h3>
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-medium ${
              segmentationResult?.is_ai
                ? 'bg-purple-900/60 text-purple-300 border border-purple-700/60'
                : 'bg-cyan-950 text-cyan-400 border border-cyan-800/60'
            }`}
          >
            {segmentationResult ? (segmentationResult.is_ai ? 'AI Predicted' : 'Classical HU') : 'Ready'}
          </span>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-lg border border-slate-800">
          <button
            onClick={() => setSegmentationMethod('threshold')}
            className={`text-xs py-1.5 font-medium rounded-md transition-all ${
              segmentationMethod === 'threshold'
                ? 'bg-cyan-500 text-slate-950 font-semibold shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Classical (HU)
          </button>
          <button
            onClick={() => setSegmentationMethod('ai')}
            className={`text-xs py-1.5 font-medium rounded-md transition-all flex items-center justify-center gap-1 ${
              segmentationMethod === 'ai'
                ? 'bg-purple-600 text-white font-semibold shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5" /> AI Model
          </button>
        </div>

        {/* HU Threshold Slider */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Bone HU Threshold:</span>
            <span className="font-mono text-cyan-400 font-semibold">{thresholdLower} HU</span>
          </div>
          <input
            type="range"
            min={100}
            max={600}
            step={10}
            value={thresholdLower}
            onChange={(e) => setThresholdLower(parseInt(e.target.value, 10))}
            className="h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <span className="text-[10px] text-slate-500">
            Cortical & trabecular bone typical range: 200 - 450 HU.
          </span>
        </div>

        {/* Options checkboxes */}
        <div className="flex flex-col gap-2 pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={separateBones}
              onChange={(e) => setSeparateBones(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0"
            />
            Separate Femur & Tibia Anatomically
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={fillHoles}
              onChange={(e) => setFillHoles(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0"
            />
            Morphological Hole Filling
          </label>
        </div>

        <button
          onClick={handleRunSegmentation}
          disabled={!studyId || isLoading}
          className="w-full mt-1 py-2 px-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow transition-all flex items-center justify-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Run Segmentation
        </button>
      </div>

      {/* 2. 3D Surface Reconstruction Section */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Box className="w-4 h-4 text-emerald-400" /> 3D Surface Reconstruction
          </h3>
          <span className="text-[11px] font-mono text-emerald-400">Marching Cubes</span>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Laplacian Smoothing:</span>
            <span className="font-mono text-emerald-400 font-semibold">{smoothIterations} iterations</span>
          </div>
          <input
            type="range"
            min={0}
            max={5}
            step={1}
            value={smoothIterations}
            onChange={(e) => setSmoothIterations(parseInt(e.target.value, 10))}
            className="h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-400"
          />
          <span className="text-[10px] text-slate-500">
            Smooths staircase voxel artifacts while strictly preserving anatomical volume.
          </span>
        </div>

        <button
          onClick={handleGenerateMesh}
          disabled={!studyId || isLoading}
          className="w-full mt-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow transition-all flex items-center justify-center gap-2"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Reconstruct 3D Model
        </button>
      </div>

      {/* 3. AI Model Info & Limitations */}
      <div className="bg-slate-900/40 p-3.5 rounded-xl border border-slate-800/80 flex flex-col gap-2">
        <h4 className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
          <Brain className="w-3.5 h-3.5" /> AI Model Status & Interface
        </h4>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          {segmentationResult?.is_ai ? (
            <span className="text-emerald-300 font-medium">
              Active model: {segmentationResult.model_name || 'MONAI Knee UNet'}. Predictions distinguished from classical morphology.
            </span>
          ) : (
            <span>
              Trained PyTorch checkpoint interface ready in <code className="text-cyan-400 bg-slate-950 px-1 py-0.5 rounded">data/models/</code>. Fallback active: Classical bone thresholding.
            </span>
          )}
        </p>
      </div>

      {/* 4. Quality Assessment Card */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" /> Quality Assessment
          </h3>
          {qualityReport && (
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                qualityReport.overall_status === 'passed'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  : 'bg-amber-950 text-amber-300 border border-amber-800'
              }`}
            >
              {qualityReport.quality_label}
            </span>
          )}
        </div>

        {qualityReport ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Technical Checks Passed:</span>
              <span className="font-mono text-slate-100 font-bold">
                {qualityReport.passed_checks} / {qualityReport.total_checks}
              </span>
            </div>
            {qualityReport.warnings.length > 0 && (
              <div className="p-2 rounded bg-amber-950/40 border border-amber-900/60 text-[11px] text-amber-300 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{qualityReport.warnings[0]}</span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">
            Quality assessment validates slice regularity, CT HU sanity, volume coverage, and mesh watertightness.
          </p>
        )}

        <button
          onClick={handleRunQualityCheck}
          disabled={!studyId || isLoading}
          className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 flex items-center justify-center gap-2 transition-all"
        >
          <FileText className="w-3.5 h-3.5 text-cyan-400" />
          {qualityReport ? 'View Full Quality Report' : 'Run Quality Checks'}
        </button>
      </div>

      {/* Delete / Privacy cleanup */}
      {studyId && (
        <button
          onClick={handleDeleteStudy}
          className="mt-auto py-2 text-xs text-rose-400 hover:text-rose-300 flex items-center justify-center gap-1.5 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" /> Delete Study from Server (Privacy)
        </button>
      )}
        </>
      )}
    </div>
  );
};
