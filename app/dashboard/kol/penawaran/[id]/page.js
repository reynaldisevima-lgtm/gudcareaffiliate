import Link from 'next/link';
import { notFound } from 'next/navigation';
import { saveTeamKolRateOffer } from '@/app/kol-rate-actions';
import KolRateForm from '@/components/KolRateForm';
import PageHeader from '@/components/PageHeader';
import styles from '@/components/KolRateCatalog.module.css';
import { brandScope, requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import { KOL_RATE_PATH, parseKolRateId } from '@/lib/kol-rates';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ubah penawaran KOL' };

export default async function EditKolRateOffer({ params }) {
  const user = await requireKol();
  const id = parseKolRateId((await params).id);
  if (!id) notFound();
  const scope = brandScope(user);
  const offer = await db.get(
    `SELECT o.name, o.handle, o.platform, o.cooperation, o.duration, o.amount, o.notes, o.rate_card_url, o.brand_id, b.name AS brand_name
     FROM kol_rate_offers o JOIN brands b ON b.id=o.brand_id WHERE o.id=? AND o.source='team' AND ${scope.sql}`,
    id, ...scope.args
  );
  if (!offer) notFound();
  const back = user.role === 'admin' ? `${KOL_RATE_PATH}?brand=${offer.brand_id}` : KOL_RATE_PATH;

  return (
    <>
      <PageHeader title="Ubah penawaran KOL" subtitle={offer.brand_name}>
        <Link className={`btn ${styles.headerLink}`} href={back}>Kembali ke penawaran</Link>
      </PageHeader>
      <section className="panel kol-collaboration">
        <KolRateForm action={saveTeamKolRateOffer.bind(null, id)} offer={offer} />
      </section>
    </>
  );
}
