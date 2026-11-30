import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Activity, 
  Layers, 
  Upload, 
  Sparkles, 
  FileText, 
  Eye, 
  ChevronRight,
  Database,
  Cpu,
  Menu,
  X
} from 'lucide-react';
import { useReconStore } from '../../store/useReconStore';

interface BlueRidgeMedicalNavbarProps {
  onOpenAuditModal?: () => void;
  onLaunchDemo?: () => void;
}

export const BlueRidgeMedicalNavbar: React.FC<BlueRidgeMedicalNavbarProps> = ({ 
  onOpenAuditModal,
  onLaunchDemo
}) => {
  const { activeTab, setActiveTab, studyId, isLoading } = useReconStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {/* Top Telemetry / Clinical Status Bar */}
      <div className="bg-slate-900 border-b border-slate-800 text-xs text-slate-400 py-2 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
              DICOM 3D ENGINE ONLINE
            </span>
            <span className="hidden md:inline text-slate-600">•</span>
            <span className="hidden md:inline text-slate-300">TECHgium 2026 Academic Research Prototype</span>
            <span className="hidden lg:inline text-slate-600">•</span>
            <span className="hidden lg:inline text-cyan-400">MONAI / PyTorch 3D UNet Active</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            {studyId ? (
              <span className="text-emerald-400 font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Active Study: {studyId.substring(0, 12)}...
              </span>
            ) : (
              <span className="text-slate-500 font-mono">No Active Study in Memory</span>
            )}
            <span className="text-slate-700">|</span>
            <span className="text-amber-400/90 font-medium">Research Only — Not a Medical Device</span>
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation */}
      <nav className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between">
          
          {/* Logo & Brand Identity */}
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className="flex items-center gap-3 group text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 via-cyan-500 to-blue-400 p-0.5 shadow-lg shadow-blue-500/20 group-hover:shadow-cyan-500/30 transition-shadow">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Layers className="w-6 h-6 text-cyan-400 group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-white font-['Plus_Jakarta_Sans']">
                  BlueRidge<span className="text-cyan-400">Bio3D</span>
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  AI CT
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                3D Anatomical Reconstruction System
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-300">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`hover:text-cyan-400 transition-colors ${
                activeTab === 'dashboard' ? 'text-cyan-400 font-bold' : ''
              }`}
            >
              Overview & Architecture
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`hover:text-cyan-400 transition-colors ${
                activeTab === 'upload' ? 'text-cyan-400 font-bold' : ''
              }`}
            >
              DICOM Upload
            </button>
            <button
              onClick={() => setActiveTab('workspace')}
              className={`hover:text-cyan-400 transition-colors flex items-center gap-1.5 ${
                activeTab === 'workspace' ? 'text-cyan-400 font-bold' : ''
              }`}
            >
              <Eye className="w-4 h-4 text-cyan-400" />
              3D Workspace Viewer
              {studyId && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>
            <a 
              href="#pipeline" 
              className="hover:text-cyan-400 transition-colors text-slate-400"
            >
              Reconstruction Pipeline
            </a>
            <a 
              href="#quality-audit" 
              className="hover:text-cyan-400 transition-colors text-slate-400"
            >
              Quality Audit
            </a>
          </div>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-3">
            {onLaunchDemo && (
              <button
                onClick={onLaunchDemo}
                disabled={isLoading}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700/80 hover:bg-slate-800 hover:text-white transition-all flex items-center gap-2 shadow"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                {isLoading ? 'Processing...' : 'One-Click Knee Demo'}
              </button>
            )}

            <button
              onClick={() => setActiveTab('upload')}
              className="px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/30 transition-all flex items-center gap-2 group"
            >
              <Upload className="w-4 h-4" />
              Upload DICOM Scan
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-800 bg-slate-900/95 backdrop-blur-xl px-6 py-6 space-y-4">
            <button
              onClick={() => {
                setActiveTab('dashboard');
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left text-sm font-medium text-slate-200 hover:text-cyan-400"
            >
              Overview & Architecture
            </button>
            <button
              onClick={() => {
                setActiveTab('upload');
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left text-sm font-medium text-slate-200 hover:text-cyan-400"
            >
              DICOM Upload
            </button>
            <button
              onClick={() => {
                setActiveTab('workspace');
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left text-sm font-medium text-slate-200 hover:text-cyan-400"
            >
              3D Workspace Viewer
            </button>
            <div className="pt-4 border-t border-slate-800 space-y-2">
              {onLaunchDemo && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLaunchDemo();
                  }}
                  className="w-full py-2.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200"
                >
                  Launch Knee Demo Scan
                </button>
              )}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setActiveTab('upload');
                }}
                className="w-full py-2.5 rounded-lg text-xs font-bold bg-blue-600 text-white"
              >
                Upload DICOM Scan
              </button>
            </div>
          </div>
        )}
      </nav>
    </>
  );
};
