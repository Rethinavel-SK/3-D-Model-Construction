import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Phone, 
  Menu, 
  X, 
  ChevronRight, 
  Server, 
  Lock, 
  Cloud, 
  Headphones, 
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { COMPANY_INFO } from '../../data/blueridgeData';

interface NavbarProps {
  onOpenAuditModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuditModal }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesDropdown, setServicesDropdown] = useState(false);

  return (
    <>
      {/* Top emergency announcement & contact bar */}
      <div className="bg-slate-900 border-b border-slate-800 text-xs text-slate-400 py-2 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
              NOC & SOC 24/7/365 ONLINE
            </span>
            <span className="hidden md:inline text-slate-500">•</span>
            <span className="hidden md:inline">Tier-3 Engineers Ready Across North America</span>
          </div>
          <div className="flex items-center gap-5">
            <a 
              href={`tel:${COMPANY_INFO.phone}`} 
              className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-blue-400" />
              <span className="font-medium">{COMPANY_INFO.phone}</span>
            </a>
            <span className="text-slate-700">|</span>
            <a 
              href="#contact" 
              className="text-slate-400 hover:text-white transition-colors"
            >
              Client Portal
            </a>
          </div>
        </div>
      </div>

      {/* Main sticky navigation */}
      <nav className="sticky top-0 z-50 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between">
          
          {/* Logo brand */}
          <a href="#" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-blue-500 to-cyan-400 p-0.5 shadow-lg shadow-blue-500/20 group-hover:shadow-blue-500/40 transition-shadow">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xl tracking-tight text-white font-['Plus_Jakarta_Sans']">
                  BlueRidge<span className="text-blue-500">Tech</span>
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                Managed IT & Cloud
              </p>
            </div>
          </a>

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#services" className="hover:text-blue-400 transition-colors">
              Managed IT Services
            </a>
            <a href="#solutions" className="hover:text-blue-400 transition-colors">
              Cybersecurity & Cloud
            </a>
            <a href="#process" className="hover:text-blue-400 transition-colors">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-blue-400 transition-colors">
              Pricing Plans
            </a>
            <a href="#testimonials" className="hover:text-blue-400 transition-colors">
              Testimonials
            </a>
            <a href="#faq" className="hover:text-blue-400 transition-colors">
              FAQ
            </a>
          </div>

          {/* Action Button */}
          <div className="hidden sm:flex items-center gap-3">
            <button
              onClick={onOpenAuditModal}
              className="relative inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/25 hover:shadow-blue-600/40 active:scale-95 transition-all group overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2">
                Get Free IT Audit
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700" />
            </button>
          </div>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-800 bg-slate-900/95 backdrop-blur-xl px-6 py-6 space-y-4">
            <a 
              href="#services" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-slate-200 hover:text-blue-400"
            >
              Managed IT Services
            </a>
            <a 
              href="#solutions" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-slate-200 hover:text-blue-400"
            >
              Cybersecurity & Cloud
            </a>
            <a 
              href="#process" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-slate-200 hover:text-blue-400"
            >
              How It Works
            </a>
            <a 
              href="#pricing" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-slate-200 hover:text-blue-400"
            >
              Pricing Plans
            </a>
            <a 
              href="#testimonials" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-slate-200 hover:text-blue-400"
            >
              Testimonials
            </a>
            <a 
              href="#faq" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-slate-200 hover:text-blue-400"
            >
              FAQ
            </a>
            <div className="pt-4 border-t border-slate-800">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuditModal();
                }}
                className="w-full py-3 rounded-lg text-center font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/30"
              >
                Request Free IT Audit
              </button>
            </div>
          </div>
        )}
      </nav>
    </>
  );
};
