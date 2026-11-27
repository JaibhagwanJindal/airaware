export type AqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type PollutantStatus = 'Good' | 'Moderate' | 'Elevated' | 'High';

export type PollutantCode = 'PM2.5' | 'PM10' | 'NO₂' | 'SO₂' | 'CO' | 'O₃';

export interface PollutantReading {
  code: PollutantCode;
  name: string;
  value: number;
  unit: string;
  status: PollutantStatus;
  contextLabel: string;
  /** Normalized 0-100 percentage for the subtle visual bar indicator in demo UI */
  indicatorPercent: number;
}

export interface HourlyAqiPoint {
  time: string;
  aqi: number;
  pm25: number;
}

export interface AiDemoInsight {
  summary: string;
  drivers: string[];
  routineFocus: string;
  methodologyNote: string;
}

export interface DemoLocationSnapshot {
  id: string;
  name: string;
  regionLabel: string;
  seasonNote: string;
  aqi: number;
  aqiScale: string;
  updatedLabel: string;
  headline: string;
  description: string;
  trendSummary: string;
  pollutants: PollutantReading[];
  hourlyTrend: HourlyAqiPoint[];
  aiInsight: AiDemoInsight;
}

export type RecommendationCategory =
  | 'Outdoor Activities'
  | 'Indoor Protection'
  | 'Travel'
  | 'Home Environment';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface RecommendationItem {
  id: string;
  category: RecommendationCategory;
  title: string;
  description: string;
  whyItHelps: string;
  impactNote: string;
  priority: PriorityLevel;
}

export interface ChecklistAction {
  id: string;
  title: string;
  category: RecommendationCategory;
  estimatedTime: string;
  impactSummary: string;
}

export interface CommunityInitiative {
  id: string;
  title: string;
  scope: string;
  description: string;
  actionIdea: string;
  tag: string;
}

export interface EducationNote {
  id: string;
  title: string;
  summary: string;
  takeaway: string;
}

export type NavSectionId =
  | 'overview'
  | 'air-quality'
  | 'insights'
  | 'recommendations'
  | 'community'
  | 'settings';
