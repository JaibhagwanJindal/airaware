import { describe, expect, it } from 'vitest';
import { normalizePollutantsAndAqi } from '../air-quality.normalizer';
import {
  calculateCpcbSubIndex,
  calculateOverallCpcbAqi,
  convertMicrogramsToMilligramsPerCubicMeter,
} from '../cpcb-aqi';

describe('CPCB NAQI calculator and unit conversions', () => {
  it('calculates exact breakpoint boundary sub-indices for PM2.5 and PM10', () => {
    expect(calculateCpcbSubIndex('PM2.5', 0)).toBe(0);
    expect(calculateCpcbSubIndex('PM2.5', 30)).toBe(50);
    expect(calculateCpcbSubIndex('PM2.5', 60)).toBe(100);
    expect(calculateCpcbSubIndex('PM2.5', 90)).toBe(200);
    expect(calculateCpcbSubIndex('PM2.5', 120)).toBe(300);
    expect(calculateCpcbSubIndex('PM2.5', 250)).toBe(400);
    expect(calculateCpcbSubIndex('PM2.5', 420)).toBe(500);

    expect(calculateCpcbSubIndex('PM10', 100)).toBe(100);
    expect(calculateCpcbSubIndex('PM10', 250)).toBe(200);
  });

  it('converts CO from µg/m³ to mg/m³ accurately and rejects invalid inputs', () => {
    expect(convertMicrogramsToMilligramsPerCubicMeter(1500)).toBe(1.5);
    expect(convertMicrogramsToMilligramsPerCubicMeter(0)).toBe(0);
    expect(convertMicrogramsToMilligramsPerCubicMeter(-10)).toBeNull();
    expect(convertMicrogramsToMilligramsPerCubicMeter(null)).toBeNull();
  });

  it('rejects negative or missing pollutant readings without converting them to zero', () => {
    expect(calculateCpcbSubIndex('NO₂', -5)).toBeNull();
    expect(calculateCpcbSubIndex('NO₂', null)).toBeNull();

    const { pollutants } = normalizePollutantsAndAqi({
      pm25: 50,
      pm10: null,
      no2: 30,
      so2: null,
      coMgPerM3: 1.0,
      o3: null,
    });

    const pm10 = pollutants.find((p) => p.code === 'PM10');
    expect(pm10?.value).toBeNull();
    expect(pm10?.status).toBe('Unavailable');
  });

  it('enforces the CPCB minimum data rule (3 pollutants including PM2.5 or PM10)', () => {
    const tooFew = calculateOverallCpcbAqi({
      'PM2.5': 80,
      'NO₂': 40,
    });
    expect(tooFew.meetsMinimumRule).toBe(false);
    expect(tooFew.aqi).toBeNull();

    const noParticulate = calculateOverallCpcbAqi({
      'NO₂': 45,
      'SO₂': 20,
      'O₃': 50,
    });
    expect(noParticulate.meetsMinimumRule).toBe(false);
    expect(noParticulate.aqi).toBeNull();

    const valid = calculateOverallCpcbAqi({
      'PM2.5': 185,
      PM10: 140,
      'NO₂': 52,
    });
    expect(valid.meetsMinimumRule).toBe(true);
    expect(valid.aqi).toBe(185);
    expect(valid.category).toBe('Moderate');
    expect(valid.prominentPollutant).toBe('PM2.5');
  });
});
