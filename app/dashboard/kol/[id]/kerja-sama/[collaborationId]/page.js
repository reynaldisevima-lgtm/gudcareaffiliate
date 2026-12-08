import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser, getAccessibleKol } from '@/lib/auth';
import { db } from '@/lib/db';
import PageHeader from '@/components/PageHeader';
import KolCollaborationForm from '@/components/KolCollaborationForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Kerja sama KOL' };

export default async function KolCollaborationPage({ params }) {
  const { id, collaborationId } = await params;
  const user = await requireUser();
  const kol = await getAccessibleKol(user, id);
  if (!kol) notFound();

  const editing = collaborationId !== 'baru';
  const collaboration = editing ? await db.get(
    `SELECT id, campaign, status, rate_card_amount, rate_card_url, offer_amount, agreed_amount, sow, notes, follow_up_on::text
     FROM kol_collaborations WHERE kol_id=? AND id=?`,
    kol.id, Number(collaborationId)
  ) : null;
  if (editing && !collaboration) notFound();

  return (
    <>
      <PageHeader title={editing ? 'Ubah catatan kerja sama' : 'Tambah catatan kerja sama'} subtitle={`${kol.name} · ${kol.brand_name}`}>
        <Link className="btn" href={`/dashboard/kol/${kol.id}#kerja-sama`}>Kembali ke profil KOL</Link>
      </PageHeader>
      <section className="panel kol-collaboration">
        <KolCollaborationForm kolId={kol.id} collaboration={collaboration} />
      </section>
    </>
  );
}
