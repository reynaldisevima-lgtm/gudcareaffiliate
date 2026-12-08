import Link from 'next/link';
import { notFound } from 'next/navigation';
import { applyKolDealShipping, createKolDealLink } from '@/app/kol-deal-actions';
import { formatAddress } from '@/lib/address';
import { requireUser, getAccessibleKol } from '@/lib/auth';
import { db } from '@/lib/db';
import { fmtUtc } from '@/lib/format';
import ActionForm from '@/components/ActionForm';
import PageHeader from '@/components/PageHeader';
import KolCollaborationForm from '@/components/KolCollaborationForm';
import KolPublicLink from '@/components/KolPublicLink';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Kerja sama KOL' };

function DealDetails({ kolId, collaboration, deal }) {
  const { id, status } = collaboration;
  const agreed = status === 'agreed';
  const { deal_token, recipient_name, phone, email, address, invoice_name, submitted_at } = deal;

  return (
    <section className="panel kol-collaboration stack detail-anchor" id="pengisian-kol">
      <h2>Pengisian data oleh KOL</h2>
      {agreed && deal_token && <KolPublicLink path={`/kol/deal/${deal_token}`} label="Link pengisian data dan invoice KOL" />}
      {!submitted_at && (
        agreed ? (
          deal_token
            ? <p className="muted">Menunggu KOL mengirim alamat dan invoice.</p>
            : <ActionForm action={createKolDealLink.bind(null, kolId, id)} submitLabel="Buat link pengisian" />
        ) : <p className="muted">Simpan status Deal untuk membuat link pengisian alamat dan invoice.</p>
      )}
      {submitted_at && (
        <>
          <p>Data dan invoice diterima <span className="muted">{fmtUtc(submitted_at)}</span></p>
          <dl className="answers-dl">
            <div><dt>Nama penerima</dt><dd>{recipient_name}</dd></div>
            <div><dt>WhatsApp</dt><dd>{phone}</dd></div>
            {email && <div><dt>Email</dt><dd>{email}</dd></div>}
            <div><dt>Alamat pengiriman</dt><dd>{formatAddress(JSON.parse(address))}</dd></div>
            <div><dt>Invoice</dt><dd>{invoice_name}</dd></div>
          </dl>
          <div className="row">
            <a className="btn" href={`/api/kol/${kolId}/kerja-sama/${id}/invoice`}>Unduh invoice</a>
          </div>
          <ActionForm action={applyKolDealShipping.bind(null, kolId, id)} submitLabel="Gunakan alamat dan kontak untuk pengiriman">
            <p className="muted">Perbarui nama penerima paket, alamat, dan WhatsApp di profil KOL. Email ikut diperbarui jika KOL mengisinya.</p>
          </ActionForm>
        </>
      )}
    </section>
  );
}

export default async function KolCollaborationPage({ params }) {
  const { id, collaborationId } = await params;
  const user = await requireUser();
  const kol = await getAccessibleKol(user, id);
  if (!kol) notFound();

  const editing = collaborationId !== 'baru';
  const row = editing ? await db.get(
    `SELECT c.id, c.campaign, c.status, c.platform, c.rate_card_amount, c.rate_card_url, c.offer_amount, c.agreed_amount,
            c.sow, c.notes, c.follow_up_on::text, c.deal_token,
            s.recipient_name, s.phone, s.email, s.address, s.invoice_name, s.submitted_at
     FROM kol_collaborations c LEFT JOIN kol_deal_submissions s ON s.collaboration_id=c.id
     WHERE c.kol_id=? AND c.id=?`,
    kol.id, Number(collaborationId)
  ) : null;
  if (editing && !row) notFound();
  const { deal_token, recipient_name, phone, email, address, invoice_name, submitted_at, ...fields } = row || {};

  return (
    <>
      <PageHeader title={editing ? 'Ubah catatan kerja sama' : 'Tambah catatan kerja sama'} subtitle={`${kol.name} · ${kol.brand_name}`}>
        <Link className="btn" href={`/dashboard/kol/${kol.id}#kerja-sama`}>Kembali ke profil KOL</Link>
      </PageHeader>
      <KolCollaborationForm kolId={kol.id} collaboration={editing ? fields : null} profile={{ name: kol.name, brand: kol.brand_name }} />
      {editing && <DealDetails kolId={kol.id} collaboration={fields} deal={{ deal_token, recipient_name, phone, email, address, invoice_name, submitted_at }} />}
    </>
  );
}
