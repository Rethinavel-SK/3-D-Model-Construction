import React, { useState } from 'react';
import { 
  Check, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  Send, 
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { PRICING_TIERS, FAQS, COMPANY_INFO } from '../../data/blueridgeData';

interface PricingAndContactProps {
  onOpenAuditModal: () => void;
}

export const PricingAndContact: React.FC<PricingAndContactProps> = ({ onOpenAuditModal }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  
  // Contact form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    usersCount: '15-50 users',
    interest: 'Complete Managed IT & SOC',
    notes: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate instantaneous clean lead recording
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 800);
  };

  return (
    <div>
      
      {/* 1. Transparent Pricing Section */}
      <section id="pricing" className="py-24 bg-slate-900/60 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
              Transparent Investment
            </div>
            
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
              Predictable Flat-Rate Monthly Plans
            </h2>
            
            <p className="text-slate-400 text-base sm:text-lg">
              No hidden trip fees, surprise overtime charges, or confusing invoices. Scale your endpoints up or down month to month with full transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {PRICING_TIERS.map((tier, idx) => (
              <div 
                key={idx}
                className={`relative rounded-2xl p-8 flex flex-col justify-between transition-all duration-300 ${
                  tier.popular 
                    ? 'bg-slate-900 border-2 border-blue-500 shadow-2xl shadow-blue-500/20 -translate-y-2' 
                    : 'bg-slate-950/80 border border-slate-800 hover:border-slate-700'
                }`}
              >
                {tier.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[11px] font-bold uppercase tracking-wider py-1 px-4 rounded-full shadow-md">
                    {tier.badge}
                  </div>
                )}

                <div>
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-white mb-1">{tier.name}</h3>
                    <p className="text-xs text-slate-400">{tier.target}</p>
                  </div>

                  <div className="flex items-baseline gap-1 my-6 pb-6 border-b border-slate-800">
                    <span className="text-4xl sm:text-5xl font-extrabold text-white font-mono">{tier.price}</span>
                    <span className="text-xs text-slate-400 font-medium">{tier.period}</span>
                  </div>

                  <p className="text-xs text-slate-300 mb-6 leading-relaxed">
                    {tier.desc}
                  </p>

                  <div className="space-y-3 mb-8">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Included Services:</span>
                    {tier.features.map((f, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs text-slate-300">
                        <Check className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    onClick={onOpenAuditModal}
                    className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-all ${
                      tier.popular
                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    {tier.cta}
                  </button>
                  <p className="text-[11px] text-center text-slate-500 mt-2">
                    Backed by 30-day satisfaction guarantee
                  </p>
                </div>

              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 2. FAQ Section */}
      <section id="faq" className="py-24 bg-slate-950 border-t border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-8">
          
          <div className="text-center mb-16 space-y-3">
            <h2 className="text-3xl font-extrabold text-white">Frequently Asked Questions</h2>
            <p className="text-slate-400 text-sm">Everything you need to know about our SLA guarantees, onboarding, and contracts.</p>
          </div>

          <div className="space-y-4">
            {FAQS.map((faq, idx) => (
              <div 
                key={idx}
                className="rounded-xl border border-slate-800/90 bg-slate-900/40 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full py-5 px-6 flex items-center justify-between text-left hover:bg-slate-800/30 transition-colors"
                >
                  <span className="font-semibold text-white text-sm sm:text-base pr-4">{faq.q}</span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-5 h-5 text-blue-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
                  )}
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 3. Comprehensive Contact / Audit Request Section */}
      <section id="contact" className="py-24 bg-slate-900/70 border-t border-slate-800 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* Left Column: Direct Contact & Office Details */}
            <div className="lg:col-span-5 space-y-8">
              <div>
                <span className="text-xs uppercase font-bold tracking-widest text-blue-400">Direct Support & Inquiries</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2 mb-4">
                  Ready to Modernize Your Technology Stack?
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed">
                  Book a confidential 30-minute infrastructure review or request immediate assistance from our North American NOC dispatch.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <Phone className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-400">24/7 Operations Line</div>
                    <a href={`tel:${COMPANY_INFO.phone}`} className="text-sm font-bold text-white hover:text-blue-400 transition-colors">
                      {COMPANY_INFO.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <Mail className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-400">Engineering & Sales Inquiries</div>
                    <a href={`mailto:${COMPANY_INFO.salesEmail}`} className="text-sm font-bold text-white hover:text-cyan-400 transition-colors">
                      {COMPANY_INFO.salesEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <MapPin className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-400">Headquarters</div>
                    <div className="text-sm font-bold text-white">
                      {COMPANY_INFO.address}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs text-slate-400">Coverage Window</div>
                    <div className="text-sm font-bold text-white">
                      {COMPANY_INFO.hours}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200 flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0" />
                <span>All consultation requests are protected under mutual non-disclosure (NDA) standards.</span>
              </div>
            </div>

            {/* Right Column: Interactive Consultation & Audit Form */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-8 sm:p-10 shadow-2xl">
                
                {submitted ? (
                  <div className="text-center py-12 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold text-white">Inquiry Received Successfully</h3>
                    <p className="text-slate-400 text-sm max-w-md mx-auto">
                      Thank you, <strong className="text-white">{formData.name}</strong>. A BlueRidge Tech systems engineer has received your request and will contact you at <strong className="text-white">{formData.email}</strong> within 15 minutes.
                    </p>
                    <button
                      onClick={() => setSubmitted(false)}
                      className="px-6 py-2.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <h3 className="text-xl font-bold text-white mb-1">Request a Complimentary 42-Point IT Audit</h3>
                      <p className="text-xs text-slate-400">Discover unseen security vulnerabilities, cloud cost bloat, and backup blindspots.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Sarah Jenkins"
                          className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Business Email *</label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="sjenkins@company.com"
                          className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Phone Number *</label>
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="(555) 234-5678"
                          className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Company Name *</label>
                        <input
                          type="text"
                          required
                          value={formData.company}
                          onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                          placeholder="Acme Enterprises LLC"
                          className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Estimated Users / Workstations</label>
                        <select
                          value={formData.usersCount}
                          onChange={(e) => setFormData({ ...formData, usersCount: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="1-15 users">1 - 15 users</option>
                          <option value="15-50 users">15 - 50 users</option>
                          <option value="50-150 users">50 - 150 users</option>
                          <option value="150-500 users">150 - 500 users</option>
                          <option value="500+ users">500+ enterprise users</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Primary Interest</label>
                        <select
                          value={formData.interest}
                          onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="Complete Managed IT & SOC">Complete Managed IT & SOC</option>
                          <option value="Cybersecurity Audit & EDR">Cybersecurity Audit & EDR</option>
                          <option value="Cloud Migration (Azure/AWS)">Cloud Migration (Azure/AWS)</option>
                          <option value="Co-Managed IT Support">Co-Managed IT Support</option>
                          <option value="Disaster Recovery & Backup">Disaster Recovery & Backup</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Tell us about your current IT pain points (Optional)</label>
                      <textarea
                        rows={3}
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="e.g., Frustrated with slow ticket response times, preparing for a SOC 2 audit, or planning office expansion."
                        className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-600/30 transition-all flex items-center justify-center gap-2 group"
                    >
                      {loading ? (
                        <span>Processing Dispatch...</span>
                      ) : (
                        <>
                          <span>Submit Audit Request & Lock 15-Min Response</span>
                          <Send className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 pt-1">
                      <span>✓ No obligation</span>
                      <span>•</span>
                      <span>✓ 100% Confidential</span>
                      <span>•</span>
                      <span>✓ Response within 15 mins</span>
                    </div>

                  </form>
                )}

              </div>
            </div>

          </div>

        </div>
      </section>

    </div>
  );
};
