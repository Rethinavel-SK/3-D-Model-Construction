import React from 'react';
import { 
  Layers, 
  ShieldCheck, 
  ArrowUp, 
  ExternalLink, 
  FileText, 
  Activity, 
  Sparkles,
  Heart
} from 'lucide-react';
import { useReconStore } from '../../store/useReconStore';

export const MedicalFooter: React.FC = () => {
  const { setActiveTab } = useReconStore();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 border-t border-slate-900 text-slate-400 text-xs">
      
      {/* Top Banner */}
      <div className="border-b border-slate-900 py-10 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-600/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">TECHgium Innovation Challenge 2026</h3>
              <p className="text-xs text-slate-400">AI-Assisted, Quality-Aware 3D Anatomical Reconstruction from Knee DICOM CT Scans.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('upload')}
              className="px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-all shadow-md shadow-blue-600/30"
            >
              Upload DICOM Series
            </button>
            <button
              onClick={() => setActiveTab('workspace')}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-800 hover:text-white transition-all"
            >
              Open 3D Workspace
            </button>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
                B
              </div>
              <span className="text-base font-bold text-white font-['Plus_Jakarta_Sans']">
                BlueRidge<span className="text-cyan-400">Bio3D</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              An engineering and academic research prototype converting 2D axial knee CT series into physically calibrated 3D surface meshes of the femur and tibia.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Pipeline Modules</h4>
            <ul className="space-y-1.5">
              <li><a href="#pipeline" className="hover:text-cyan-400 transition-colors">Physical DICOM Ingestion</a></li>
              <li><a href="#pipeline" className="hover:text-cyan-400 transition-colors">Multi-Planar Slice Viewer</a></li>
              <li><a href="#pipeline" className="hover:text-cyan-400 transition-colors">Morphological & AI Segmentation</a></li>
              <li><a href="#pipeline" className="hover:text-cyan-400 transition-colors">Marching Cubes Surface Extractor</a></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Verification & Formats</h4>
            <ul className="space-y-1.5">
              <li><a href="#quality-audit" className="hover:text-cyan-400 transition-colors">Technical Quality Audit</a></li>
              <li><a href="#quality-audit" className="hover:text-cyan-400 transition-colors">Watertight STL 3D Export</a></li>
              <li><a href="#quality-audit" className="hover:text-cyan-400 transition-colors">Wavefront OBJ Mesh</a></li>
              <li><a href="#quality-audit" className="hover:text-cyan-400 transition-colors">Machine-Readable JSON Report</a></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Compliance & Ethics</h4>
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400 space-y-1">
              <p className="font-semibold text-slate-300">Privacy Notice:</p>
              <p>All DICOM processing runs locally on your host CPU/GPU. No patient identifiable data is transmitted externally.</p>
            </div>
          </div>

        </div>

        {/* Legal Disclaimer Bar */}
        <div className="mt-12 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            ⚠️ <strong>Academic Prototype Notice:</strong> Anatoma3D / BlueRidge Bio3D is an engineering proof-of-concept. It is not approved by the FDA, CE, or CDSCO and must never be used for clinical diagnosis.
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={scrollToTop}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Back to Top"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

    </footer>
  );
};
