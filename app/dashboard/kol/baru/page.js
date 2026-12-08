import Link from 'next/link';
import { requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import PageHeader from '@/components/PageHeader';
import KolProspectForm from '@/components/KolProspectForm';
import { FormWorkspace, SurfaceCard } from '@/components/WorkspaceUI';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Tambah KOL' };

export default async function NewKolPage({ searchParams }) {
  const user = await requireKol();
  const { brand } = await searchParams;
  const brands = user.role === 'admin' ? await db.all('SELECT id, name FROM brands WHERE workspace_id=? ORDER BY name', user.workspace_id) : null;
  const selected = brands?.find((item) => String(item.id) === brand);
  const brandName = user.role === 'admin' ? selected?.name || (brands.length === 1 ? brands[0].name : '') : user.brand_name;
  return (
    <>
      <PageHeader title="Tambah KOL" metadata={brandName} subtitle="Catat penawaran dan progress sejak sebelum deal." />
      <FormWorkspace sidebar={<SurfaceCard><h2>Setelah disimpan</h2><p className="muted">Buka profil KOL untuk memperbarui penawaran awal atau menambah campaign. Jika sudah Deal, buat link untuk meminta alamat dan invoice.</p></SurfaceCard>}>
        <SurfaceCard className="kol-prospect">
          {brands?.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>Belum ada brand. <Link href="/dashboard/brands/baru">Tambah brand</Link> dulu.</p>
          ) : <KolProspectForm brands={brands} selectedBrandId={selected?.id} />}
        </SurfaceCard>
      </FormWorkspace>
    </>
  );
}
