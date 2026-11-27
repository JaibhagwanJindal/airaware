/**
 * Safe browser localStorage JSON helpers that degrade gracefully in SSR,
 * private browsing, or restricted test environments.
 */

export function readLocalJson<T>(
  key: string,
  validate?: (value: unknown) => value is T,
): T | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage?.getItem) {
      return null;
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (validate && !validate(parsed)) {
      return null;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

export function writeLocalJson(key: string, value: unknown): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage?.setItem) {
      return false;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
