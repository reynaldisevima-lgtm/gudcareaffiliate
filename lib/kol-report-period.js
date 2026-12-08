const DAY = 86400000;
const calendarDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });
const longDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });
const wibTime = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
});
const isoDate = (date) => date.toISOString().slice(0, 10);
const utcTime = (date) => new Date(`${isoDate(date)}T00:00:00+07:00`).toISOString().slice(0, 19).replace('T', ' ');

function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^(?:19\d{2}|[2-9]\d{3})-\d{2}-\d{2}$/.test(value) || value > '9998-12-31') return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && isoDate(date) === value;
}

export function kolReportPeriod(period, date, now = new Date()) {
  const kind = period === 'month' ? 'month' : 'week';
  const anchor = isCalendarDate(date) ? date : calendarDate.format(now);
  const day = new Date(`${anchor}T00:00:00Z`);
  const mondayOffset = (day.getUTCDay() + 6) % 7;
  const start = kind === 'month'
    ? new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1))
    : new Date(day.getTime() - mondayOffset * DAY);
  const end = kind === 'month'
    ? new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1))
    : new Date(start.getTime() + 7 * DAY);
  const last = new Date(end.getTime() - DAY);

  return {
    kind, anchor, from: isoDate(start), to: isoDate(last),
    startUtc: utcTime(start), endUtc: utcTime(end),
    label: `${longDate.format(start)} – ${longDate.format(last)}`,
    previous: isoDate(new Date(start.getTime() - DAY)), next: isoDate(end),
    dates: Array.from({ length: (end - start) / DAY }, (_, offset) => isoDate(new Date(start.getTime() + offset * DAY))),
  };
}

const utcDate = (stamp) => new Date(stamp.replace(' ', 'T') + 'Z');
export const kolReportDay = (stamp) => calendarDate.format(utcDate(stamp));
export const formatKolReportTime = (stamp) => `${wibTime.format(utcDate(stamp))} WIB`;
