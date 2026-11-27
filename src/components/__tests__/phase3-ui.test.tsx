import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModal } from '@/components/auth/AuthModal';
import { AirAwareDashboard } from '@/components/dashboard/AirAwareDashboard';
import { SavedLocationsPanel } from '@/components/locations/SavedLocationsPanel';
import { AlertsAndPreferencesPanel } from '@/components/notifications/AlertsAndPreferencesPanel';
import {
  demoChecklistActions,
  demoCommunityInitiatives,
  demoEducationNotes,
  demoLocations,
  demoRecommendations,
} from '@/lib/demo-data';

describe('Phase 3 UI components & journeys', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        airQualityProvider: 'open-meteo',
        openAqConfigured: false,
        geminiConfigured: false,
        geminiModel: 'gemini-2.5-flash',
        supabaseConfigured: true,
        supabaseServerWriteConfigured: false,
        resendConfigured: false,
        cronConfigured: false,
      }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('switches AuthModal between login, register, and password reset modes', () => {
    render(<AuthModal open onClose={vi.fn()} />);

    expect(screen.getByText('Sign in to AirAware')).toBeInTheDocument();
    fireEvent.click(screen.getByText(/need an account\? register/i));
    expect(screen.getByText('Create your AirAware account')).toBeInTheDocument();

    fireEvent.click(screen.getByText(/back to sign in/i));
    fireEvent.click(screen.getByText(/forgot password\?/i));
    expect(screen.getByText('Reset your password')).toBeInTheDocument();
  });

  it('renders SavedLocationsPanel for authenticated user and allows switching/deleting', () => {
    const onSelect = vi.fn();
    const onSetDefault = vi.fn();
    const onDelete = vi.fn();

    render(
      <SavedLocationsPanel
        isAuthenticated
        savedLocations={[
          {
            id: 'sl-1',
            locationId: 'loc-1',
            name: 'Gurugram, India',
            latitude: 28.4595,
            longitude: 77.0266,
            country: 'India',
            region: 'Haryana',
            label: null,
            isDefault: true,
            createdAt: '2026-11-27T10:00:00Z',
          },
        ]}
        isLoading={false}
        currentGeo={{
          name: 'New Delhi, India',
          latitude: 28.6139,
          longitude: 77.209,
        }}
        onSelectLocation={onSelect}
        onSaveCurrent={vi.fn()}
        onSetDefault={onSetDefault}
        onDelete={onDelete}
        isSaving={false}
        saveError={null}
        onOpenAuth={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByText('Gurugram, India'));
    expect(onSelect).toHaveBeenCalledWith({
      name: 'Gurugram, India',
      latitude: 28.4595,
      longitude: 77.0266,
    });

    fireEvent.click(screen.getByLabelText('Remove Gurugram, India'));
    expect(onDelete).toHaveBeenCalledWith('sl-1');
  });

  it('renders AlertsAndPreferencesPanel for authenticated user', () => {
    render(
      <AlertsAndPreferencesPanel
        isAuthenticated
        onOpenAuth={vi.fn()}
        profile={{
          id: 'u-1',
          displayName: 'Jaimini',
          email: 'user@example.com',
          preferredLocationId: null,
          preferredAqiStandard: 'CPCB NAQI (0–500)',
          notificationPreferences: { inApp: true, email: false, frequency: '6h' },
          activityPreferences: {
            activities: ['walking', 'commute'],
            sensitivityLevel: 'standard',
          },
        }}
        onSaveProfile={vi.fn()}
        profileSaving={false}
        currentGeo={{
          name: 'Gurugram, India',
          latitude: 28.4595,
          longitude: 77.0266,
        }}
        alerts={[]}
        onUpsertAlert={vi.fn()}
        onDeleteAlert={vi.fn()}
        onEvaluateAlerts={vi.fn()}
        alertSaving={false}
        alertEvaluating={false}
      />,
    );

    expect(screen.getByDisplayValue('Jaimini')).toBeInTheDocument();
    expect(screen.getByText(/save alert for gurugram, india/i)).toBeInTheDocument();
  });

  it('supports end-to-end dashboard navigation, demo mode switching, and modal flows', () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <AirAwareDashboard
          locations={demoLocations}
          recommendations={demoRecommendations}
          checklistActions={demoChecklistActions}
          initiatives={demoCommunityInitiatives}
          educationNotes={demoEducationNotes}
        />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Demo Mode' }));
    expect(
      screen.getByText('Environmental Intelligence · Explicit Demo Mode'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(
      screen.getByText(/sign in to customize preferences and aqi alerts/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /sign in \/ register/i }));
    expect(screen.getByText('Sign in to AirAware')).toBeInTheDocument();
  }, 15000);
});
