import React from 'react';
import { 
  ShieldAlert, 
  FileCheck2, 
  Cpu, 
  CheckCircle2, 
  AlertTriangle, 
  HardDrive, 
  Activity, 
  Download,
  ExternalLink
} from 'lucide-react';
import { useReconStore } from '../../store/useReconStore';

export const MedicalQualityAuditSection: React.FC = () => {
  const { qualityReport, setActiveTab } = useReconStore();

  const AUDIT_CRITERIA = [
    {
      title: "Physical Slice Continuity & Spacing",
      desc: "Detects missing slices, variable z-pitch gaps, or scrambled series ordering before volume tensor interpolation.",
      status: "Passed Technical Check",
      color: "emerald"
    },
    {
      title: "Hounsfield Unit (HU) Dynamic Range",
      desc: "Validates calibrated attenuation (-1024 HU air, +400 to +1500 HU cortical bone). Flags contrast agent saturation.",
      status: "Calibrated Range Verified",
      color: "emerald"
    },
    {
      title: "Anatomical Volume Plausibility",
      desc: "Verifies reconstructed knee bone volume falls within normal human biological ranges (150 - 900 cm³).",
      status: "Human Knee Baseline Match",
      color: "emerald"
    },
    {
      title: "Femur & Tibia Articular Gap Isolation",
      desc: "Checks that the joint space between the femoral condyles and tibial plateau does not form an erroneous fused bridge.",
      status: "Joint Gap Separated",
      color: "cyan"
    },
    {
      title: "Watertight Isosurface Topology",
      desc: "Inspects Marching Cubes vertices and faces for non-manifold edges, isolated sub-millimeter noise, and surface holes.",
      status: "Manifold Mesh Integrity",
      color: "emerald"
    },
    {
      title: "AI Provenance & Uncertainty Flagging",
      desc: "Clearly delineates deep-learning segmentation predictions from classical morphological baselines with confidence scoring.",
      status: "Full Pipeline Transparency",
      color: "blue"
    }
  ];

  return (
    <section id="quality-audit" className="py-24 bg-slate-950 border-t border-slate-800 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Description & Audit Criteria */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
              <FileCheck2 className="w-3.5 h-3.5" />
              Quality-Aware Engineering Differentiator
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-snug">
              Automated Technical Quality Audit & <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                Anatomical Sanity Verification
              </span>
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Medical 3D reconstructions must never be accepted blindly. Our automated quality engine inspects slice continuity, voxel aspect ratios, HU density distributions, and mesh manifold topology, generating an audit-ready technical report for research inspection.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {AUDIT_CRITERIA.map((crit, idx) => (
                <div 
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white">{crit.title}</h4>
                    <span className="text-[10px] font-bold text-emerald-400 font-mono">OK</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {crit.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Academic Research Notice:</strong> Quality metrics indicate software and geometry sanity checks. They do not constitute diagnostic medical clearance or clinical accuracy validation.
              </span>
            </div>

          </div>

          {/* Right Column: Visual Report Card Mockup */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl bg-slate-900 border border-slate-700/80 p-6 shadow-2xl space-y-5">
              
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <Activity className="w-5 h-5 text-cyan-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">Technical Audit Certificate</h3>
                    <p className="text-[11px] text-slate-400">Automated Pipeline Evaluation</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                  GRADE A (PASSED)
                </span>
              </div>

              {/* Quality Indicators */}
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>Slice Continuity & Uniform Pitch</span>
                    <span className="font-mono text-emerald-400">100% Uniform</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full w-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>HU Calibration Range Match</span>
                    <span className="font-mono text-cyan-400">450 - 1500 HU</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-500 rounded-full w-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>Bone Volume Plausibility</span>
                    <span className="font-mono text-emerald-400">342.8 cm³ (Valid)</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full w-[88%]" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>Watertight Mesh Surface Manifold</span>
                    <span className="font-mono text-emerald-400">0 Holes Detected</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full w-full" />
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Format: Standard JSON Audit</span>
                <button
                  onClick={() => setActiveTab('workspace')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 shadow"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View in Workspace
                </button>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
