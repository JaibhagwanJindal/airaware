interface CacheEntry<T> {
  value: T;
  fetchedAtMs: number;
  freshUntilMs: number;
  staleUntilMs: number;
}

export interface CacheLookupResult<T> {
  value: T;
  fetchedAt: string;
  stale: boolean;
}

export class AirQualityCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();

  buildKey(
    provider: string,
    kind: string,
    latitude: number,
    longitude: number,
    extra = '',
  ): string {
    const latKey = latitude.toFixed(3);
    const lonKey = longitude.toFixed(3);
    return `${provider}:${kind}:${latKey}:${lonKey}:${extra}`;
  }

  get<T>(key: string, now = Date.now()): CacheLookupResult<T> | null {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;

    if (now > entry.staleUntilMs) {
      this.store.delete(key);
      return null;
    }

    return {
      value: entry.value,
      fetchedAt: new Date(entry.fetchedAtMs).toISOString(),
      stale: now > entry.freshUntilMs,
    };
  }

  set<T>(
    key: string,
    value: T,
    freshTtlMs: number,
    staleGraceMs = freshTtlMs * 3,
    now = Date.now(),
  ): void {
    this.store.set(key, {
      value,
      fetchedAtMs: now,
      freshUntilMs: now + freshTtlMs,
      staleUntilMs: now + freshTtlMs + staleGraceMs,
    });
  }

  clear(): void {
    this.store.clear();
  }
}

export const airQualityCache = new AirQualityCache();
