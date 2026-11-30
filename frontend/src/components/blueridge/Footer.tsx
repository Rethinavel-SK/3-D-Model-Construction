import React from 'react';
import { 
  ShieldCheck, 
  Phone, 
  Mail, 
  MapPin, 
  ArrowUp, 
  Linkedin, 
  Twitter, 
  Github,
  CheckCircle2
} from 'lucide-react';
import { COMPANY_INFO } from '../../data/blueridgeData';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 border-t border-slate-900 text-slate-400 text-xs">
      
      {/* Top Footer Banner */}
      <div className="border-b border-slate-900 py-12 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Experience Zero IT Headaches</h3>
              <p className="text-xs text-slate-400">24/7/365 US-based NOC monitoring and guaranteed 15-minute response SLA.</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a 
              href="#contact"
              className="px-6 py-3 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/30 transition-all"
            >
              Request Free IT Assessment
            </a>
            <a 
              href={`tel:${COMPANY_INFO.phone}`}
              className="px-6 py-3 rounded-lg text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-800 hover:text-white transition-all"
            >
              Call NOC: {COMPANY_INFO.phone}
            </a>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-10">
          
          {/* Brand info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold">
                B
              </div>
              <span className="text-lg font-bold text-white font-['Plus_Jakarta_Sans']">
                BlueRidge<span className="text-blue-500">Tech</span>
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              BlueRidge Tech is a premier Managed Service Provider (MSP) and Cloud Solutions Architect delivering 24/7 proactive infrastructure management, zero-trust cybersecurity, and strategic IT roadmapping for high-growth enterprises.
            </p>

            <div className="pt-2 text-xs text-slate-400 space-y-1">
              <p>📍 {COMPANY_INFO.address}</p>
              <p>📞 {COMPANY_INFO.phone}</p>
              <p>✉️ {COMPANY_INFO.email}</p>
            </div>
          </div>

          {/* Column 1: Services */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Managed Services</h4>
            <ul className="space-y-2">
              <li><a href="#services" className="hover:text-blue-400 transition-colors">24/7 IT Helpdesk</a></li>
              <li><a href="#services" className="hover:text-blue-400 transition-colors">Proactive NOC Monitoring</a></li>
              <li><a href="#services" className="hover:text-blue-400 transition-colors">Patch Management</a></li>
              <li><a href="#services" className="hover:text-blue-400 transition-colors">Network & SD-WAN</a></li>
              <li><a href="#services" className="hover:text-blue-400 transition-colors">vCIO Strategic Advisory</a></li>
            </ul>
          </div>

          {/* Column 2: Cybersecurity & Cloud */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Security & Cloud</h4>
            <ul className="space-y-2">
              <li><a href="#solutions" className="hover:text-blue-400 transition-colors">Managed SOC & SIEM</a></li>
              <li><a href="#solutions" className="hover:text-blue-400 transition-colors">Endpoint Detection (EDR)</a></li>
              <li><a href="#solutions" className="hover:text-blue-400 transition-colors">Microsoft Azure Migration</a></li>
              <li><a href="#solutions" className="hover:text-blue-400 transition-colors">Immutable Backups (RTO/RPO)</a></li>
              <li><a href="#solutions" className="hover:text-blue-400 transition-colors">HIPAA & SOC 2 Audits</a></li>
            </ul>
          </div>

          {/* Column 3: Company */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Company & Portal</h4>
            <ul className="space-y-2">
              <li><a href="#process" className="hover:text-blue-400 transition-colors">Our Methodology</a></li>
              <li><a href="#pricing" className="hover:text-blue-400 transition-colors">Transparent Pricing</a></li>
              <li><a href="#testimonials" className="hover:text-blue-400 transition-colors">Case Studies</a></li>
              <li><a href="#contact" className="hover:text-blue-400 transition-colors">Client Support Portal</a></li>
              <li><a href="#faq" className="hover:text-blue-400 transition-colors">FAQ Knowledgebase</a></li>
            </ul>
          </div>

        </div>

        {/* Bottom Legal & Copyright Bar */}
        <div className="mt-16 pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} BlueRidge Tech Solutions Inc. All rights reserved. SOC 2 Type II Certified.
          </div>

          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-slate-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-slate-400 transition-colors">Master Services Agreement (MSA)</a>
            <a href="#" className="hover:text-slate-400 transition-colors">SLA Commitments</a>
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
