import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InlineAskAi } from '@/components/dashboard/InlineAskAi';
import { WhatShouldIDoGrid } from '@/components/dashboard/WhatShouldIDoGrid';
import { WhatThisMeansCard } from '@/components/dashboard/WhatThisMeansCard';
import { AppHeader, QUICK_LOCATIONS } from '@/components/layout/AppHeader';
import type { VerifiedReadingContext } from '@/services/ai/ai-prompts';

const SAMPLE_CONTEXT: VerifiedReadingContext = {
  locationName: 'New Delhi, India',
  latitude: 28.6139,
  longitude: 77.209,
  aqi: 342,
  aqiCategory: 'Very Poor',
  aqiStandard: 'Indicative CPCB NAQI (0–500)',
  prominentPollutant: 'PM2.5',
  pollutants: [
    {
      code: 'PM2.5',
      name: 'Fine Particulates',
      value: 175.4,
      unit: 'µg/m³',
      status: 'High',
    },
  ],
  measuredAt: '2026-11-27T16:00Z',
  fetchedAt: '2026-11-27T16:05Z',
  provider: 'Open-Meteo Air Quality (CAMS)',
  sourceType: 'modelled',
  limitations: ['Modelled grid estimate'],
};

describe('Simplified AirAware UI components', () => {
  it('AppHeader toggles location popover, closes on Escape, and updates aria-pressed on mode switch', () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const onChangeDataMode = vi.fn();
    const onSelectLocation = vi.fn();

    render(
      <QueryClientProvider client={client}>
        <AppHeader
          selectedLocation={QUICK_LOCATIONS[0]}
          onSelectLocation={onSelectLocation}
          dataMode="live"
          onChangeDataMode={onChangeDataMode}
          onRefresh={vi.fn()}
          isRefreshing={false}
        />
      </QueryClientProvider>,
    );

    const locButton = screen.getByRole('button', {
      name: /selected location: new delhi, india/i,
    });
    expect(locButton).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(locButton);
    expect(locButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Search city')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(locButton).toHaveAttribute('aria-expanded', 'false');

    const liveBtn = screen.getByRole('button', { name: 'Live' });
    const demoBtn = screen.getByRole('button', { name: 'Demo' });
    expect(liveBtn).toHaveAttribute('aria-pressed', 'true');
    expect(demoBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(demoBtn);
    expect(onChangeDataMode).toHaveBeenCalledWith('demo');
  });

  it('WhatThisMeansCard renders appropriate CPCB guidance across AQI bands and triggers AI Refresh', () => {
    const onRefreshAi = vi.fn();
    const { rerender } = render(
      <WhatThisMeansCard
        aqi={45}
        category="Good"
        dominantPollutant="PM2.5"
        locationName="Bengaluru, India"
        isLive
      />,
    );
    expect(screen.getByText(/minimal health impact/i)).toBeInTheDocument();

    rerender(
      <WhatThisMeansCard
        aqi={420}
        category="Severe"
        dominantPollutant="PM2.5"
        locationName="New Delhi, India"
        onRefreshAi={onRefreshAi}
        isLive
      />,
    );
    expect(screen.getByText(/severe category/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /ai refresh/i }));
    expect(onRefreshAi).toHaveBeenCalledTimes(1);
  });

  it('WhatShouldIDoGrid toggles aria-pressed and tracks completed precautions', () => {
    render(<WhatShouldIDoGrid aqi={310} aqiCategory="Very Poor" />);

    const buttons = screen.getAllByRole('button', { name: 'Mark as done' });
    expect(buttons).toHaveLength(4);
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(buttons[0]);
    expect(screen.getByRole('button', { name: 'Done today' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(/1 of 4 precautions completed/i)).toBeInTheDocument();
  });

  it('InlineAskAi submits a question, displays grounded answer, and handles errors cleanly', async () => {
    const onAsk = vi
      .fn()
      .mockResolvedValueOnce({
        answer: 'Avoid outdoor running while AQI is 342.',
        actionableTips: ['PM2.5 is 175.4 µg/m³ (High)'],
        cautions: ['Use an N95 respirator outdoors'],
        model: 'gemini-3-flash-preview',
      })
      .mockRejectedValueOnce(new Error('Upstream timeout'));

    render(<InlineAskAi reading={SAMPLE_CONTEXT} onAsk={onAsk} isLive />);

    const input = screen.getByLabelText('Ask about local air quality');
    fireEvent.change(input, { target: { value: 'Can I jog now?' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(
        screen.getByText('Avoid outdoor running while AQI is 342.'),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText('PM2.5 is 175.4 µg/m³ (High)'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/use an n95 respirator outdoors/i),
    ).toBeInTheDocument();

    // Quick chip triggers error state cleanly
    fireEvent.click(
      screen.getByRole('button', { name: 'What mask works best for PM2.5?' }),
    );
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Upstream timeout');
    });
  });
});
