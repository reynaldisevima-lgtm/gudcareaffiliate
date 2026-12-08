import Link from 'next/link';
import { COLLABORATION_STATUSES } from '@/lib/kol-collaboration';
import { fmtNum } from '@/lib/format';
import { StatusBadge } from '@/components/WorkspaceUI';

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' });
const rupiah = (amount) => amount == null ? '-' : `Rp${fmtNum(Number(amount))}`;

export default function KolCollaborations({ kolId, collaborations }) {
  const base = `/dashboard/kol/${kolId}/kerja-sama`;
  return (
    <section className="panel kol-collaboration detail-anchor" id="kerja-sama" aria-labelledby="kerja-sama-heading">
      <div className="row between" style={{ marginBottom: 12 }}>
        <h2 id="kerja-sama-heading" style={{ margin: 0 }}>Kerja sama KOL</h2>
        <Link className="btn primary" href={`${base}/baru`}>Tambah catatan kerja sama</Link>
      </div>
      {collaborations.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>Belum ada catatan kerja sama.</p>
      ) : (
        <ul className="kol-collaboration-list" aria-label="Daftar kerja sama" role="list">
          {collaborations.map((row) => (
            <li key={row.id}>
              <h3><Link href={`${base}/${row.id}`}>{row.campaign}</Link></h3>
              <dl className="answers-dl kol-collaboration-fields">
                <div>
                  <dt>Status</dt>
                  <dd><StatusBadge tone={{ negotiating: 'amber', contacted: 'blue', agreed: 'green', declined: 'rose' }[row.status]}>{COLLABORATION_STATUSES[row.status]}</StatusBadge></dd>
                  {(row.status === 'agreed' || row.received_details) && (
                    <dd><Link href={`${base}/${row.id}#pengisian-kol`}>{row.received_details ? 'Lihat produk, data, dan invoice' : 'Atur produk dan link KOL'}</Link></dd>
                  )}
                </div>
                <div>
                  <dt>Rate card</dt>
                  <dd>
                    {row.rate_card_amount != null && <span>{rupiah(row.rate_card_amount)}</span>}
                    {row.rate_card_url && <div><a href={row.rate_card_url} target="_blank" rel="noopener noreferrer" aria-label={`Buka rate card ${row.campaign}`}>Buka rate card</a></div>}
                    {row.rate_card_amount == null && !row.rate_card_url && '-'}
                  </dd>
                </div>
                <div><dt>Nominal deal</dt><dd>{rupiah(row.agreed_amount)}</dd></div>
                <div><dt>Follow-up</dt><dd>{row.follow_up_on ? <time dateTime={row.follow_up_on}>{dateFormat.format(new Date(row.follow_up_on))}</time> : '-'}</dd></div>
              </dl>
              {(row.platform || row.sow || row.notes) && <dl className="answers-dl" style={{ marginTop: 12 }}>
                {row.platform && <div><dt>Platform</dt><dd>{row.platform}</dd></div>}
                {row.sow && <div><dt>SOW</dt><dd>{row.sow}</dd></div>}
                {row.notes && <div><dt>Keterangan</dt><dd>{row.notes}</dd></div>}
              </dl>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
