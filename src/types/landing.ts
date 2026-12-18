export type MoodKey =
  | 'base'
  | 'l_left'
  | 'l_right'
  | 'x_cross'
  | 'x_tongue'
  | 'x_shock'
  | 'x_laugh'
  | 'x_skeptic'
  | 'x_whistle'
  | 'x_smug'
  | 'x_dizzy'
  | 'g_grimace'
  | 'g_ouch'
  | 'g_squish';

export type BodyPartKey = 'kepala' | 'badan' | 'tangan' | 'kaki';

export type CharacterId = 'akasha' | 'akandra' | 'avindra';

export type WorkCategory = 'semua' | 'media-ajar' | 'eksperimen-web';

export interface ProjectCaseStudy {
  id: string;
  index: string;
  title: string;
  category: Exclude<WorkCategory, 'semua'>;
  categoryLabel: string;
  year: string;
  role: string;
  summary: string;
  outcomeMetric: string;
  featured?: boolean;
  context: string;
  solution: string;
  highlights: string[];
  accentColor: string;
  tools: string[];
  externalUrl?: string;
  externalLabel?: string;
}

export interface EditorialNote {
  id: string;
  index: string;
  title: string;
  date: string;
  readTime: string;
  topic: string;
  excerpt: string;
  paragraphs: string[];
  takeaway: string;
}

export interface CapabilityItem {
  index: string;
  title: string;
  description: string;
  deliverable: string;
}

export interface ProofMetric {
  value: string;
  label: string;
  context: string;
}
