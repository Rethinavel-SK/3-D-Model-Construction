import React from 'react';
import { 
  ShieldCheck, 
  Cpu, 
  Server, 
  Zap, 
  Lock, 
  RefreshCw, 
  CheckCircle,
  FileCheck,
  Globe2,
  HardDrive
} from 'lucide-react';

export const SolutionsShowcase: React.FC = () => {
  return (
    <section id="solutions" className="py-24 bg-slate-950 relative overflow-hidden">
      
      {/* Background Glow */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-blue-600/10 blur-[150px] pointer-events-none rounded-full" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-500/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
        
        {/* Feature Split 1: Zero-Trust Cybersecurity & SOC */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-28">
          
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5" />
              Next-Gen Defense
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-snug">
              24/7 Managed SOC & <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                Zero-Trust Threat Neutralization
              </span>
            </h2>

            <p className="text-slate-300 text-base leading-relaxed">
              Traditional firewalls and legacy antivirus are no longer sufficient against targeted ransomware, AI-synthesized phishing, and supply-chain compromises. 
              Our 24/7 Security Operations Center (SOC) provides continuous telemetry analysis, rapid machine isolation, and proactive threat hunting across all endpoints.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">AI-Powered EDR & Threat Hunting</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Automated detection isolating rogue processes and memory injections within milliseconds.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 shrink-0">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Audit-Ready Compliance Management</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Continuous logging and evidence gathering for HIPAA, SOC 2, CMMC, and PCI-DSS audits.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Phishing Defense & Employee Simulation</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Automated testing that trains your staff to identify and report deceptive emails safely.</p>
                </div>
              </div>
            </div>

          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl group">
              <img 
                src="https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1000&q=80" 
                alt="Cybersecurity Operations Center" 
                className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
              
              {/* Overlay Stat Pill */}
              <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">Mean Time to Detect (MTTD)</div>
                  <div className="text-xl font-bold text-white font-mono">&lt; 3 Minutes</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Containment Rate</div>
                  <div className="text-xl font-bold text-emerald-400 font-mono">100% Automated</div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Feature Split 2: Multi-Cloud Infrastructure & Disaster Recovery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-6 order-2 lg:order-1 relative">
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl group">
              <img 
                src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=80" 
                alt="Cloud Infrastructure & High-Speed Networks" 
                className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
              
              {/* Overlay Stat Pill */}
              <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">Recovery Time Objective (RTO)</div>
                  <div className="text-xl font-bold text-cyan-400 font-mono">&lt; 15 Minutes</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">Cloud Redundancy</div>
                  <div className="text-xl font-bold text-emerald-400 font-mono">Multi-Region Active</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
              <Server className="w-3.5 h-3.5" />
              Cloud & Business Continuity
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-snug">
              Modern Cloud Architecture with <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
                Instant Disaster Recovery
              </span>
            </h2>

            <p className="text-slate-300 text-base leading-relaxed">
              Move workloads to Microsoft Azure or AWS with zero data loss and automated cost governance. 
              Our cloud engineers design resilient systems with immutable, air-gapped snapshots that enable full company restoration even in the worst-case disaster scenarios.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                  <Globe2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Hybrid Cloud & Virtual Desktops (AVD)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Empower your remote workforce to securely access company tools from any device anywhere.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 shrink-0">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Air-Gapped Immutable Backups</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Snapshots cannot be modified or encrypted by malicious actors, guaranteeing clean restorations.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Automated Daily Recovery Drills</h4>
                  <p className="text-xs text-slate-400 mt-0.5">We don't just take backups—we spin them up automatically to verify boot integrity every 24 hours.</p>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
