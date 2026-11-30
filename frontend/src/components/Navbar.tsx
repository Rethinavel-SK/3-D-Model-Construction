import React from 'react';
import { useReconStore } from '../store/useReconStore';
import { Activity, Box, Upload, LayoutDashboard, Layers, ShieldAlert } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { activeTab, setActiveTab, studyId, volumeMetadata } = useReconStore();

  return (
    <header className="h-16 border-b border-slate-800 bg-[#0A0E17]/95 backdrop-blur-md px-6 flex items-center justify-between select-none z-30">
      {/* Brand logo & title */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-900/40 text-slate-950 font-black">
          <Box className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
              Anatoma<span className="text-cyan-400">3D</span>
            </h1>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-800/60 font-semibold tracking-wider">
              TECHgium
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium">
            AI-Assisted Quality-Aware Knee CT 3D Anatomical Reconstruction
          </p>
        </div>
      </div>

      {/* Navigation tabs */}
      <nav className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'dashboard'
              ? 'bg-slate-800 text-cyan-400 shadow font-semibold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
        </button>

        <button
          onClick={() => setActiveTab('upload')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'upload'
              ? 'bg-slate-800 text-cyan-400 shadow font-semibold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Upload className="w-3.5 h-3.5" /> Upload DICOM
        </button>

        <button
          onClick={() => setActiveTab('workspace')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'workspace'
              ? 'bg-slate-800 text-cyan-400 shadow font-semibold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" /> Workspace
        </button>
      </nav>

      {/* Right side info pill & disclaimer */}
      <div className="flex items-center gap-3">
        {studyId ? (
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-slate-300 font-medium">{studyId}</span>
            {volumeMetadata && (
              <span className="text-[11px] text-slate-500 font-mono">
                ({volumeMetadata.num_slices} slices)
              </span>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-slate-600" />
            <span>No Active Scan</span>
          </div>
        )}

        <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-amber-400/90 bg-amber-950/30 border border-amber-900/40 px-2.5 py-1 rounded-md">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Research Prototype</span>
        </div>
      </div>
    </header>
  );
};
