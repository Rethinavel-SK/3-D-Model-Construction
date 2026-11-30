import { ServiceItem, MetricItem, TestimonialItem, CaseStudyItem } from '../types/blueridge';

export const COMPANY_INFO = {
  name: "BlueRidge Tech",
  tagline: "Managed IT Services & Enterprise Cloud Solutions",
  phone: "+1 (800) 492-3829",
  email: "support@blueridgetech.io",
  salesEmail: "sales@blueridgetech.io",
  address: "742 Evergreen Ridge Blvd, Suite 400, Denver, CO 80202",
  hours: "24/7/365 Proactive Network Operations Center (NOC)",
};

export const PARTNER_LOGOS = [
  { name: "Microsoft Solutions Partner", logoText: "Microsoft" },
  { name: "Cisco Premier Certified", logoText: "CISCO" },
  { name: "Amazon Web Services", logoText: "AWS Cloud" },
  { name: "VMware Enterprise", logoText: "vmware" },
  { name: "CrowdStrike Falcon Partner", logoText: "CROWDSTRIKE" },
  { name: "Fortinet Advantage", logoText: "FORTINET" },
];

export const METRICS: MetricItem[] = [
  {
    value: "99.99%",
    label: "Guaranteed Uptime",
    desc: "Backed by strict financial SLA agreements across our managed client network."
  },
  {
    value: "< 12 min",
    label: "Average Response Time",
    desc: "Rapid escalation to Tier 3 certified system and network engineers."
  },
  {
    value: "500+",
    label: "Enterprise Networks",
    desc: "Proactively secured, monitored, and scaled across North America."
  },
  {
    value: "0 Breaches",
    label: "In Managed Fleets",
    desc: "Zero ransomware or critical data losses under our active SOC monitoring."
  }
];

export const SERVICES: ServiceItem[] = [
  {
    id: "managed-it",
    title: "Proactive Managed IT Support",
    shortDesc: "End-to-end 24/7/365 monitoring, automated patching, hardware lifecycle management, and remote helpdesk support.",
    fullDesc: "Eliminate costly downtime with our around-the-clock Network Operations Center (NOC). We monitor servers, workstations, firewalls, and IoT endpoints to resolve issues before they disrupt your workforce.",
    icon: "ShieldAlert",
    features: [
      "24/7/365 NOC & Dedicated Helpdesk",
      "Automated OS & Third-Party Vulnerability Patching",
      "Asset Lifecycle & Inventory Management",
      "Quarterly Virtual CIO (vCIO) Strategic Reviews"
    ],
    sla: "15-minute response guarantee",
    badge: "Most Popular",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "cybersecurity",
    title: "Zero-Trust Cybersecurity & SOC",
    shortDesc: "Next-gen endpoint detection and response (EDR), managed SIEM, phishing defense, and regulatory compliance (HIPAA, SOC 2, NIST).",
    fullDesc: "Safeguard your proprietary assets and client records against ransomware, advanced persistent threats (APTs), and data exfiltration with continuous threat hunting and isolation.",
    icon: "Lock",
    features: [
      "Managed Threat Hunting & Incident Response",
      "Zero-Trust Network Access (ZTNA) Architecture",
      "Automated Employee Security Awareness Training",
      "Audit-Ready SOC 2, HIPAA, & PCI-DSS Compliance"
    ],
    sla: "Immediate incident containment",
    badge: "Mission Critical",
    image: "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "cloud-solutions",
    title: "Cloud Infrastructure & Migration",
    shortDesc: "Architect, migrate, and optimize scalable multi-cloud environments across Microsoft Azure, AWS, and hybrid private datacenters.",
    fullDesc: "Achieve cloud agility without cloud shock. We design elastic, cost-optimized architectures with automated backup replication and high-availability disaster recovery.",
    icon: "Cloud",
    features: [
      "Azure & AWS Architecture & Seamless Migration",
      "Cost Optimization & Cloud Governance",
      "Hybrid-Cloud & Virtual Desktop Infrastructure (VDI)",
      "Multi-Region Redundancy & Load Balancing"
    ],
    sla: "Zero data loss migration guarantee",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "backup-recovery",
    title: "Disaster Recovery & Business Continuity",
    shortDesc: "Immutable off-site cloud backups, instant virtual machine failover, and verified business continuity planning.",
    fullDesc: "Natural disasters, hardware failure, or cyber attacks should never halt operations. Our air-gapped snapshots guarantee full business restoration in under 60 minutes.",
    icon: "Database",
    features: [
      "Air-Gapped & Immutable Cloud Backup Repositories",
      "Instant Cloud Failover with 15-Minute RTO/RPO",
      "Automated Daily Backup Verification Tests",
      "Comprehensive Disaster Recovery Playbooks"
    ],
    sla: "< 1 Hour Full System Recovery",
    image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "network-cabling",
    title: "Enterprise Networking & SD-WAN",
    shortDesc: "High-throughput fiber infrastructure, enterprise Wi-Fi 6E/7 deployments, and resilient SD-WAN site-to-site connectivity.",
    fullDesc: "Connect headquarters, branch offices, and remote employees with ultra-low latency, secure mesh VPNs, and prioritized VoIP/video traffic routing.",
    icon: "Wifi",
    features: [
      "Intelligent SD-WAN Traffic Engineering",
      "High-Density Wi-Fi 6E/7 Campus Design",
      "Next-Gen Layer-7 Firewall Management",
      "Structured Cabling & Server Rack Upgrades"
    ],
    sla: "99.99% Network Availability",
    image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
  },
  {
    id: "vcio-consulting",
    title: "Strategic vCIO & IT Consulting",
    shortDesc: "Executive-level technology roadmapping, IT budget forecasting, vendor rationalization, and digital transformation guidance.",
    fullDesc: "Gain the strategic expertise of an experienced Chief Information Officer without executive overhead. We align IT investments with your corporate revenue goals.",
    icon: "BarChart3",
    features: [
      "Annual IT Budgeting & Cost Rationalization",
      "Vendor Management & Software Licensing Audits",
      "Digital Transformation & Automation Roadmaps",
      "Technology Risk Assessments & Insurance Guidance"
    ],
    sla: "Dedicated Executive Advisor",
    image: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80"
  }
];

export const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Comprehensive IT & Security Audit",
    desc: "We perform an in-depth non-intrusive scan of your network topology, active directories, security posture, and licensing costs.",
    icon: "Search"
  },
  {
    step: "02",
    title: "Tailored Architecture Roadmap",
    desc: "Our senior engineers architect a custom blueprint resolving immediate vulnerabilities, modernizing infrastructure, and establishing SLA terms.",
    icon: "Compass"
  },
  {
    step: "03",
    title: "Seamless Zero-Downtime Onboarding",
    desc: "We deploy monitoring agents, configure zero-trust gateways, and migrate workloads during scheduled maintenance windows without business disruption.",
    icon: "Zap"
  },
  {
    step: "04",
    title: "Continuous 24/7/365 Management",
    desc: "Our US-based NOC and SOC take over proactive monitoring, automated patching, strategic quarterly reviews, and rapid ticketing support.",
    icon: "ShieldCheck"
  }
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "1",
    name: "Marcus Vance",
    role: "Chief Operating Officer",
    company: "Apex Global Logistics",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    quote: "Switching to BlueRidge Tech was the smartest infrastructure decision we made. Our downtime plummeted by 98%, and their 12-minute response time has saved our warehouse dispatch team countless headaches.",
    rating: 5
  },
  {
    id: "2",
    name: "Dr. Elena Rostova",
    role: "Managing Partner",
    company: "Summit Healthcare Associates",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
    quote: "With strict HIPAA regulations and patient data at stake, cybersecurity kept me awake at night. BlueRidge completely overhauled our zero-trust architecture and passed our compliance audit with zero discrepancies.",
    rating: 5
  },
  {
    id: "3",
    name: "David Chen",
    role: "VP of Engineering",
    company: "FinFlow Capital",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    quote: "Their cloud migration team moved 120+ microservices to Azure without a single second of unexpected service disruption. Their vCIO also uncovered $45k in annual software licensing redundancies.",
    rating: 5
  }
];

export const PRICING_TIERS = [
  {
    name: "Core IT Essentials",
    target: "Growing businesses (15 - 50 endpoints)",
    price: "$79",
    period: "/ user / month",
    desc: "Essential proactive monitoring, antivirus, patch management, and business hours helpdesk.",
    features: [
      "8am - 6pm Business Hours Helpdesk",
      "Next-Gen Antivirus & EDR Protection",
      "Automated Windows & Mac Patching",
      "Office 365 / Google Workspace Administration",
      "Standard Cloud Backup (Daily)"
    ],
    popular: false,
    cta: "Start Free Evaluation"
  },
  {
    name: "Complete Managed IT & SOC",
    target: "Scaling enterprises (50 - 250 endpoints)",
    price: "$139",
    period: "/ user / month",
    desc: "Full 24/7/365 NOC + SOC coverage, zero-trust network access, compliance reporting, and dedicated vCIO.",
    features: [
      "24/7/365 Proactive NOC & Emergency Escalation",
      "Managed Threat Hunting & SOC Monitoring",
      "Zero-Trust VPN & Multi-Factor Enforcement",
      "Hourly Air-Gapped Cloud Backups (15-min RTO)",
      "Quarterly Strategic vCIO Planning Sessions",
      "Guaranteed 15-Minute SLA"
    ],
    popular: true,
    badge: "Recommended by 88% of Clients",
    cta: "Schedule Strategy Call"
  },
  {
    name: "Enterprise Custom",
    target: "Large organizations (250+ endpoints)",
    price: "Custom",
    period: "Tailored quote",
    desc: "Dedicated co-managed IT teams, multi-region cloud governance, custom compliance, and on-site dispatch.",
    features: [
      "Dedicated Senior Systems Architect",
      "Co-Managed IT or Fully Outsourced",
      "Multi-Cloud (AWS + Azure) FinOps Management",
      "Custom Compliance (CMMC, HIPAA, SOC 2 Type II)",
      "Priority Same-Day On-Site Technician Dispatch"
    ],
    popular: false,
    cta: "Contact Enterprise Sales"
  }
];

export const FAQS = [
  {
    q: "How fast can BlueRidge Tech onboard our company?",
    a: "Our standard onboarding takes 5 to 10 business days. We deploy non-intrusive discovery sensors first to map your network before implementing any changes, ensuring zero disruption to daily staff productivity."
  },
  {
    q: "Do you replace our internal IT staff or work with them?",
    a: "We offer both! We provide 100% fully outsourced managed IT for organizations without IT personnel, or 'Co-Managed IT' where we handle 24/7 NOC monitoring, ticket triage, and patching to free up your internal team for strategic business initiatives."
  },
  {
    q: "What makes your 15-minute SLA guarantee unique?",
    a: "Unlike generic ticketing systems where tickets sit in an unread queue, every submission at BlueRidge is immediately triaged by a qualified Tier 2/3 technician based in North America. If we miss our SLA window, we issue service credits."
  },
  {
    q: "Are we locked into multi-year inflexible contracts?",
    a: "No. We believe client retention is earned through exceptional service quality. We offer flexible 12-month agreements with standard 30-day performance review clauses."
  },
  {
    q: "How do you protect us against ransomware?",
    a: "We employ a defense-in-depth framework: AI-driven endpoint detection (EDR), DNS filtering, phishing simulations, multi-factor zero-trust access, and immutable air-gapped backups that attackers cannot delete or encrypt."
  }
];
