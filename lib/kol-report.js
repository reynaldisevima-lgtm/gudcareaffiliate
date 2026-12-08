import { brandScope } from '@/lib/auth';
import { db } from '@/lib/db';
import { COLLABORATION_STATUSES } from '@/lib/kol-collaboration';
import { kolReportDay, kolReportPeriod } from '@/lib/kol-report-period';

export const KOL_REPORT_PATH = '/dashboard/kol/laporan';
export const KOL_REPORT_EXPORT = '/api/kol/laporan';
export const KOL_REPORT_SOURCES = {
  dashboard: { label: 'Dashboard', color: '#475569' },
  link: { label: 'Link tim', color: '#BE123C' },
};
export const kolReportMetrics = ({ rows, byLink, statuses }) => [
  ['KOL dicatat', rows.length],
  ['Dari link tim', byLink],
  ['Deal', statuses.agreed.count],
  ['Tidak deal', statuses.declined.count],
];

export async function readKolReport(user, params) {
  const period = kolReportPeriod(params.period, params.date);
  const scope = brandScope(user);
  const brands = await db.all(`SELECT b.id, b.name FROM brands b WHERE ${scope.sql} ORDER BY b.name`, ...scope.args);
  const selected = brands.find((b) => String(b.id) === params.brand);
  if (params.brand && !selected) return null;

  const rows = await db.all(
    `SELECT k.id, k.name, k.phone, k.created_at, b.name AS brand_name,
            CASE WHEN k.kol_intake_request_id IS NULL THEN 'Dashboard' ELSE 'Link tim' END AS source,
            COALESCE(c.status, CASE WHEN k.is_prospect THEN 'prospect' ELSE 'unknown' END) AS status,
            COALESCE(NULLIF(c.platform, ''), NULLIF(NULLIF(k.socials, '')::jsonb->0->>'platform', ''), '') AS platform,
            c.rate_card_amount, c.agreed_amount, c.sow, c.notes
     FROM kols k JOIN brands b ON b.id=k.brand_id
     LEFT JOIN LATERAL (
       SELECT status, platform, rate_card_amount, agreed_amount, sow, notes
       FROM kol_collaborations WHERE kol_id=k.id ORDER BY id DESC LIMIT 1
     ) c ON true
     WHERE k.deleted_at IS NULL AND k.created_at>=? AND k.created_at<? AND ${scope.sql}
     ${selected ? 'AND b.id=?' : ''}
     ORDER BY k.created_at DESC, k.id DESC`,
    period.startUtc, period.endUtc, ...scope.args, ...(selected ? [selected.id] : [])
  );
  const statuses = Object.fromEntries(Object.entries({ ...COLLABORATION_STATUSES, unknown: 'Belum dicatat' }).map(([key, label]) => [key, { label, count: 0 }]));
  const counts = new Map(period.dates.map((date) => [date, { date, count: 0, byLink: 0 }]));
  let byLink = 0;
  for (const row of rows) {
    statuses[row.status].count += 1;
    const bucket = counts.get(kolReportDay(row.created_at));
    bucket.count += 1;
    if (row.source === KOL_REPORT_SOURCES.link.label) {
      byLink += 1;
      bucket.byLink += 1;
    }
  }
  return {
    rows, period, brands, selected, brandName: selected?.name || (user.role === 'admin' ? 'Semua brand' : user.brand_name),
    statuses, byLink, buckets: [...counts.values()],
  };
}
