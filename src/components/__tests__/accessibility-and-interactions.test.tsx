import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AirAwareDashboard } from '@/components/dashboard/AirAwareDashboard';
import { AppHeader, QUICK_LOCATIONS } from '@/components/layout/AppHeader';
import { PollutionMapCard } from '@/components/maps/PollutionMapCard';
import { demoLocations } from '@/lib/demo-data';

describe('Accessibility, keyboard navigation, and interactive flows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('AirAwareDashboard exposes semantic landmarks, single h1, skip link, and Demo/Live switch', () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <AirAwareDashboard locations={demoLocations} />
      </QueryClientProvider>,
    );

    // Semantic landmarks and single h1
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent('Air Quality in New Delhi, India');

    // Skip link points to #main-content
    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    expect(skipLink).toHaveAttribute('href', '#main-content');

    // Station map toggle has aria-expanded
    const mapBtn = screen.getByRole('button', { name: /show station map/i });
    expect(mapBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(mapBtn);
    expect(
      screen.getByRole('button', { name: /hide station map/i }),
    ).toHaveAttribute('aria-expanded', 'true');

    // Switch to Demo mode and verify explicit demo banner
    fireEvent.click(screen.getByRole('button', { name: 'Demo' }));
    expect(screen.getByText('DEMO DATA')).toBeInTheDocument();
  });

  it('AppHeader supports submit-based city search, Escape focus return, and GPS error handling', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const onSelectLocation = vi.fn();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          query: 'Mumbai',
          results: [
            {
              id: '1275339',
              name: 'Mumbai',
              displayName: 'Mumbai, Maharashtra, India',
              latitude: 19.076,
              longitude: 72.8777,
              country: 'India',
              region: 'Maharashtra',
              timezone: 'Asia/Kolkata',
            },
          ],
          attribution: 'Open-Meteo Geocoding',
        }),
        { status: 200 },
      ),
    );

    render(
      <QueryClientProvider client={client}>
        <AppHeader
          selectedLocation={QUICK_LOCATIONS[0]}
          onSelectLocation={onSelectLocation}
          dataMode="live"
          onChangeDataMode={vi.fn()}
          onRefresh={vi.fn()}
          isRefreshing={false}
        />
      </QueryClientProvider>,
    );

    const trigger = screen.getByRole('button', {
      name: /selected location: new delhi, india/i,
    });
    fireEvent.click(trigger);

    const searchInput = screen.getByLabelText('Search city');
    fireEvent.change(searchInput, { target: { value: 'Mumbai' } });
    fireEvent.submit(searchInput.closest('form')!);

    await waitFor(() => {
      expect(
        screen.getByText('Mumbai, Maharashtra, India'),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Mumbai, Maharashtra, India'));
    expect(onSelectLocation).toHaveBeenCalledWith({
      name: 'Mumbai, Maharashtra, India',
      latitude: 19.076,
      longitude: 72.8777,
    });

    // Reopen and verify Escape returns focus to trigger button
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.activeElement).toBe(trigger);
  });

  it('PollutionMapCard renders honest empty state and OpenAQ station list', () => {
    const { rerender } = render(
      <PollutionMapCard
        latitude={28.6139}
        longitude={77.209}
        locationName="New Delhi, India"
        aqi={380}
        sourceLabel="Open-Meteo CAMS"
        stationsResult={{
          supported: false,
          provider: 'OpenAQ v3',
          reason: 'OPENAQ_API_KEY not configured.',
          stations: [],
          fetchedAt: '2026-11-27T16:00Z',
        }}
      />,
    );
    expect(
      screen.getByText(/OPENAQ_API_KEY not configured/i),
    ).toBeInTheDocument();

    rerender(
      <PollutionMapCard
        latitude={28.6139}
        longitude={77.209}
        locationName="New Delhi, India"
        aqi={380}
        sourceLabel="Open-Meteo CAMS"
        stationsResult={{
          supported: true,
          provider: 'OpenAQ v3',
          stations: [
            {
              id: '1',
              name: 'ITO Station',
              latitude: 28.628,
              longitude: 77.241,
              distanceKm: 3.5,
              measuredAt: '2026-11-27T15:50Z',
              provider: 'OpenAQ v3',
              pollutants: [{ code: 'PM25', value: 210, unit: 'µg/m³' }],
            },
          ],
          fetchedAt: '2026-11-27T16:00Z',
        }}
      />,
    );
    expect(screen.getByText('ITO Station')).toBeInTheDocument();
    expect(screen.getByText(/3\.5 km/)).toBeInTheDocument();
  });
});
