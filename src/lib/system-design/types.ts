export type SdSection = {
  id: string;
  title: string;
  lead: string;
  bullets: string[];
  example?: string;
};

export type SdDay = {
  slug: string;
  week: number;
  day: number;
  title: string;
  summary: string;
  ready: boolean;
  outcome?: string;
  sections?: SdSection[];
  checkpoints?: string[];
  interviewQs?: string[];
};

export type SdWeek = {
  id: number;
  title: string;
  focus: string;
  outcome: string;
  days: SdDay[];
};
