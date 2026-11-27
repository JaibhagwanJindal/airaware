import { describe, expect, it } from 'vitest';
import {
  AQI_SCALE_BANDS,
  calculateChecklistProgress,
  filterRecommendationsByCategory,
  getAqiCategoryMeta,
} from './aqi-utils';
import {
  RECOMMENDATION_CATEGORIES,
  demoChecklistActions,
  demoLocations,
  demoRecommendations,
  validateDemoDataset,
} from './demo-data';

describe('AQI category mapping', () => {
  it('maps boundary values accurately across all 6 AQI categories', () => {
    expect(getAqiCategoryMeta(0).category).toBe('Good');
    expect(getAqiCategoryMeta(50).category).toBe('Good');
    expect(getAqiCategoryMeta(51).category).toBe('Satisfactory');
    expect(getAqiCategoryMeta(100).category).toBe('Satisfactory');
    expect(getAqiCategoryMeta(101).category).toBe('Moderate');
    expect(getAqiCategoryMeta(200).category).toBe('Moderate');
    expect(getAqiCategoryMeta(201).category).toBe('Poor');
    expect(getAqiCategoryMeta(300).category).toBe('Poor');
    expect(getAqiCategoryMeta(301).category).toBe('Very Poor');
    expect(getAqiCategoryMeta(400).category).toBe('Very Poor');
    expect(getAqiCategoryMeta(401).category).toBe('Severe');
    expect(getAqiCategoryMeta(500).category).toBe('Severe');
  });

  it('clamps out-of-range AQI values safely', () => {
    expect(getAqiCategoryMeta(-15).category).toBe('Good');
    expect(getAqiCategoryMeta(750).category).toBe('Severe');
  });

  it('defines 6 contiguous AQI scale bands from 0 to 500', () => {
    expect(AQI_SCALE_BANDS).toHaveLength(6);
    expect(AQI_SCALE_BANDS[0].min).toBe(0);
    expect(AQI_SCALE_BANDS[AQI_SCALE_BANDS.length - 1].max).toBe(500);
  });
});

describe('Demo data integrity', () => {
  it('passes Zod schema validation for all demo locations', () => {
    expect(validateDemoDataset()).toBe(true);
  });

  it('explicitly labels every location snapshot as demo data', () => {
    for (const loc of demoLocations) {
      expect(loc.updatedLabel.toLowerCase()).toContain('demo');
      expect(loc.aqiScale.toLowerCase()).toContain('demo');
    }
  });

  it('includes all 6 required pollutants with non-negative values and units', () => {
    const requiredCodes = ['PM2.5', 'PM10', 'NO₂', 'SO₂', 'CO', 'O₃'];
    for (const loc of demoLocations) {
      expect(loc.pollutants.map((p) => p.code)).toEqual(requiredCodes);
      expect(
        loc.pollutants.every((p) => p.value >= 0 && p.unit.trim().length > 0),
      ).toBe(true);
    }
  });
});

describe('Recommendations and checklist logic', () => {
  it('covers all four recommendation categories', () => {
    const categories = new Set(demoRecommendations.map((item) => item.category));
    expect(categories).toEqual(new Set(RECOMMENDATION_CATEGORIES));
  });

  it('filters recommendations by category or returns all when All is selected', () => {
    expect(filterRecommendationsByCategory(demoRecommendations, 'All')).toHaveLength(
      demoRecommendations.length,
    );
    const travelItems = filterRecommendationsByCategory(
      demoRecommendations,
      'Travel',
    );
    expect(travelItems.length).toBeGreaterThan(0);
    expect(travelItems.every((item) => item.category === 'Travel')).toBe(true);
  });

  it('calculates checklist completion count and percentage accurately', () => {
    expect(calculateChecklistProgress(demoChecklistActions, [])).toEqual({
      completedCount: 0,
      totalCount: demoChecklistActions.length,
      percentage: 0,
    });

    const twoDone = demoChecklistActions.slice(0, 2).map((a) => a.id);
    expect(calculateChecklistProgress(demoChecklistActions, [...twoDone, 'invalid-id'])).toEqual({
      completedCount: 2,
      totalCount: demoChecklistActions.length,
      percentage: Math.round((2 / demoChecklistActions.length) * 100),
    });
  });
});
