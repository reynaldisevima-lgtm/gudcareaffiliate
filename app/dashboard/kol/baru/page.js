import Link from 'next/link';
import { requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import PageHeader from '@/components/PageHeader';
import KolForm from '@/components/KolForm';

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
      <PageHeader title={prospect ? 'Tambah prospek KOL' : 'Tambah KOL'} subtitle={subtitle}>
        <Link className="btn" href="/dashboard/kol">Batal</Link>
      </PageHeader>
      <section className={prospect ? 'panel kol-prospect' : 'panel'}>
        {brands && brands.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Belum ada brand. <Link href="/dashboard/brands/baru">Tambah brand</Link> dulu.</p>
        ) : (
          <KolForm brands={brands} prospect={prospect} contactOptional={prospect} />
        )}
      </section>
    </>
  );
}
