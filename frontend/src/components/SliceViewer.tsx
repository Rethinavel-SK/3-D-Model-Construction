import React, { useState, useRef, useEffect } from 'react';
import { useReconStore } from '../store/useReconStore';
import { api } from '../services/api';
import {
  ChevronLeft,
  ChevronRight,
  Sliders,
  Paintbrush,
  RotateCcw,
  Maximize2,
  Scan,
  Compass
} from 'lucide-react';

export const SliceViewer: React.FC = () => {
  const {
    studyId,
    orthogonalPlane,
    currentSliceIndex,
    maxSliceIndex,
    windowPreset,
    windowCenter,
    windowWidth,
    volumeMetadata,
    isEditMode,
    brushAction,
    brushSize,
    brushLabel,
    showUncertaintyOverlay,
    uncertaintyOpacity,
    uncertaintyHighOnly,
    uncertaintySummary,
    setOrthogonalPlane,
    setCurrentSliceIndex,
    setWindowPreset,
    setWindowValues,
    setEditMode,
    setBrushAction,
    setBrushSize,
    setBrushLabel,
  } = useReconStore();

  const [isDrawing, setIsDrawing] = useState(false);
  const [brushPoints, setBrushPoints] = useState<[number, number][]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const sliceUrl = studyId
    ? api.getOrthogonalSliceUrl(studyId, orthogonalPlane, currentSliceIndex, windowCenter, windowWidth)
    : null;

  const uncertaintyUrl =
    studyId && showUncertaintyOverlay && uncertaintySummary?.available
      ? api.getUncertaintySliceUrl(studyId, orthogonalPlane, currentSliceIndex, uncertaintyHighOnly)
      : null;

  // Handle keyboard arrow navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        setCurrentSliceIndex(Math.min(maxSliceIndex, currentSliceIndex + 1));
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        setCurrentSliceIndex(Math.max(0, currentSliceIndex - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSliceIndex, maxSliceIndex, setCurrentSliceIndex]);

  // Handle canvas drawing for manual brush review
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isEditMode) return;
    setIsDrawing(true);
    addPoint(e);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isEditMode) return;
    addPoint(e);
  };

  const addPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) * (canvas.width / rect.width));
    const y = Math.floor((e.clientY - rect.top) * (canvas.height / rect.height));
    setBrushPoints((prev) => [...prev, [y, x]]);
  };

  const handleMouseUp = async () => {
    if (!isDrawing || !isEditMode || !studyId || brushPoints.length === 0) {
      setIsDrawing(false);
      return;
    }
    setIsDrawing(false);

    try {
      await api.applyBrushEdit(studyId, {
        plane: orthogonalPlane,
        slice_index: currentSliceIndex,
        points: brushPoints,
        action: brushAction,
        label: brushLabel,
      });
      setBrushPoints([]);
    } catch (err) {
      console.error('Error applying brush edit:', err);
    }
  };

  const handleUndo = async () => {
    if (!studyId) return;
    try {
      await api.undoBrushEdit(studyId);
    } catch (err) {
      console.error('Error undoing edit:', err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0E1522] rounded-xl border border-slate-800 shadow-xl overflow-hidden">
      {/* Header Controls */}
      <div className="p-3 border-b border-slate-800 bg-slate-900/60 flex flex-col gap-2.5">
        {/* Orthogonal Plane Switcher */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-lg border border-slate-800">
            {(['axial', 'coronal', 'sagittal'] as const).map((plane) => (
              <button
                key={plane}
                onClick={() => setOrthogonalPlane(plane)}
                className={`text-xs px-3 py-1 font-medium capitalize rounded-md transition-all ${
                  orthogonalPlane === plane
                    ? 'bg-cyan-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {plane}
              </button>
            ))}
          </div>

          {/* Slice counter */}
          <span className="text-xs font-mono font-medium text-slate-400">
            Slice <strong className="text-cyan-400">{currentSliceIndex + 1}</strong> / {maxSliceIndex + 1}
          </span>
        </div>

        {/* Window/Level presets */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <span>Preset:</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setWindowPreset('bone')}
              className={`text-xs px-2.5 py-0.5 rounded transition-all font-medium border ${
                windowPreset === 'bone'
                  ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              Bone
            </button>
            <button
              onClick={() => setWindowPreset('soft_tissue')}
              className={`text-xs px-2.5 py-0.5 rounded transition-all font-medium border ${
                windowPreset === 'soft_tissue'
                  ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              Soft Tissue
            </button>
            <button
              onClick={() => setWindowPreset('full')}
              className={`text-xs px-2.5 py-0.5 rounded transition-all font-medium border ${
                windowPreset === 'full'
                  ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              Full
            </button>
          </div>
        </div>
      </div>

      {/* Main Slice Canvas Viewport */}
      <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden select-none">
        {sliceUrl ? (
          <div className="relative max-w-full max-h-full flex items-center justify-center">
            <img
              ref={imgRef}
              src={sliceUrl}
              alt={`${orthogonalPlane} slice ${currentSliceIndex}`}
              className="max-w-full max-h-[500px] object-contain rounded"
              draggable={false}
            />

            {/* Synchronized AI Predictive Entropy Uncertainty Heatmap Overlay */}
            {uncertaintyUrl && (
              <img
                src={uncertaintyUrl}
                alt="AI Segmentation Uncertainty Overlay"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none rounded z-10"
                style={{ opacity: uncertaintyOpacity }}
                draggable={false}
              />
            )}

            {/* Uncertainty overlay status badge */}
            {showUncertaintyOverlay && (
              <div className="absolute top-2 left-2 z-30 bg-slate-950/85 backdrop-blur-sm border border-slate-700/80 rounded-md px-2 py-1 text-[10px] flex items-center gap-2">
                {uncertaintySummary?.available ? (
                  <>
                    <span className="text-slate-300 font-semibold">AI Uncertainty:</span>
                    {!uncertaintyHighOnly && (
                      <>
                        <span className="flex items-center gap-1 text-cyan-400">
                          <span className="w-2 h-2 rounded-full bg-cyan-400" /> Low
                        </span>
                        <span className="flex items-center gap-1 text-amber-400">
                          <span className="w-2 h-2 rounded-full bg-amber-400" /> Mod
                        </span>
                      </>
                    )}
                    <span className="flex items-center gap-1 text-rose-400 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-rose-500" /> High
                    </span>
                  </>
                ) : (
                  <span className="text-amber-300">
                    AI Uncertainty Unavailable (Requires Trained Checkpoint)
                  </span>
                )}
              </div>
            )}

            {/* Manual brush overlay canvas */}
            {isEditMode && (
              <canvas
                ref={canvasRef}
                width={256}
                height={256}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                className="absolute inset-0 w-full h-full cursor-crosshair z-20"
              />
            )}

            {/* Medical orientation tags */}
            <span className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] font-mono font-bold text-slate-500/80 uppercase">
              {orthogonalPlane === 'axial' ? 'A (Anterior)' : 'S (Superior)'}
            </span>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-mono font-bold text-slate-500/80 uppercase">
              {orthogonalPlane === 'axial' ? 'P (Posterior)' : 'I (Inferior)'}
            </span>
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-slate-500/80 uppercase">
              R (Right)
            </span>
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-slate-500/80 uppercase">
              L (Left)
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-500 p-6 text-center">
            <Scan className="w-10 h-10 mb-2 opacity-40 text-cyan-400" />
            <p className="text-xs">No scan volume loaded.</p>
          </div>
        )}
      </div>

      {/* Slice Navigation Slider */}
      <div className="p-3 bg-slate-900/80 border-t border-slate-800 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentSliceIndex(Math.max(0, currentSliceIndex - 1))}
            disabled={currentSliceIndex <= 0}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <input
            type="range"
            min={0}
            max={Math.max(0, maxSliceIndex)}
            value={currentSliceIndex}
            onChange={(e) => setCurrentSliceIndex(parseInt(e.target.value, 10))}
            className="flex-1 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />

          <button
            onClick={() => setCurrentSliceIndex(Math.min(maxSliceIndex, currentSliceIndex + 1))}
            disabled={currentSliceIndex >= maxSliceIndex}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Manual Review Toolbar Toggle */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditMode(!isEditMode)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded font-medium transition-all ${
                isEditMode
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              {isEditMode ? 'Editing Active' : 'Manual Review'}
            </button>

            {isEditMode && (
              <>
                <button
                  onClick={() => setBrushAction(brushAction === 'add' ? 'remove' : 'add')}
                  className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${
                    brushAction === 'add' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {brushAction.toUpperCase()}
                </button>
                <button
                  onClick={handleUndo}
                  title="Undo Last Edit"
                  className="p-1 text-slate-300 hover:text-white bg-slate-800 rounded"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          <span className="text-[11px] font-mono text-slate-500">
            W:{windowWidth} C:{windowCenter}
          </span>
        </div>
      </div>
    </div>
  );
};
