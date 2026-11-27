'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import type {
  SaveLocationInput,
  UpsertAlertInput,
  UserPreferencesInput,
} from '@/lib/validation/phase3.schemas';
import type { AlertFrequency } from '@/services/alerts/alert-evaluator';
import type {
  ConversationSummary,
  NotificationRecord,
  SavedLocationRecord,
  UserProfileRecord,
} from '@/services/user/user-data.service';

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export function useSupabaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUser(data.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setLoading(false);
      void queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['saved-locations'] });
      void queryClient.invalidateQueries({ queryKey: ['user-alerts'] });
      void queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['user-conversations'] });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [queryClient]);

  const signOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    queryClient.removeQueries({ queryKey: ['user-profile'] });
    queryClient.removeQueries({ queryKey: ['saved-locations'] });
    queryClient.removeQueries({ queryKey: ['user-alerts'] });
    queryClient.removeQueries({ queryKey: ['user-notifications'] });
    queryClient.removeQueries({ queryKey: ['user-conversations'] });
  };

  return { user, loading, signOut };
}

export function useUserProfileQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['user-profile'],
    enabled,
    queryFn: () =>
      apiJson<{ profile: UserProfileRecord }>('/api/user/profile'),
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UserPreferencesInput) =>
      apiJson<{ profile: UserProfileRecord }>('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['user-profile'], data);
    },
  });
}

export function useSavedLocationsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['saved-locations'],
    enabled,
    queryFn: () =>
      apiJson<{ locations: SavedLocationRecord[] }>('/api/user/saved-locations'),
  });
}

export function useSaveLocationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveLocationInput) =>
      apiJson<{ locations: SavedLocationRecord[] }>(
        '/api/user/saved-locations',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(['saved-locations'], data);
    },
  });
}

export function useSetDefaultLocationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (savedLocationId: string) =>
      apiJson<{ locations: SavedLocationRecord[] }>(
        '/api/user/saved-locations',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ savedLocationId }),
        },
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(['saved-locations'], data);
    },
  });
}

export function useDeleteSavedLocationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiJson<{ locations: SavedLocationRecord[] }>(
        `/api/user/saved-locations?id=${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(['saved-locations'], data);
    },
  });
}

export interface UserAlertItem {
  id: string;
  userId: string;
  locationId: string;
  locationName: string;
  latitude: number;
  longitude: number;
  aqiStandard: string;
  threshold: number;
  frequency: AlertFrequency;
  enabled: boolean;
  notificationChannel: 'in_app' | 'email' | 'both';
  lastTriggeredAt: string | null;
}

export function useUserAlertsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['user-alerts'],
    enabled,
    queryFn: () => apiJson<{ alerts: UserAlertItem[] }>('/api/user/alerts'),
  });
}

export function useUpsertAlertMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertAlertInput) =>
      apiJson<{ alerts: UserAlertItem[] }>('/api/user/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['user-alerts'], data);
    },
  });
}

export function useDeleteAlertMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiJson<{ alerts: UserAlertItem[] }>(
        `/api/user/alerts?id=${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(['user-alerts'], data);
    },
  });
}

export function useEvaluateAlertsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiJson<{
        evaluated: number;
        triggered: number;
        details: Array<{
          locationName: string;
          triggered: boolean;
          reason: string;
        }>;
      }>('/api/user/alerts/evaluate', { method: 'POST' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['user-alerts'] });
    },
  });
}

export function useNotificationsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['user-notifications'],
    enabled,
    queryFn: () =>
      apiJson<{ notifications: NotificationRecord[] }>(
        '/api/user/notifications',
      ),
  });
}

export function useMarkNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { markAll: true } | { notificationId: string }) =>
      apiJson<{ notifications: NotificationRecord[] }>(
        '/api/user/notifications',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(['user-notifications'], data);
    },
  });
}

export function useConversationsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['user-conversations'],
    enabled,
    queryFn: () =>
      apiJson<{ conversations: ConversationSummary[] }>(
        '/api/user/conversations',
      ),
  });
}
