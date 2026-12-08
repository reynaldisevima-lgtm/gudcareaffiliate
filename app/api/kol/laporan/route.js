import { audit } from '@/lib/audit';
import { canKol, getUser } from '@/lib/auth';
import { readKolReport } from '@/lib/kol-report';
import { kolReportXlsx } from '@/lib/kol-report-xlsx';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const user = await getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  if (!canKol(user)) return new Response('Forbidden', { status: 403 });

  const report = await readKolReport(user, Object.fromEntries(new URL(request.url).searchParams));
  if (!report) return new Response('Not found', { status: 404 });

  const { period, rows, selected, brandName } = report;
  const body = await kolReportXlsx(report);
  const label = period.kind === 'month' ? 'bulanan' : 'mingguan';
  await audit(user, {
    action: 'kol.report_export',
    summary: `Mengunduh laporan KOL ${label} untuk ${brandName} (${period.label}, ${rows.length} entri)`,
    brandId: selected?.id ?? user.brand_id,
  });
  return new Response(body, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="laporan-kol-${label}-${period.from}_${period.to}.xlsx"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
