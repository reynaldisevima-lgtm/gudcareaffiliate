import Link from 'next/link';
import { fmtUtc } from '@/lib/format';
import { KOL_RATE_PATH, safeRateCardUrl } from '@/lib/kol-rates';
import styles from '@/components/KolRateCatalog.module.css';

const amountFormat = new Intl.NumberFormat('id-ID');
const sources = { team: 'Dicatat tim', kol: 'Dikirim KOL', campaign: 'Catatan campaign' };

export default function KolRateResults({ offers, filtered, previous, next, page }) {
  return (
    <section className={`panel ${styles.controls}`} aria-labelledby="hasil-penawaran">
      <h2 id="hasil-penawaran">Daftar penawaran</h2>
      {offers.length === 0 ? (
        <p className="muted">
          {filtered ? 'Tidak ada penawaran yang cocok. Ubah kata kunci atau filter.' : 'Belum ada penawaran. Tambahkan penawaran atau bagikan formulir ke KOL.'}
        </p>
      ) : (
        <ul className={styles.results} role="list">
          {offers.map((offer) => {
            const rateCardUrl = safeRateCardUrl(offer.rate_card_url);
            return (
              <li key={`${offer.source}-${offer.id}`}>
                <div className={styles.resultHead}>
                  <div>
                    <h3>{offer.name}</h3>
                    <p className="muted">{[offer.handle, offer.brand_name, sources[offer.source], offer.created_at && fmtUtc(offer.created_at)].filter(Boolean).join(' · ')}</p>
                  </div>
                  <strong className={styles.price}>{offer.amount == null ? 'Harga belum dicatat' : `Rp${amountFormat.format(offer.amount)}`}</strong>
                </div>
                <dl className={`answers-dl ${styles.details}`}>
                  <div><dt>Platform</dt><dd>{offer.platform || 'Belum dicatat'}</dd></div>
                  <div><dt>Bentuk kerja sama</dt><dd>{offer.cooperation || 'Belum dicatat'}</dd></div>
                  <div><dt>Jangka waktu</dt><dd>{offer.duration || 'Belum dicatat'}</dd></div>
                  {offer.notes && <div><dt>Catatan</dt><dd>{offer.notes}</dd></div>}
                </dl>
                {(rateCardUrl || offer.source !== 'kol') && (
                  <div className="row" style={{ marginTop: 12 }}>
                    {rateCardUrl && <a className="btn small" href={rateCardUrl} target="_blank" rel="noopener noreferrer" aria-label={`Buka rate card ${offer.name}`}>Buka rate card</a>}
                    {offer.source === 'team' && <Link className="btn small" href={`${KOL_RATE_PATH}/${offer.id}`} aria-label={`Ubah penawaran ${offer.name}`}>Ubah penawaran</Link>}
                    {offer.source === 'campaign' && (
                      <Link className="btn small" href={`/dashboard/kol/${offer.kol_id}/kerja-sama/${offer.id}`} aria-label={`Buka campaign ${offer.campaign}`}>
                        Buka campaign
                      </Link>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {(previous || next) && (
        <nav className={`row ${styles.pagination}`} aria-label="Halaman penawaran">
          <span className="muted">Halaman {page}</span>
          <div className="row">
            {previous && <Link className="btn" href={previous}>Sebelumnya</Link>}
            {next && <Link className="btn" href={next}>Selanjutnya</Link>}
          </div>
        </nav>
      )}
    </section>
  );
}
