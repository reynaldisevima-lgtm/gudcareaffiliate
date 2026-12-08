export function trendScale(buckets) {
  const max = Math.max(0, ...buckets.map((bucket) => bucket.count));
  const raw = Math.max(1, max / 4);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find((value) => value * magnitude >= raw) * magnitude;
  const intervals = Math.max(1, Math.ceil(max / step));
  return { top: intervals * step, ticks: Array.from({ length: intervals + 1 }, (_, i) => i * step) };
}

const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const trendDate = (iso) => shortDate.format(new Date(iso + 'T00:00:00Z'));
