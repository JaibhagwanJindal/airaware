import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GET as statusGet } from '@/app/api/status/route';
import { HistoricalTrendPanel } from '@/components/charts/HistoricalTrendPanel';
import { AqiGauge } from '@/components/dashboard/AqiGauge';
import { AqiOverviewCard } from '@/components/dashboard/AqiOverviewCard';
import { PollutantGrid } from '@/components/dashboard/PollutantGrid';
import { enforceRateLimit } from '@/lib/api-helpers';
import type {
  AirQualitySeriesResult,
  NormalizedPollutant,
} from '@/services/air-quality/air-quality.types';

const SAMPLE_SERIES: AirQualitySeriesResult = {
  latitude: 28.61,
  longitude: 77.21,
  provider: 'Open-Meteo Air Quality (CAMS)',
  sourceType: 'historical',
  sourceAttribution: 'Open-Meteo',
  aqiStandard: 'Indicative CPCB NAQI (0–500)',
  fetchedAt: '2026-11-27T16:00Z',
  cached: false,
  stale: false,
  hourly: [
    {
      timestamp: '2026-11-27T14:00Z',
      timeLabel: '2 PM',
      aqi: 310,
      pm25: 135,
      pm10: 190,
      dataType: 'historical',
    },
    {
      timestamp: '2026-11-27T15:00Z',
      timeLabel: '3 PM',
      aqi: 340,
      pm25: 165,
      pm10: 210,
      dataType: 'historical',
    },
  ],
  daily: [
    {
      date: '2026-11-26',
      label: 'Nov 26',
      avgAqi: 290,
      maxAqi: 340,
      minAqi: 220,
      avgPm25: 120,
      sampleCount: 24,
    },
    {
      date: '2026-11-27',
      label: 'Nov 27',
      avgAqi: 325,
      maxAqi: 380,
      minAqi: 260,
      avgPm25: 150,
      sampleCount: 16,
    },
  ],
  comparison: {
    previousPeriodAvgAqi: 290,
    deltaAqi: 35,
    daysCovered: 2,
  },
  limitations: ['Modelled hourly estimates'],
};

describe('AqiGauge, AqiOverviewCard, PollutantGrid, and HistoricalTrendPanel', () => {
  it('renders AqiGauge with role="img" and accessible label for valid and unavailable AQI', () => {
    const { rerender } = render(
      <AqiGauge value={320} scaleLabel="Indicative CPCB NAQI (0–500)" />,
    );
    expect(screen.getByRole('img', { name: /AQI 320 \(Very Poor\)/i })).toBeInTheDocument();

    rerender(<AqiGauge value={null} scaleLabel="Indicative CPCB NAQI (0–500)" />);
    expect(screen.getByRole('img', { name: /AQI unavailable/i })).toBeInTheDocument();
  });

  it('renders AqiOverviewCard loading, live, and unavailable states', () => {
    const { rerender } = render(
      <AqiOverviewCard
        locationName="New Delhi, India"
        aqi={null}
        aqiCategory={null}
        aqiScale="Indicative CPCB NAQI (0–500)"
        headline="Loading"
        description="Loading"
        sourceLabel="Open-Meteo CAMS"
        sourceBadgeText="LOADING"
        timestampLabel="Awaiting"
        isLoading
      />,
    );
    expect(screen.getByText('LOADING')).toBeInTheDocument();

    rerender(
      <AqiOverviewCard
        locationName="New Delhi, India"
        aqi={389}
        aqiCategory="Very Poor"
        aqiScale="Indicative CPCB NAQI (0–500)"
        headline="Very Poor Air Quality"
        description="Primary pollutant is PM2.5"
        sourceLabel="Open-Meteo CAMS"
        sourceBadgeText="CAMS MODELLED"
        sourceBadgeTone="modelled"
        timestampLabel="Updated 10:00 PM"
        limitations={['Modelled estimate']}
      />,
    );
    expect(screen.getByText('Very Poor Air Quality')).toBeInTheDocument();
    expect(screen.getByText('CAMS MODELLED')).toBeInTheDocument();
  });

  it('renders PollutantGrid with unavailable and active pollutant values', () => {
    const pollutants: NormalizedPollutant[] = [
      {
        code: 'PM2.5',
        name: 'Fine Particulates',
        value: 195.2,
        unit: 'µg/m³',
        subIndex: 356,
        status: 'High',
        contextLabel: 'Fine breathable particulate matter',
        indicatorPercent: 71,
      },
      {
        code: 'SO₂',
        name: 'Sulfur Dioxide',
        value: null,
        unit: 'µg/m³',
        subIndex: null,
        status: 'Unavailable',
        contextLabel: 'Industrial & fuel sulfur gas',
        indicatorPercent: 0,
      },
    ];

    render(<PollutantGrid pollutants={pollutants} subtitle="CAMS Sub-Index" />);
    expect(screen.getByText('195.2')).toBeInTheDocument();
    expect(screen.getByText('Not available')).toBeInTheDocument();
  });

  it('renders HistoricalTrendPanel and switches tabs', () => {
    render(
      <HistoricalTrendPanel
        history={SAMPLE_SERIES}
        forecast={{ ...SAMPLE_SERIES, sourceType: 'forecast' }}
      />,
    );

    expect(screen.getByText('7-day AQI summary')).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab');
    fireEvent.click(tabs[1]);
    expect(screen.getByText('Recent 24-hour trend')).toBeInTheDocument();
  });
});

describe('API helpers and status route', () => {
  it('enforceRateLimit returns null within limit and 429 once exceeded', () => {
    const bucket = `test-bucket-${Date.now()}`;
    const req = new Request('http://localhost/api/test', {
      headers: { 'x-forwarded-for': '192.0.2.99' },
    });

    expect(enforceRateLimit(req, bucket, 2, 60_000)).toBeNull();
    expect(enforceRateLimit(req, bucket, 2, 60_000)).toBeNull();
    const blocked = enforceRateLimit(req, bucket, 2, 60_000);
    expect(blocked?.status).toBe(429);
  });

  it('GET /api/status returns integration readiness flags', async () => {
    const res = await statusGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { airQualityProvider: string };
    expect(body.airQualityProvider).toBeTruthy();
  });
});
