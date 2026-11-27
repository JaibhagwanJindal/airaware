'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Loader2, Play, Shield, Trash2 } from 'lucide-react';
import type { SelectedGeoLocation } from '@/hooks/useAirAwareData';
import type { UserAlertItem } from '@/hooks/useAuthAndUserData';
import {
  ALLOWED_ACTIVITIES,
  SENSITIVITY_LEVELS,
  type UpsertAlertInput,
  type UserPreferencesInput,
} from '@/lib/validation/phase3.schemas';
import { cn } from '@/lib/utils';
import type { AlertFrequency } from '@/services/alerts/alert-evaluator';
import type { UserProfileRecord } from '@/services/user/user-data.service';

interface AlertsAndPreferencesPanelProps {
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  profile: UserProfileRecord | null;
  onSaveProfile: (input: UserPreferencesInput) => Promise<unknown>;
  profileSaving: boolean;
  currentGeo: SelectedGeoLocation;
  alerts: readonly UserAlertItem[];
  onUpsertAlert: (input: UpsertAlertInput) => Promise<unknown>;
  onDeleteAlert: (id: string) => Promise<unknown>;
  onEvaluateAlerts: () => Promise<{
    evaluated: number;
    triggered: number;
    details: Array<{ locationName: string; triggered: boolean; reason: string }>;
  }>;
  alertSaving: boolean;
  alertEvaluating: boolean;
}

const ACTIVITY_LABELS: Record<(typeof ALLOWED_ACTIVITIES)[number], string> = {
  walking: 'Daily walking',
  running: 'Outdoor running',
  commute: 'Commuting',
  children_outdoor: 'Children outdoor play',
  elderly_care: 'Older adults care',
  indoor_fitness: 'Indoor exercise',
};

const SENSITIVITY_LABELS: Record<
  (typeof SENSITIVITY_LEVELS)[number],
  string
> = {
  standard: 'Standard household routine',
  sensitive: 'Prefer extra caution for sensitive groups',
  respiratory_precaution: 'High sensitivity / conservative outdoor threshold',
};

export function AlertsAndPreferencesPanel({
  isAuthenticated,
  onOpenAuth,
  profile,
  onSaveProfile,
  profileSaving,
  currentGeo,
  alerts,
  onUpsertAlert,
  onDeleteAlert,
  onEvaluateAlerts,
  alertSaving,
  alertEvaluating,
}: AlertsAndPreferencesPanelProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [activities, setActivities] = useState<string[]>(
    profile?.activityPreferences.activities ?? ['walking', 'commute'],
  );
  const [sensitivityLevel, setSensitivityLevel] = useState<
    (typeof SENSITIVITY_LEVELS)[number]
  >(profile?.activityPreferences.sensitivityLevel ?? 'standard');
  const [inAppNotif, setInAppNotif] = useState(
    profile?.notificationPreferences.inApp ?? true,
  );
  const [emailNotif, setEmailNotif] = useState(
    profile?.notificationPreferences.email ?? false,
  );
  const [notifFrequency, setNotifFrequency] = useState<AlertFrequency>(
    profile?.notificationPreferences.frequency ?? '6h',
  );
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const [threshold, setThreshold] = useState(200);
  const [alertFrequency, setAlertFrequency] = useState<AlertFrequency>('6h');
  const [channel, setChannel] = useState<'in_app' | 'email' | 'both'>('in_app');
  const [alertStatusMsg, setAlertStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setActivities(profile.activityPreferences.activities);
    setSensitivityLevel(profile.activityPreferences.sensitivityLevel);
    setInAppNotif(profile.notificationPreferences.inApp);
    setEmailNotif(profile.notificationPreferences.email);
    setNotifFrequency(profile.notificationPreferences.frequency);
  }, [profile]);

  if (!isAuthenticated) {
    return (
      <section className="rounded-2xl border border-[#e6ece7] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              Personalization &amp; Alerts
            </span>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
              Sign in to customize preferences and AQI alerts
            </h2>
            <p className="mt-1 max-w-xl text-[12.5px] text-[#6b7a74]">
              Authenticated accounts unlock saved activity preferences, threshold notifications
              (e.g., notify when AQI exceeds 200), and persistent AI conversations.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="rounded-xl bg-[#205d49] px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#174636]"
          >
            Sign in / Register
          </button>
        </div>
      </section>
    );
  }

  const toggleActivity = (act: string) => {
    setActivities((prev) => {
      if (prev.includes(act)) {
        return prev.length > 1 ? prev.filter((a) => a !== act) : prev;
      }
      return [...prev, act];
    });
  };

  const handleSavePreferences = async () => {
    setProfileNotice(null);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || 'AirAware Member',
        preferredAqiStandard: 'CPCB NAQI (0–500)',
        preferredLocationId: profile?.preferredLocationId ?? null,
        notificationPreferences: {
          inApp: inAppNotif,
          email: emailNotif,
          frequency: notifFrequency,
        },
        activityPreferences: {
          activities: activities as Array<(typeof ALLOWED_ACTIVITIES)[number]>,
          sensitivityLevel,
        },
      });
      setProfileNotice('Preferences saved.');
    } catch (err) {
      setProfileNotice(
        err instanceof Error ? err.message : 'Unable to save preferences.',
      );
    }
  };

  const handleSaveAlert = async () => {
    setAlertStatusMsg(null);
    try {
      await onUpsertAlert({
        locationName: currentGeo.name,
        latitude: currentGeo.latitude,
        longitude: currentGeo.longitude,
        aqiStandard: 'CPCB NAQI (0–500)',
        threshold,
        frequency: alertFrequency,
        enabled: true,
        notificationChannel: channel,
      });
      setAlertStatusMsg(`Alert saved for ${currentGeo.name} at AQI ≥ ${threshold}.`);
    } catch (err) {
      setAlertStatusMsg(
        err instanceof Error ? err.message : 'Unable to save alert rule.',
      );
    }
  };

  const handleEvaluate = async () => {
    setAlertStatusMsg(null);
    try {
      const res = await onEvaluateAlerts();
      const summary = res.details
        .map((d) => `${d.locationName}: ${d.reason}`)
        .join(' | ');
      setAlertStatusMsg(
        `Evaluated ${res.evaluated} alert(s), triggered ${res.triggered}. ${summary}`,
      );
    } catch (err) {
      setAlertStatusMsg(
        err instanceof Error ? err.message : 'Alert evaluation failed.',
      );
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Preferences card */}
      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#2e765d]">
          <Shield size={13} />
          <span>Profile &amp; Routine Preferences</span>
        </div>
        <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
          Personalize guidance
        </h2>

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="pref-display-name"
              className="block text-[11.5px] font-semibold text-[#33463f]"
            >
              Display name
            </label>
            <input
              id="pref-display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#dce6de] px-3 py-2 text-[13px] text-[#1d302e] outline-none focus:border-[#2e765d]"
            />
          </div>

          <div>
            <span className="block text-[11.5px] font-semibold text-[#33463f]">
              Activity interests
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ALLOWED_ACTIVITIES.map((act) => {
                const selected = activities.includes(act);
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => toggleActivity(act)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-[11.5px] transition-colors',
                      selected
                        ? 'border-[#205d49] bg-[#eaf4ee] font-semibold text-[#1d5643]'
                        : 'border-[#e3eae5] bg-white text-[#5e6e67]',
                    )}
                  >
                    {ACTIVITY_LABELS[act]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="pref-sensitivity"
              className="block text-[11.5px] font-semibold text-[#33463f]"
            >
              Sensitivity preference (non-medical)
            </label>
            <select
              id="pref-sensitivity"
              value={sensitivityLevel}
              onChange={(e) =>
                setSensitivityLevel(
                  e.target.value as (typeof SENSITIVITY_LEVELS)[number],
                )
              }
              className="mt-1 w-full rounded-xl border border-[#dce6de] bg-white px-3 py-2 text-[12.5px] text-[#1d302e] outline-none focus:border-[#2e765d]"
            >
              {SENSITIVITY_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {SENSITIVITY_LABELS[level]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#42524c]">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={inAppNotif}
                onChange={(e) => setInAppNotif(e.target.checked)}
                className="accent-[#205d49]"
              />
              <span>In-app notifications</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={emailNotif}
                onChange={(e) => setEmailNotif(e.target.checked)}
                className="accent-[#205d49]"
              />
              <span>Email alerts (when Resend configured)</span>
            </label>
          </div>

          {profileNotice && (
            <div className="flex items-center gap-1.5 rounded-xl bg-[#eef7f1] px-3 py-2 text-[12px] text-[#1f5e47]">
              <CheckCircle2 size={14} />
              <span>{profileNotice}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleSavePreferences()}
            disabled={profileSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#205d49] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#174636] disabled:opacity-60"
          >
            {profileSaving && <Loader2 size={14} className="animate-spin" />}
            <span>Save preferences</span>
          </button>
        </div>
      </section>

      {/* Alert configuration card */}
      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#2e765d]">
              <Bell size={13} />
              <span>AQI Threshold Alerts</span>
            </div>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
              Alert rules ({currentGeo.name.split(',')[0]})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void handleEvaluate()}
            disabled={alertEvaluating || alerts.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#205d49] px-3 py-1.5 text-[11.5px] font-semibold text-[#205d49] hover:bg-[#eaf4ee] disabled:opacity-50"
          >
            {alertEvaluating ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Play size={13} />
            )}
            <span>Check alerts now</span>
          </button>
        </div>

        <div className="mt-4 space-y-3 rounded-xl border border-[#ebf0ec] bg-[#fafcfa] p-4">
          <div className="flex items-center justify-between text-[12px]">
            <label htmlFor="alert-threshold" className="font-semibold text-[#33463f]">
              Notify when CPCB AQI reaches
            </label>
            <strong className="font-[Manrope,sans-serif] text-[16px] text-[#205d49]">
              {threshold}
            </strong>
          </div>
          <input
            id="alert-threshold"
            type="range"
            min={50}
            max={450}
            step={25}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full accent-[#205d49]"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="alert-frequency"
                className="block text-[11px] font-semibold text-[#42524c]"
              >
                Cooldown window
              </label>
              <select
                id="alert-frequency"
                value={alertFrequency}
                onChange={(e) =>
                  setAlertFrequency(e.target.value as AlertFrequency)
                }
                className="mt-1 w-full rounded-lg border border-[#dce6de] bg-white px-2.5 py-1.5 text-[12px]"
              >
                <option value="1h">Every 1 hour</option>
                <option value="6h">Every 6 hours</option>
                <option value="24h">Once per 24 hours</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="alert-channel"
                className="block text-[11px] font-semibold text-[#42524c]"
              >
                Delivery channel
              </label>
              <select
                id="alert-channel"
                value={channel}
                onChange={(e) =>
                  setChannel(e.target.value as 'in_app' | 'email' | 'both')
                }
                className="mt-1 w-full rounded-lg border border-[#dce6de] bg-white px-2.5 py-1.5 text-[12px]"
              >
                <option value="in_app">In-app only</option>
                <option value="email">Email only</option>
                <option value="both">In-app + Email</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSaveAlert()}
            disabled={alertSaving}
            className="w-full rounded-xl bg-[#205d49] py-2 text-[12px] font-semibold text-white hover:bg-[#174636] disabled:opacity-60"
          >
            {alertSaving
              ? 'Saving alert…'
              : `Save alert for ${currentGeo.name}`}
          </button>
        </div>

        {alertStatusMsg && (
          <p className="mt-3 rounded-xl border border-[#dceae0] bg-[#f4faf6] p-2.5 text-[11.5px] text-[#1f5e47]">
            {alertStatusMsg}
          </p>
        )}

        <div className="mt-4 space-y-2">
          {alerts.length === 0 ? (
            <p className="text-[12px] text-[#7b8985]">
              No active AQI alerts configured yet.
            </p>
          ) : (
            alerts.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#e8eeea] p-3 text-[12px]"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold text-[#1d302e]">
                    {rule.locationName} · AQI ≥ {rule.threshold}
                  </div>
                  <div className="text-[11px] text-[#7c8a84]">
                    {rule.frequency} cooldown · {rule.notificationChannel.replace('_', '-')} ·{' '}
                    {rule.lastTriggeredAt
                      ? `Last triggered ${new Date(rule.lastTriggeredAt).toLocaleDateString()}`
                      : 'Not triggered yet'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteAlert(rule.id)}
                  aria-label={`Delete alert for ${rule.locationName}`}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#84918c] hover:bg-[#fdf2f0] hover:text-[#b03c32]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
