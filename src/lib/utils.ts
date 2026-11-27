export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function formatPollutantValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
