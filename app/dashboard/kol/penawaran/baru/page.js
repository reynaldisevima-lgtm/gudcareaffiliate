import Link from 'next/link';
import { saveTeamKolRateOffer } from '@/app/kol-rate-actions';
import KolRateForm from '@/components/KolRateForm';
import PageHeader from '@/components/PageHeader';
import styles from '@/components/KolRateCatalog.module.css';
import { brandScope, requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import { KOL_RATE_PATH } from '@/lib/kol-rates';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tambah penawaran KOL' };

export default async function NewKolRateOffer({ searchParams }) {
  const user = await requireKol();
  const sp = await searchParams;
  const scope = brandScope(user);
  const brands = await db.all(`SELECT b.id, b.name FROM brands b WHERE ${scope.sql} ORDER BY b.name`, ...scope.args);
  const brand = brands.find((item) => String(item.id) === sp.brand) || (brands.length === 1 ? brands[0] : null);
  const isAdmin = user.role === 'admin';
  const back = brand && isAdmin ? `${KOL_RATE_PATH}?brand=${brand.id}` : KOL_RATE_PATH;

  return (
    <>
      <PageHeader title="Tambah penawaran KOL" subtitle={isAdmin ? undefined : brand?.name}>
        <Link className={`btn ${styles.headerLink}`} href={back}>Kembali ke penawaran</Link>
      </PageHeader>
      <section className="panel kol-collaboration">
        {brands.length > 0 ? (
          <KolRateForm action={saveTeamKolRateOffer.bind(null, null)} brands={isAdmin ? brands : undefined} defaultBrandId={brand?.id} />
        ) : (
          <p className="muted">Belum ada brand untuk penawaran KOL. {isAdmin && <Link href="/dashboard/brands/baru">Tambah brand</Link>}</p>
        )}
      </section>
    </>
  );
}
