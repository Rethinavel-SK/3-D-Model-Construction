export interface ServiceItem {
  id: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  icon: string;
  features: string[];
  sla: string;
  badge?: string;
  image: string;
}

export interface MetricItem {
  value: string;
  label: string;
  desc: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  company: string;
  avatar: string;
  quote: string;
  rating: number;
}

export interface CaseStudyItem {
  id: string;
  title: string;
  client: string;
  industry: string;
  outcome: string;
  image: string;
  metrics: string[];
}
