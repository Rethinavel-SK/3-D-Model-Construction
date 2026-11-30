import React from 'react';
import { 
  ArrowRight, 
  Upload, 
  Sparkles, 
  Layers, 
  ShieldCheck, 
  Activity, 
  Cpu, 
  CheckCircle2,
  Box,
  Eye,
  FileCheck2
} from 'lucide-react';
import { useReconStore } from '../../store/useReconStore';

interface BlueRidgeMedicalHeroProps {
  onLaunchDemo: () => void;
  isLoading: boolean;
  studyId: string | null;
}

export const BlueRidgeMedicalHero: React.FC<BlueRidgeMedicalHeroProps> = ({
  onLaunchDemo,
  isLoading,
  studyId
}) => {
  const { setActiveTab } = useReconStore();

  return (
    <section className="relative pt-12 pb-20 md:pt-16 md:pb-28 overflow-hidden bg-slate-950">
      
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-blue-600/15 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute top-1/3 right-10 w-[450px] h-[450px] bg-cyan-500/10 blur-[130px] pointer-events-none rounded-full" />
      
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)`,
          backgroundSize: '32px 32px'
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Mission & Controls */}
          <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
            
            {/* Pill Header */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-inner">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="text-xs font-semibold text-slate-300 tracking-wide uppercase">
                TECHgium Innovation Challenge 2026 • Medical Imaging AI
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
              AI-Assisted, Quality-Aware <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-300">
                3D Anatomical Reconstruction
              </span> <br />
              from Knee DICOM CT Scans
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
              Transform clinical 2D DICOM knee CT slices into physically calibrated 3D surface meshes of the distal femur and proximal tibia. 
              Features spatial slice order calculation, MONAI 3D UNet deep learning, volume-preserving Marching Cubes, and real-time technical quality audits.
            </p>

            {/* Value checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-sm text-slate-300 max-w-lg mx-auto lg:mx-0">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Physical Slice Normal Spatial Sorting</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Distal Femur & Proximal Tibia Separation</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Watertight STL & Wavefront OBJ Export</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Automated Technical Quality Assessment</span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={() => setActiveTab('upload')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:-translate-y-0.5 active:translate-y-0 transition-all group"
              >
                <Upload className="w-5 h-5" />
                Upload Patient DICOM Scan
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onLaunchDemo}
                disabled={isLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl text-base font-semibold text-slate-200 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:text-white transition-all disabled:opacity-50"
              >
                <Sparkles className="w-5 h-5 text-cyan-400" />
                {isLoading ? 'Synthesizing...' : 'One-Click Knee Demo'}
              </button>
            </div>

            {/* Clinical disclaimer disclaimer strip */}
            <div className="pt-4 flex items-center justify-center lg:justify-start gap-4 text-xs text-slate-400 border-t border-slate-800/80">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <span>Zero Cloud Exfiltration • 100% Local GPU/CPU Processing</span>
              </div>
            </div>

          </div>

          {/* Right Column: High-Tech 3D Reconstruction Preview Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl bg-gradient-to-b from-slate-800/90 via-slate-900/90 to-slate-950 p-1 shadow-2xl border border-slate-700/60 backdrop-blur-xl">
              
              {/* Medical 3D & CT Slice Composite Image */}
              <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-slate-900">
                <img 
                  src="https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=80" 
                  alt="Medical CT Scan 3D Reconstruction Visualization" 
                  className="w-full h-full object-cover opacity-80 hover:scale-105 transition-transform duration-700"
                />
                
                {/* Gradient vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                {/* Floating Top Status Badge */}
                <div className="absolute top-4 left-4 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <span>3D Volume Engine: Calibrated HU</span>
                </div>

                {/* Floating Reconstruction Telemetry */}
                <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-4 shadow-xl space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-cyan-400" />
                      Spatial Voxel Calibration
                    </span>
                    <span className="text-emerald-400 font-mono">PASSED AUDIT</span>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                      <span>Marching Cubes Isosurface (Femur + Tibia)</span>
                      <span className="font-semibold text-cyan-400">Watertight</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 rounded-full w-full" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                    <span>Femur: #38BDF8 (Cyan)</span>
                    <span>Tibia: #34D399 (Emerald)</span>
                  </div>
                </div>

              </div>

              {/* Bottom Quick Metrics Bar */}
              <div className="p-4 grid grid-cols-3 gap-2 text-center border-t border-slate-800/80 bg-slate-950/70 rounded-b-xl">
                <div>
                  <div className="text-base font-bold text-white font-mono">1.0×1.0×1.5mm</div>
                  <div className="text-[11px] text-slate-400">Physical Spacing</div>
                </div>
                <div className="border-x border-slate-800">
                  <div className="text-base font-bold text-cyan-400 font-mono">3D Multi-Planar</div>
                  <div className="text-[11px] text-slate-400">Axial / Coronal / Sagittal</div>
                </div>
                <div>
                  <div className="text-base font-bold text-emerald-400 font-mono">OBJ & STL</div>
                  <div className="text-[11px] text-slate-400">Surface Export</div>
                </div>
              </div>

            </div>

            {/* Background Glow */}
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-600/30 to-cyan-500/30 rounded-3xl blur-2xl -z-10 opacity-70" />
          </div>

        </div>
      </div>

    </section>
  );
};
