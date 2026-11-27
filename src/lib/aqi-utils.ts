import type {
  AqiCategory,
  ChecklistAction,
  RecommendationCategory,
  RecommendationItem,
} from '@/types/air-quality';

export interface AqiCategoryMeta {
  category: AqiCategory;
  rangeLabel: string;
  min: number;
  max: number;
  healthStatus: string;
  guidance: string;
  color: string;
  bgTint: string;
  borderTint: string;
}

export const AQI_SCALE_BANDS: readonly AqiCategoryMeta[] = [
  {
    category: 'Good',
    rangeLabel: '0–50',
    min: 0,
    max: 50,
    healthStatus: 'Favorable air quality',
    guidance: 'Typical conditions for regular outdoor routines and natural ventilation.',
    color: '#1f7a5a',
    bgTint: '#eaf6f0',
    borderTint: '#cde6d8',
  },
  {
    category: 'Satisfactory',
    rangeLabel: '51–100',
    min: 51,
    max: 100,
    healthStatus: 'Acceptable for most people',
    guidance: 'Generally comfortable; unusually sensitive individuals can monitor comfort.',
    color: '#4e8f5b',
    bgTint: '#eff7ef',
    borderTint: '#d5e9d6',
  },
  {
    category: 'Moderate',
    rangeLabel: '101–200',
    min: 101,
    max: 200,
    healthStatus: 'Noticeable for sensitive groups',
    guidance: 'Sensitive individuals may prefer lighter outdoor exertion if conditions rise.',
    color: '#b98229',
    bgTint: '#fdf6e7',
    borderTint: '#f0dfba',
  },
  {
    category: 'Poor',
    rangeLabel: '201–300',
    min: 201,
    max: 300,
    healthStatus: 'Reduce prolonged outdoor exertion',
    guidance: 'Shift intense exercise indoors and keep indoor particle sources low.',
    color: '#d46c3b',
    bgTint: '#fff2ea',
    borderTint: '#f3d4c2',
  },
  {
    category: 'Very Poor',
    rangeLabel: '301–400',
    min: 301,
    max: 400,
    healthStatus: 'Prefer cleaner indoor spaces',
    guidance: 'Limit prolonged outdoor exposure and prioritize filtered indoor rooms.',
    color: '#bf473b',
    bgTint: '#fdecea',
    borderTint: '#efc9c5',
  },
  {
    category: 'Severe',
    rangeLabel: '401–500',
    min: 401,
    max: 500,
    healthStatus: 'Minimize outdoor exposure',
    guidance: 'Keep outdoor trips brief and essential; focus on indoor air protection.',
    color: '#8c2b3d',
    bgTint: '#f8e6ea',
    borderTint: '#e6c1c9',
  },
] as const;

export function getAqiCategoryMeta(aqi: number): AqiCategoryMeta {
  const clamped = Math.max(0, Math.min(500, Math.round(aqi)));
  const found = AQI_SCALE_BANDS.find(
    (band) => clamped >= band.min && clamped <= band.max,
  );
  return found ?? AQI_SCALE_BANDS[AQI_SCALE_BANDS.length - 1];
}

export function filterRecommendationsByCategory(
  items: readonly RecommendationItem[],
  category: 'All' | RecommendationCategory,
): RecommendationItem[] {
  if (category === 'All') {
    return [...items];
  }
  return items.filter((item) => item.category === category);
}

export interface ChecklistProgress {
  completedCount: number;
  totalCount: number;
  percentage: number;
}

export function calculateChecklistProgress(
  actions: readonly ChecklistAction[],
  completedIds: readonly string[],
): ChecklistProgress {
  const totalCount = actions.length;
  if (totalCount === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
  const validIds = new Set(actions.map((action) => action.id));
  const completedSet = new Set(completedIds.filter((id) => validIds.has(id)));
  const completedCount = completedSet.size;
  const percentage = Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percentage };
}
