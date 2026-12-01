import React, { useState } from 'react';
import { useReconStore } from '../store/useReconStore';
import { api } from '../services/api';
import {
  Brain,
  ShieldAlert,
  Crosshair,
  Eye,
  EyeOff,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Ruler,
  MapPin,
  Activity
} from 'lucide-react';

export const AiIntelligencePanel: React.FC = () => {
  const {
    studyId,
    aiIntelligenceTab,
    showUncertaintyOverlay,
    uncertaintyOpacity,
    uncertaintyHighOnly,
    uncertaintySummary,
    qualityPrediction,
    landmarkResult,
    showLandmarks,
    showMeasurements,
    visibleLandmarks,
    visibleMeasurements,
    isLoading,
    setAiIntelligenceTab,
    setShowUncertaintyOverlay,
    setUncertaintyOpacity,
    setUncertaintyHighOnly,
    setUncertaintySummary,
    setUncertaintyMeshData,
    resetUncertaintyVisualization,
    setQualityPrediction,
    setLandmarkResult,
    setShowLandmarks,
    setShowMeasurements,
    toggleLandmarkVisibility,
    toggleMeasurementVisibility,
    setOrthogonalPlane,
    setCurrentSliceIndex,
    setLoading,
    setError,
  } = useReconStore();

  const [localBusy, setLocalBusy] = useState(false);

  const handleAnalyzeUncertainty = async () => {
    if (!studyId) return;
    setLocalBusy(true);
    try {
      const summary = await api.computeUncertainty(studyId);
      setUncertaintySummary(summary);
      if (summary.available) {
        const meshData = await api.getUncertaintyMesh(studyId, uncertaintyHighOnly);
        setUncertaintyMeshData(meshData);
        setShowUncertaintyOverlay(true);
      } else {
        setUncertaintyMeshData(null);
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Uncertainty computation failed');
    } finally {
      setLocalBusy(false);
    }
  };

  const handleToggleHighOnly = async (checked: boolean) => {
    setUncertaintyHighOnly(checked);
    if (studyId && uncertaintySummary?.available) {
      try {
        const meshData = await api.getUncertaintyMesh(studyId, checked);
        setUncertaintyMeshData(meshData);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleRunQualityPrediction = async () => {
    if (!studyId) return;
    setLocalBusy(true);
    setLoading(true, 'Extracting pipeline features & predicting technical risk...');
    try {
      const res = await api.predictReconstructionQuality(studyId);
      setQualityPrediction(res);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Quality prediction failed');
    } finally {
      setLocalBusy(false);
      setLoading(false);
    }
  };

  const handleRunLandmarkDetection = async () => {
    if (!studyId) return;
    setLocalBusy(true);
    setLoading(true, 'Detecting anatomical landmarks & computing geometry...');
    try {
      const res = await api.detectLandmarks(studyId);
      setLandmarkResult(res);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Landmark analysis failed');
    } finally {
      setLocalBusy(false);
      setLoading(false);
    }
  };

  const handleDownloadUnifiedReport = async () => {
    if (!studyId) return;
    setLocalBusy(true);
    try {
      const report = await api.getUnifiedAiReport(studyId);
      const dataStr =
        'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(report, null, 2));
      const a = document.createElement('a');
      a.setAttribute('href', dataStr);
      a.setAttribute('download', `anatoma3d_ai_intelligence_${studyId}.json`);
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to download AI analysis report');
    } finally {
      setLocalBusy(false);
    }
  };

  const jumpToAxialSlice = (idx: number) => {
    setOrthogonalPlane('axial');
    setCurrentSliceIndex(idx);
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
        <button
          onClick={() => setAiIntelligenceTab('confidence')}
          className={`py-1.5 px-1 rounded-md text-[10px] font-semibold transition-all flex flex-col items-center gap-0.5 ${
            aiIntelligenceTab === 'confidence'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Confidence</span>
        </button>

        <button
          onClick={() => setAiIntelligenceTab('quality')}
          className={`py-1.5 px-1 rounded-md text-[10px] font-semibold transition-all flex flex-col items-center gap-0.5 ${
            aiIntelligenceTab === 'quality'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Quality Risk</span>
        </button>

        <button
          onClick={() => setAiIntelligenceTab('anatomy')}
          className={`py-1.5 px-1 rounded-md text-[10px] font-semibold transition-all flex flex-col items-center gap-0.5 ${
            aiIntelligenceTab === 'anatomy'
              ? 'bg-blue-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>Anatomy</span>
        </button>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: SEGMENTATION CONFIDENCE (UNCERTAINTY HEATMAP)              */}
      {/* ================================================================= */}
      {aiIntelligenceTab === 'confidence' && (
        <div className="space-y-3">
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5 text-cyan-400" />
                Segmentation Confidence
              </h4>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                  uncertaintySummary?.available
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {uncertaintySummary?.available ? 'Entropy Ready' : 'Requires AI Model'}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Computes voxel-level Shannon predictive entropy from softmax probability maps to highlight regions needing closer manual slice review.
            </p>

            <button
              onClick={handleAnalyzeUncertainty}
              disabled={!studyId || localBusy || isLoading}
              className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${localBusy ? 'animate-spin' : ''}`} />
              Compute Uncertainty Map
            </button>
          </div>

          {/* Controls for Uncertainty Overlay */}
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-200">Heatmap Overlay (2D & 3D)</span>
              <button
                onClick={() => setShowUncertaintyOverlay(!showUncertaintyOverlay)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 ${
                  showUncertaintyOverlay
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {showUncertaintyOverlay ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                {showUncertaintyOverlay ? 'Visible' : 'Hidden'}
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>Overlay Opacity</span>
                <span className="font-mono text-cyan-400">{Math.round(uncertaintyOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={uncertaintyOpacity}
                onChange={(e) => setUncertaintyOpacity(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uncertaintyHighOnly}
                  onChange={(e) => handleToggleHighOnly(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-rose-500 focus:ring-0"
                />
                Show High-Uncertainty Only
              </label>

              <button
                onClick={resetUncertaintyVisualization}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                title="Reset Uncertainty Overlay"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
          </div>

          {/* Uncertainty Results or Honest Unavailability */}
          {uncertaintySummary && (
            <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
              {uncertaintySummary.available ? (
                <>
                  <div className="text-[11px] text-emerald-300 font-medium">
                    {uncertaintySummary.method}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-cyan-400">LOW</div>
                      <div className="text-xs font-bold text-white">{uncertaintySummary.stats.low_pct}%</div>
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-amber-400">MOD</div>
                      <div className="text-xs font-bold text-white">{uncertaintySummary.stats.moderate_pct}%</div>
                    </div>
                    <div className="p-2 rounded bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-rose-400">HIGH</div>
                      <div className="text-xs font-bold text-white">{uncertaintySummary.stats.high_pct}%</div>
                    </div>
                  </div>

                  {uncertaintySummary.high_uncertainty_slices_axial.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        Inspect High-Uncertainty Slices:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {uncertaintySummary.high_uncertainty_slices_axial.map((sIdx) => (
                          <button
                            key={sIdx}
                            onClick={() => jumpToAxialSlice(sIdx)}
                            className="px-2 py-0.5 rounded bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/70 text-[10px] font-mono text-rose-300"
                          >
                            Z={sIdx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-2 rounded bg-slate-950/80 border border-slate-800 text-[10px] text-slate-400 leading-relaxed">
                    <Info className="w-3 h-3 inline mr-1 text-cyan-400" />
                    {uncertaintySummary.disclaimer}
                  </div>
                </>
              ) : (
                <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/50 text-[11px] text-amber-200 space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5 text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    AI Uncertainty Unavailable
                  </div>
                  <p className="text-slate-300 leading-relaxed text-[10px]">
                    {uncertaintySummary.explanation}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: RECONSTRUCTION INTELLIGENCE (QUALITY RISK PREDICTOR)       */}
      {/* ================================================================= */}
      {aiIntelligenceTab === 'quality' && (
        <div className="space-y-3">
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
                Quality Risk Predictor
              </h4>
              <span className="text-[10px] font-mono text-slate-400">
                26 Features
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Extracts DICOM geometry, CT intensity noise, segmentation morphology, and mesh topology metrics to predict technical reconstruction risk.
            </p>
            <button
              onClick={handleRunQualityPrediction}
              disabled={!studyId || localBusy || isLoading}
              className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${localBusy ? 'animate-spin' : ''}`} />
              Run Technical Risk Analysis
            </button>
          </div>

          {qualityPrediction && (
            <div className="space-y-3">
              {/* Risk Summary Banner */}
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Predicted Risk Level
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold ${
                      qualityPrediction.is_ai
                        ? 'bg-purple-950 text-purple-300 border border-purple-700'
                        : 'bg-slate-800 text-cyan-300 border border-slate-700'
                    }`}
                  >
                    {qualityPrediction.prediction_source}
                  </span>
                </div>

                <div
                  className={`p-2.5 rounded-lg border flex items-center justify-between ${
                    qualityPrediction.risk_category === 'Low technical risk'
                      ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                      : qualityPrediction.risk_category === 'Moderate technical risk'
                      ? 'bg-amber-950/40 border-amber-800/60 text-amber-300'
                      : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                  }`}
                >
                  <span className="text-xs font-bold">{qualityPrediction.risk_category}</span>
                  <span className="text-xs font-mono font-semibold">
                    Index: {(qualityPrediction.risk_score_normalized * 100).toFixed(0)}%
                  </span>
                </div>

                <div className="text-[10px] text-amber-200/90 bg-slate-950/80 p-2 rounded border border-slate-800">
                  {qualityPrediction.status_message}
                </div>
              </div>

              {/* Contributing Factors (Explainability) */}
              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
                <h5 className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                  Main Contributing Technical Factors
                </h5>
                <div className="space-y-2">
                  {qualityPrediction.contributing_factors.map((f, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-slate-950 border border-slate-800/90 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-200">{f.display_name}</span>
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                            f.risk_direction === 'increases_risk'
                              ? 'bg-rose-950/70 text-rose-300'
                              : 'bg-emerald-950/70 text-emerald-300'
                          }`}
                        >
                          {f.category}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-cyan-400">
                        Observed: {String(f.observed_value)}
                      </div>
                      <p className="text-[10px] text-slate-400 leading-snug">{f.explanation}</p>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 italic">
                  {qualityPrediction.explainability_note}
                </p>
              </div>

              {/* Inspection Recommendations */}
              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <h5 className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                  Recommended Inspection Areas
                </h5>
                <ul className="space-y-1.5">
                  {qualityPrediction.recommended_inspection_areas.map((rec, i) => (
                    <li key={i} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: ANATOMICAL ANALYSIS (LANDMARKS & MEASUREMENTS)             */}
      {/* ================================================================= */}
      {aiIntelligenceTab === 'anatomy' && (
        <div className="space-y-3">
          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                Anatomical Landmark Analysis
              </h4>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                  landmarkResult?.is_ai
                    ? 'bg-purple-950 text-purple-300 border border-purple-700'
                    : 'bg-slate-800 text-cyan-300 border border-slate-700'
                }`}
              >
                {landmarkResult ? (landmarkResult.is_ai ? 'AI Model' : 'Classical Est.') : 'Ready'}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Detects 7 core knee landmarks mapped to physical DICOM patient coordinates (mm) and computes approximate bone geometry.
            </p>

            <button
              onClick={handleRunLandmarkDetection}
              disabled={!studyId || localBusy || isLoading}
              className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${localBusy ? 'animate-spin' : ''}`} />
              Detect Landmarks & Measure
            </button>
          </div>

          {landmarkResult && (
            <div className="space-y-3">
              {/* Provenance & Notes */}
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-amber-300/90 space-y-1">
                <div className="font-semibold">Method: {landmarkResult.method}</div>
                <p className="text-slate-400">{landmarkResult.disclaimer}</p>
              </div>

              {/* 3D Overlay Toggles */}
              <div className="flex items-center justify-between gap-2 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 text-xs">
                <label className="flex items-center gap-1.5 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showLandmarks}
                    onChange={(e) => setShowLandmarks(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0"
                  />
                  Show Landmarks
                </label>
                <label className="flex items-center gap-1.5 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showMeasurements}
                    onChange={(e) => setShowMeasurements(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0"
                  />
                  Show Lines
                </label>
              </div>

              {/* Measurements List */}
              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <h5 className="text-[11px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-amber-400" /> Approximate Measurements
                </h5>
                <div className="space-y-1.5">
                  {landmarkResult.measurements.map((m) => (
                    <div
                      key={m.id}
                      className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={visibleMeasurements[m.id] !== false}
                          onChange={() => toggleMeasurementVisibility(m.id)}
                          className="rounded bg-slate-800 border-slate-700 text-amber-400 focus:ring-0"
                        />
                        <span>{m.name}</span>
                      </label>
                      <span className="font-mono text-xs font-bold text-amber-300 shrink-0">
                        {m.value} {m.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Landmarks Physical Coordinates List */}
              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <h5 className="text-[11px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" /> Patient Coordinates (LPS mm)
                </h5>
                <div className="space-y-1.5">
                  {landmarkResult.landmarks.map((lm) => (
                    <div
                      key={lm.id}
                      className="p-2 rounded-lg bg-slate-950 border border-slate-800 space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 text-[11px] font-medium text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={visibleLandmarks[lm.id] !== false}
                            onChange={() => toggleLandmarkVisibility(lm.id)}
                            className="rounded bg-slate-800 border-slate-700 text-cyan-400 focus:ring-0"
                          />
                          <span>{lm.name}</span>
                        </label>
                        <span
                          className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded ${
                            lm.structure === 'femur'
                              ? 'bg-cyan-950 text-cyan-300'
                              : lm.structure === 'tibia'
                              ? 'bg-emerald-950 text-emerald-300'
                              : 'bg-amber-950 text-amber-300'
                          }`}
                        >
                          {lm.structure}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 pl-5">
                        [{lm.physical_coords_mm.join(', ')}] mm
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Download Unified AI Intelligence Report */}
          <button
            onClick={handleDownloadUnifiedReport}
            disabled={!studyId || localBusy}
            className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 text-xs font-semibold rounded-lg border border-slate-700 flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            Download Unified AI Analysis Report (JSON)
          </button>
        </div>
      )}
    </div>
  );
};
