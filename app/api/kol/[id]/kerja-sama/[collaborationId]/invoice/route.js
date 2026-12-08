import { audit } from '@/lib/audit';
import { brandScope, canKol, getUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { safeInvoiceFilename } from '@/lib/kol-deal';

export const dynamic = 'force-dynamic';

const privateHeaders = { 'Cache-Control': 'private, no-store' };

export async function GET(_request, { params }) {
  const user = await getUser();
  if (!user) return new Response('Unauthorized', { status: 401, headers: privateHeaders });
  if (!canKol(user)) return new Response('Not found', { status: 404, headers: privateHeaders });

  const { id, collaborationId } = await params;
  const scope = brandScope(user);
  const invoice = await db.get(
    `SELECT s.invoice_name, s.invoice_mime, s.invoice_data, k.id AS kol_id, k.brand_id, c.id AS collaboration_id
     FROM kol_deal_submissions s JOIN kol_collaborations c ON c.id=s.collaboration_id
     JOIN kols k ON k.id=c.kol_id JOIN brands b ON b.id=k.brand_id
     WHERE k.id=? AND c.id=? AND k.deleted_at IS NULL AND ${scope.sql}`,
    Number(id), Number(collaborationId), ...scope.args
  );
  if (!invoice) return new Response('Not found', { status: 404, headers: privateHeaders });

  await audit(user, {
    action: 'kol.deal_invoice_download',
    summary: 'Mengunduh invoice kerja sama KOL',
    brandId: invoice.brand_id,
    target: { type: 'kol', id: invoice.kol_id },
    details: { collaborationId: invoice.collaboration_id },
  });

  return new Response(invoice.invoice_data, {
    headers: {
      ...privateHeaders,
      'Content-Type': invoice.invoice_mime,
      'Content-Disposition': `attachment; filename="${safeInvoiceFilename(invoice.invoice_name, invoice.invoice_mime)}"`,
      'Content-Length': String(invoice.invoice_data.length),
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
