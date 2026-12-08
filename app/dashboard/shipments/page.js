import { requireUser, brandScope, canAffiliate, canKol } from '@/lib/auth';
import { db } from '@/lib/db';
import { isStatus } from '@/lib/shipping';
import { listShipments } from '@/lib/shipments';
import PageHeader from '@/components/PageHeader';
import ShipmentsBoard from '@/components/ShipmentsBoard';

export const dynamic = 'force-dynamic';

export default async function ShipmentsPage({ searchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  const isAdmin = user.role === 'admin';
  const scope = brandScope(user);
  const forms = !canAffiliate(user) ? [] : await db.all(`SELECT f.id, f.title, b.name AS brand_name FROM forms f JOIN brands b ON b.id=f.brand_id
       WHERE f.deleted_at IS NULL AND ${scope.sql} ORDER BY f.updated_at DESC`, ...scope.args);
  const formId = forms.some((f) => String(f.id) === sp.form) ? sp.form : '';
  const status = isStatus(sp.status) ? sp.status : '';
  const kind = ['affiliate', 'kol'].includes(sp.kind) ? sp.kind : '';
  const rows = await listShipments(user, { formId, kind });
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 100) : '';

  return (
    <>
      <PageHeader title="Pengiriman barang" subtitle="Lacak barang contoh / sponsor untuk affiliate (pengisi form) dan KOL, lalu cetak labelnya." />
      <ShipmentsBoard rows={rows} status={status} kind={kind} q={q} query={formId ? { form: formId } : {}} showForm={!formId} showKind={canAffiliate(user) && canKol(user)} formOptions={forms} formId={formId} showBrand={isAdmin} />
    </>
  );
}
