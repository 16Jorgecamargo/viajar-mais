export function validPeriod(from: string, to: string): { from?: string; to?: string } {
  const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
  const start = isDate(from) ? from : undefined;
  const end = isDate(to) ? to : undefined;
  if (start && end && end < start) return { from: start };
  return { from: start, to: end };
}
