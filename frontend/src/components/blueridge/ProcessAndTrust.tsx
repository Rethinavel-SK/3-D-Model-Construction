import React from 'react';
import { 
  TrendingUp, 
  Clock, 
  ShieldCheck, 
  Award, 
  Search, 
  Compass, 
  Zap, 
  CheckCircle2,
  Quote,
  Star
} from 'lucide-react';
import { METRICS, WORKFLOW_STEPS, TESTIMONIALS } from '../../data/blueridgeData';

export const ProcessAndTrust: React.FC = () => {
  const getStepIcon = (icon: string) => {
    switch (icon) {
      case 'Search': return <Search className="w-5 h-5 text-blue-400" />;
      case 'Compass': return <Compass className="w-5 h-5 text-cyan-400" />;
      case 'Zap': return <Zap className="w-5 h-5 text-amber-400" />;
      case 'ShieldCheck': return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
      default: return <Search className="w-5 h-5 text-blue-400" />;
    }
  };

  return (
    <div className="bg-slate-900/40">
      
      {/* 1. Metrics & Key Results Band */}
      <section className="py-16 border-y border-slate-800/80 bg-slate-950/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {METRICS.map((metric, idx) => (
              <div 
                key={idx} 
                className="relative p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition-colors"
              >
                <div className="text-3xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 font-mono mb-2">
                  {metric.value}
                </div>
                <div className="text-base font-bold text-white mb-1">
                  {metric.label}
                </div>
                <div className="text-xs text-slate-400 leading-relaxed">
                  {metric.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Process / How We Work Section */}
      <section id="process" className="py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
              Proven Methodology
            </div>
            
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
              Our 4-Step Zero-Downtime Onboarding
            </h2>
            
            <p className="text-slate-400 text-base sm:text-lg">
              Transitioning your IT support should never paralyze your team. Our tested framework guarantees smooth discovery, clean migration, and proactive maintenance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
            {WORKFLOW_STEPS.map((step, idx) => (
              <div 
                key={idx}
                className="relative rounded-2xl bg-slate-950/90 border border-slate-800/90 p-6 flex flex-col justify-between hover:border-blue-500/40 transition-all group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-extrabold text-slate-700 font-mono group-hover:text-blue-500 transition-colors">
                      {step.step}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                      {getStepIcon(step.icon)}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-white group-hover:text-blue-300 transition-colors">
                    {step.title}
                  </h3>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-900 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Standardized milestone verification</span>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 3. Testimonials & Social Proof */}
      <section id="testimonials" className="py-24 bg-slate-950 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
              Client Success Stories
            </div>
            
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Trusted by 500+ High-Growth Enterprises
            </h2>
            
            <p className="text-slate-400 text-base">
              Discover how business leaders across logistics, healthcare, finance, and manufacturing rely on BlueRidge Tech to eliminate technical friction.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t) => (
              <div 
                key={t.id}
                className="rounded-2xl bg-slate-900/50 border border-slate-800 p-8 flex flex-col justify-between hover:border-slate-700 transition-colors relative"
              >
                <div className="space-y-4">
                  {/* Star ratings */}
                  <div className="flex items-center gap-1">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed italic">
                    "{t.quote}"
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-800/80 flex items-center gap-4">
                  <img 
                    src={t.avatar} 
                    alt={t.name} 
                    className="w-12 h-12 rounded-full object-cover border border-slate-700"
                  />
                  <div>
                    <h4 className="text-sm font-bold text-white">{t.name}</h4>
                    <p className="text-xs text-slate-400">{t.role}</p>
                    <p className="text-xs text-blue-400 font-medium">{t.company}</p>
                  </div>
                </div>

              </div>
            ))}
          </div>

        </div>
      </section>

    </div>
  );
};
