import Link from 'next/link';
import { requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import PageHeader from '@/components/PageHeader';
import KolForm from '@/components/KolForm';
import { FormWorkspace, SurfaceCard } from '@/components/WorkspaceUI';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  return { title: (await searchParams).prospek === '1' ? 'Tambah prospek KOL' : 'Tambah KOL' };
}

export default async function NewKolPage({ searchParams }) {
  const user = await requireKol();
  const prospect = (await searchParams).prospek === '1';
  const brands = user.role === 'admin' ? await db.all('SELECT id, name FROM brands WHERE workspace_id=? ORDER BY name', user.workspace_id) : null;
  const subtitle = prospect ? 'Isi nama dan minimal satu akun sosial media. Kontak dan alamat bisa dilengkapi nanti.' : user.role === 'admin' ? 'Pilih brand yang bekerja sama dengan KOL ini.' : `KOL untuk brand ${user.brand_name}.`;
  return (
    <>
      <PageHeader title={prospect ? 'Tambah prospek KOL' : 'Tambah KOL'} subtitle={subtitle} />
      <FormWorkspace sidebar={<SurfaceCard><h2>{prospect ? 'Profil prospek' : 'Profil KOL'}</h2><p className="muted">Catatan campaign, rate card, dan status negosiasi tersedia di profil setelah KOL disimpan.</p><p className="muted">Lengkapi WhatsApp dan alamat sebelum membuat pengiriman.</p></SurfaceCard>}>
      <SurfaceCard className={prospect ? 'kol-prospect' : ''}>
        {brands && brands.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Belum ada brand. <Link href="/dashboard/brands/baru">Tambah brand</Link> dulu.</p>
        ) : (
          <KolForm brands={brands} prospect={prospect} contactOptional={prospect} />
        )}
      </SurfaceCard>
      </FormWorkspace>
    </>
  );
}
