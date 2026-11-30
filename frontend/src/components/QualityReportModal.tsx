import React from 'react';
import { useReconStore } from '../store/useReconStore';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  ShieldCheck,
  Cpu,
  Layers,
  FileCheck
} from 'lucide-react';

export const QualityReportModal: React.FC = () => {
  const { qualityReport, isQualityModalOpen, setQualityModalOpen } = useReconStore();

  if (!isQualityModalOpen || !qualityReport) return null;

  const downloadJsonReport = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(qualityReport, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `reconstruction_report_${qualityReport.study_id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[85vh] bg-[#0E1522] rounded-2xl border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Reconstruction Quality & Technical Audit
              </h2>
              <span className="text-xs text-slate-400 font-mono">
                Study ID: {qualityReport.study_id}
              </span>
            </div>
          </div>
          <button
            onClick={() => setQualityModalOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* Status summary banner */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <div>
              <span className="text-xs text-slate-400 block mb-0.5">Overall Technical Status</span>
              <span
                className={`font-semibold text-sm ${
                  qualityReport.overall_status === 'passed'
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {qualityReport.quality_label}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block mb-0.5">Checks Passed</span>
              <span className="font-mono font-bold text-slate-200">
                {qualityReport.passed_checks} / {qualityReport.total_checks}
              </span>
            </div>
          </div>

          {/* Academic Research Disclaimer Alert */}
          <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-800/60 text-xs text-cyan-300 leading-relaxed">
            <strong>TECHgium Research Disclaimer:</strong> {qualityReport.research_disclaimer}
          </div>

          {/* Detailed Verification Checks */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-cyan-400" /> Detailed Inspection Checks
            </h3>
            <div className="space-y-2">
              {qualityReport.checks.map((chk, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-start gap-3"
                >
                  {chk.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : chk.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 text-xs">
                    <span className="font-semibold text-slate-200 block mb-0.5">
                      {chk.check_name}
                    </span>
                    <p className="text-slate-400 leading-normal">{chk.details}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Volume & Geometry Metrics */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-400" /> Anatomical Volume Metrics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">TOTAL BONE VOLUME</span>
                <span className="text-slate-200 font-semibold">
                  {qualityReport.volume_statistics.total_bone_volume_cm3} cm³
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">VOXEL SPACING</span>
                <span className="text-slate-200 font-semibold">
                  {qualityReport.volume_statistics.voxel_spacing_mm.map((v) => v.toFixed(2)).join(' × ')} mm
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">CALIBRATED HU RANGE</span>
                <span className="text-slate-200 font-semibold">
                  {qualityReport.volume_statistics.hu_range[0]} to {qualityReport.volume_statistics.hu_range[1]} HU
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between p-4 border-t border-slate-800 bg-slate-900/80">
          <span className="text-xs text-slate-500 font-mono">
            Generated in {qualityReport.duration_sec}s
          </span>
          <button
            onClick={downloadJsonReport}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold text-xs rounded-lg shadow transition-all flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Download Full JSON Report
          </button>
        </div>
      </div>
    </div>
  );
};
