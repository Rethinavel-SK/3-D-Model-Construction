import React from 'react';
import { 
  ArrowRight, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  Headphones, 
  Sparkles, 
  Activity,
  Layers,
  ChevronRight
} from 'lucide-react';
import { PARTNER_LOGOS } from '../../data/blueridgeData';

interface HeroProps {
  onOpenAuditModal: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenAuditModal }) => {
  return (
    <section className="relative pt-12 pb-20 md:pt-20 md:pb-32 overflow-hidden">
      {/* Background radial gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-blue-600/15 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-cyan-500/10 blur-[130px] pointer-events-none rounded-full" />
      
      {/* Subtle grid pattern overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)`,
          backgroundSize: '36px 36px'
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Value Proposition */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-inner">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              <span className="text-xs font-semibold text-slate-300 tracking-wide uppercase">
                Enterprise Managed IT & Cyber Defense
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
              Empowering Businesses with <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-200">
                Proactive Managed IT
              </span> & Cloud Solutions
            </h1>

            {/* Sub-headline */}
            <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
              Say goodbye to unexpected downtime, slow support tickets, and ransomware threats. 
              BlueRidge Tech delivers 24/7/365 US-based NOC monitoring, zero-trust cybersecurity, 
              and predictable IT budgets with a guaranteed 15-minute response SLA.
            </p>

            {/* Key bullet checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-sm text-slate-300 max-w-lg mx-auto lg:mx-0">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>99.99% Network Uptime SLA</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Zero-Trust Ransomware Shield</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Fixed Monthly Flat-Rate Plans</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>15-Minute Guaranteed Response</span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={onOpenAuditModal}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-600/30 hover:shadow-blue-600/50 hover:-translate-y-0.5 active:translate-y-0 transition-all group"
              >
                Schedule Free IT Audit
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              <a
                href="#services"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl text-base font-semibold text-slate-300 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 hover:text-white transition-all"
              >
                Explore Services
              </a>
            </div>

            {/* Mini Trust Stats */}
            <div className="pt-4 flex items-center justify-center lg:justify-start gap-6 text-xs text-slate-400 border-t border-slate-800/80">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <span>SOC 2 Type II Certified</span>
              </div>
              <span className="text-slate-700">•</span>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>24/7/365 US Support</span>
              </div>
            </div>

          </div>

          {/* Right Column: High-Tech Visual Dashboard Card */}
          <div className="lg:col-span-5 relative">
            
            {/* Main Mockup Container */}
            <div className="relative rounded-2xl bg-gradient-to-b from-slate-800/90 via-slate-900/90 to-slate-950 p-1 shadow-2xl border border-slate-700/60 backdrop-blur-xl">
              
              {/* Image banner */}
              <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-slate-900">
                <img 
                  src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80" 
                  alt="Enterprise Modern Network Server Room" 
                  className="w-full h-full object-cover opacity-85 hover:scale-105 transition-transform duration-700"
                />
                
                {/* Gradient overlay on image */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                {/* Floating Top Status Badge */}
                <div className="absolute top-4 left-4 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs font-medium text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>BlueRidge Cloud Shield: Active</span>
                </div>

                {/* Floating Metrics Badge */}
                <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-4 shadow-xl">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-blue-400" />
                      Live Infrastructure Telemetry
                    </span>
                    <span className="text-emerald-400 font-mono">100% HEALTHY</span>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                        <span>Threat Mitigation Rate</span>
                        <span className="font-semibold text-cyan-400">99.98%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full w-[99.98%]" />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                        <span>Managed Endpoint Availability</span>
                        <span className="font-semibold text-emerald-400">99.99%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full w-[99.99%]" />
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Bottom Card Summary */}
              <div className="p-4 grid grid-cols-3 gap-2 text-center border-t border-slate-800/80 bg-slate-950/70 rounded-b-xl">
                <div>
                  <div className="text-lg font-bold text-white font-mono">&lt; 12m</div>
                  <div className="text-[11px] text-slate-400">Avg Ticket SLA</div>
                </div>
                <div className="border-x border-slate-800">
                  <div className="text-lg font-bold text-emerald-400 font-mono">Zero</div>
                  <div className="text-[11px] text-slate-400">Ransomware Loss</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-cyan-400 font-mono">24/7/365</div>
                  <div className="text-[11px] text-slate-400">Live NOC Support</div>
                </div>
              </div>

            </div>

            {/* Decorative background glow behind card */}
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-600/30 to-cyan-500/30 rounded-3xl blur-2xl -z-10 opacity-70" />

          </div>

        </div>

      </div>

      {/* Enterprise Partner Trust Logo Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-16 pt-8 border-t border-slate-800/80">
        <p className="text-center text-xs uppercase tracking-widest font-semibold text-slate-500 mb-6">
          Certified Technology Partners & Integrations
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6 items-center justify-items-center opacity-70 hover:opacity-100 transition-opacity">
          {PARTNER_LOGOS.map((partner, idx) => (
            <div 
              key={idx} 
              className="flex items-center justify-center px-4 py-2 rounded-lg bg-slate-900/40 border border-slate-800/50 w-full text-center hover:border-slate-700 transition-colors"
            >
              <span className="font-bold text-sm text-slate-300 font-mono tracking-wider">
                {partner.logoText}
              </span>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
};
