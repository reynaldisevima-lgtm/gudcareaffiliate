import { audit } from '@/lib/audit';
import { canKol, getUser } from '@/lib/auth';
import { readKolReport } from '@/lib/kol-report';
import { kolReportPdf } from '@/lib/kol-report-pdf';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const user = await getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  if (!canKol(user)) return new Response('Forbidden', { status: 403 });

  const report = await readKolReport(user, Object.fromEntries(new URL(request.url).searchParams));
  if (!report) return new Response('Not found', { status: 404 });

  const { period, rows, selected, brandName } = report;
  let body;
  try {
    body = await kolReportPdf(report);
  } catch (error) {
    console.error('Gagal membuat laporan PDF KOL:', error);
    return new Response('PDF gagal dibuat. Coba unduh lagi.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const label = period.kind === 'month' ? 'bulanan' : 'mingguan';
  await audit(user, {
    action: 'kol.report_export',
    summary: `Mengunduh PDF laporan KOL ${label} untuk ${brandName} (${period.label}, ${rows.length} entri)`,
    brandId: selected?.id ?? user.brand_id,
  });
  return new Response(body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="laporan-kol-${label}-${period.from}_${period.to}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
