import React from 'react';
import { useReconStore } from '../store/useReconStore';
import { SliceViewer } from '../components/SliceViewer';
import { ThreeMeshViewer } from '../viewer/ThreeMeshViewer';
import { ControlsPanel } from '../components/ControlsPanel';
import { Sparkles, Upload } from 'lucide-react';
import { api } from '../services/api';

export const WorkspacePage: React.FC = () => {
  const { studyId, setStudy, setVolumeMetadata, setActiveTab, setLoading, setError, isLoading } = useReconStore();

  const handleLaunchDemo = async () => {
    setLoading(true, 'Synthesizing verified Knee CT test series...');
    try {
      const resp = await api.createSyntheticDemoScan();
      setStudy(resp.study_id, resp.series_list);
      const volMeta = await api.createVolume(resp.study_id);
      setVolumeMetadata(volMeta);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Demo generation failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!studyId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="max-w-md p-8 rounded-3xl bg-slate-900/60 border border-slate-800 shadow-2xl space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-cyan-950/80 border border-cyan-800/60 text-cyan-400 flex items-center justify-center mx-auto shadow-inner">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white">Reconstruction Workspace</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            No DICOM series is currently active in memory. You can upload a patient scan package or launch an instant synthetic knee scan.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setActiveTab('upload')}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" /> Upload Scan
            </button>
            <button
              onClick={handleLaunchDemo}
              disabled={isLoading}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-cyan-400" /> Instant Demo
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden h-[calc(100vh-7.5rem)]">
      {/* LEFT PANEL: CT Slice Viewer (3.5 cols on desktop) */}
      <div className="lg:col-span-4 h-full flex flex-col overflow-hidden min-h-[420px]">
        <SliceViewer />
      </div>

      {/* CENTER PANEL: Interactive 3D Model Viewer (5 cols on desktop) */}
      <div className="lg:col-span-5 h-full flex flex-col overflow-hidden min-h-[420px]">
        <ThreeMeshViewer />
      </div>

      {/* RIGHT PANEL: Controls, AI status, Quality Assessment (3.5 cols on desktop) */}
      <div className="lg:col-span-3 h-full flex flex-col overflow-hidden min-h-[420px]">
        <ControlsPanel />
      </div>
    </div>
  );
};
