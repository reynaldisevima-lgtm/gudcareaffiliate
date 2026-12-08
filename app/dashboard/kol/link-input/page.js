import Link from 'next/link';
import { manageKolIntakeLink } from '@/app/kol-intake-actions';
import KolIntakeLinkSettings from '@/components/KolIntakeLinkSettings';
import PageHeader from '@/components/PageHeader';
import { DataTableToolbar, SurfaceCard } from '@/components/WorkspaceUI';
import { brandScope, requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import { KOL_INTAKE_SETTINGS_PATH } from '@/lib/kol-intake';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Link input tim KOL' };

export default async function KolIntakeSettingsPage({ searchParams }) {
  const user = await requireKol();
  const sp = await searchParams;
  const scope = brandScope(user);
  const brands = await db.all(`SELECT b.id, b.name FROM brands b WHERE ${scope.sql} ORDER BY b.name`, ...scope.args);
  const brand = brands.find((row) => String(row.id) === sp.brand) || (brands.length === 1 ? brands[0] : null);
  const settings = brand && await db.get(`SELECT b.kol_intake_token FROM brands b WHERE b.id=? AND ${scope.sql}`, brand.id, ...scope.args);

  return (
    <>
      <PageHeader title="Link input tim KOL" metadata={brand?.name} subtitle="Berikan akses pengisian data KOL tanpa meminta tim login.">
        <Link className="btn" href="/dashboard/kol">Kembali ke KOL</Link>
      </PageHeader>
      {brands.length > 1 && <SurfaceCard className="table-card">
        <DataTableToolbar action={KOL_INTAKE_SETTINGS_PATH} role={undefined}>
          <select name="brand" aria-label="Brand" defaultValue={brand?.id || ''} required>
            <option value="" disabled>Pilih brand</option>
            {brands.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select>
          <button>Terapkan</button>
        </DataTableToolbar>
      </SurfaceCard>}
      <SurfaceCard>
        {settings ? <KolIntakeLinkSettings key={brand.id} token={settings.kol_intake_token} action={manageKolIntakeLink.bind(null, brand.id, settings.kol_intake_token)} />
          : <p className="muted" style={{ margin: 0 }}>{brands.length ? 'Pilih brand untuk membuat atau mengelola link input.' : 'Belum ada brand yang dapat dikelola.'}</p>}
      </SurfaceCard>
    </>
  );
}
