import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Lock, 
  Cloud, 
  Database, 
  Wifi, 
  BarChart3, 
  Check, 
  ArrowRight,
  Clock,
  Sparkles
} from 'lucide-react';
import { SERVICES } from '../../data/blueridgeData';
import { ServiceItem } from '../../types/blueridge';

interface ServicesSectionProps {
  onSelectService: (service: ServiceItem) => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({ onSelectService }) => {
  const [activeTab, setActiveTab] = useState<string>('all');

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'ShieldAlert': return <ShieldAlert className="w-6 h-6 text-blue-400" />;
      case 'Lock': return <Lock className="w-6 h-6 text-cyan-400" />;
      case 'Cloud': return <Cloud className="w-6 h-6 text-blue-400" />;
      case 'Database': return <Database className="w-6 h-6 text-emerald-400" />;
      case 'Wifi': return <Wifi className="w-6 h-6 text-amber-400" />;
      case 'BarChart3': return <BarChart3 className="w-6 h-6 text-purple-400" />;
      default: return <ShieldAlert className="w-6 h-6 text-blue-400" />;
    }
  };

  return (
    <section id="services" className="py-24 bg-slate-900/60 relative border-t border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Tailored IT Solutions
          </div>
          
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
            Complete Managed IT Services for Growing Enterprises
          </h2>
          
          <p className="text-slate-400 text-base sm:text-lg">
            From 24/7/365 helpdesk support to enterprise-grade SOC threat hunting, we manage every layer of your technology stack so you can focus on driving business revenue.
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {SERVICES.map((service) => (
            <div 
              key={service.id}
              className="group relative rounded-2xl bg-slate-950 border border-slate-800/90 hover:border-blue-500/50 p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-600/10 overflow-hidden"
            >
              {/* Subtle top image preview */}
              <div className="relative h-44 -mx-6 -mt-6 mb-6 overflow-hidden bg-slate-900">
                <img 
                  src={service.image} 
                  alt={service.title} 
                  className="w-full h-full object-cover opacity-60 group-hover:opacity-80 group-hover:scale-105 transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                
                {service.badge && (
                  <span className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wider bg-blue-600/90 backdrop-blur-md text-white px-2.5 py-1 rounded-full shadow-lg">
                    {service.badge}
                  </span>
                )}

                {/* Service Icon floating */}
                <div className="absolute bottom-3 left-6 w-12 h-12 rounded-xl bg-slate-900/90 border border-slate-700/80 backdrop-blur-md flex items-center justify-center shadow-lg">
                  {getIcon(service.icon)}
                </div>
              </div>

              {/* Text content */}
              <div className="space-y-4 flex-1">
                <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">
                  {service.title}
                </h3>
                
                <p className="text-sm text-slate-400 leading-relaxed">
                  {service.shortDesc}
                </p>

                {/* Feature Checklist */}
                <ul className="space-y-2 pt-2 border-t border-slate-900">
                  {service.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                      <Check className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom footer button */}
              <div className="pt-6 mt-6 border-t border-slate-900/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {service.sla}
                </span>

                <button
                  onClick={() => onSelectService(service)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 group-hover:text-blue-300 hover:underline"
                >
                  View Details
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
