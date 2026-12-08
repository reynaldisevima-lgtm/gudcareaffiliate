import Link from 'next/link';
import { manageKolRateLink } from '@/app/kol-rate-actions';
import KolRateLinkControls from '@/components/KolRateLinkControls';
import KolRateResults from '@/components/KolRateResults';
import PageHeader from '@/components/PageHeader';
import styles from '@/components/KolRateCatalog.module.css';
import { brandScope, requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import { PLATFORMS } from '@/lib/kol';
import { KOL_RATE_PATH, parseKolRateAmount, parseKolRateId } from '@/lib/kol-rates';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Penawaran KOL' };

const PAGE_SIZE = 25;

function readOffers(scope, { brand, q, platform, page }) {
  const amount = parseKolRateAmount(q.replace(/^rp\s*/i, ''));
  return db.all(
    `WITH accessible_brands AS (
       SELECT b.id, b.name FROM brands b WHERE ${scope.sql} ${brand ? 'AND b.id=?' : ''}
     ), catalog AS (
       SELECT o.id, NULL::int AS kol_id, '' AS campaign, o.name, '@' || o.handle AS handle, o.platform,
              o.cooperation, o.duration, o.amount, o.notes, o.rate_card_url, o.source, o.created_at, b.name AS brand_name
       FROM kol_rate_offers o JOIN accessible_brands b ON b.id=o.brand_id
       UNION ALL
       SELECT c.id, k.id, c.campaign, k.name,
              COALESCE((SELECT string_agg('@' || (s.social->>'username'), ', ')
                        FROM jsonb_array_elements(COALESCE(NULLIF(k.socials, ''), '[]')::jsonb) s(social)), ''),
              c.platform, c.sow, '', c.rate_card_amount, '', c.rate_card_url, 'campaign', NULL::text, b.name
       FROM kol_collaborations c JOIN kols k ON k.id=c.kol_id JOIN accessible_brands b ON b.id=k.brand_id
       WHERE k.deleted_at IS NULL AND (c.rate_card_amount IS NOT NULL OR c.rate_card_url <> '')
     )
     SELECT * FROM catalog
     WHERE true ${platform ? 'AND platform=?' : ''}
       ${q ? `AND (strpos(lower(concat_ws(' ', name, handle, platform, cooperation, duration, campaign)), lower(?)) > 0
         ${amount !== null ? 'OR amount=?::bigint' : ''})` : ''}
     ORDER BY created_at DESC NULLS LAST, source, id DESC
     LIMIT ? OFFSET ?`,
    ...scope.args, ...(brand ? [brand.id] : []),
    ...(platform ? [platform === 'unknown' ? '' : platform] : []), ...(q ? [q] : []), ...(amount !== null ? [amount] : []),
    PAGE_SIZE + 1, String((page - 1) * PAGE_SIZE)
  );
}

export default async function KolRateCatalog({ searchParams }) {
  const user = await requireKol();
  const isAdmin = user.role === 'admin';
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 120) : '';
  const platform = PLATFORMS.includes(sp.platform) || sp.platform === 'unknown' ? sp.platform : '';
  const page = parseKolRateId(sp.page) || 1;
  const scope = brandScope(user);
  const brands = await db.all(`SELECT b.id, b.name FROM brands b WHERE ${scope.sql} ORDER BY b.name`, ...scope.args);
  const brand = brands.find((item) => String(item.id) === sp.brand);
  const linkBrand = brand || (brands.length === 1 ? brands[0] : null);
  const [rows, link] = await Promise.all([
    readOffers(scope, { brand, q, platform, page }),
    linkBrand && db.get(`SELECT b.kol_rate_token FROM brands b WHERE b.id=? AND ${scope.sql}`, linkBrand.id, ...scope.args),
  ]);

  function pageUrl(number) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (brand) params.set('brand', String(brand.id));
    if (platform) params.set('platform', platform);
    if (number > 1) params.set('page', String(number));
    const query = params.toString();
    return `${KOL_RATE_PATH}${query ? `?${query}` : ''}#hasil-penawaran`;
  }

  return (
    <>
      <PageHeader title="Penawaran KOL" subtitle="Cari harga dan rincian kerja sama sebelum deal.">
        {brands.length > 0 && (
          <Link className={`btn primary ${styles.headerLink}`} href={`${KOL_RATE_PATH}/baru${linkBrand ? `?brand=${linkBrand.id}` : ''}`}>Tambah penawaran</Link>
        )}
      </PageHeader>
      {brands.length === 0 ? (
        <section className="panel">
          <p className="muted">Belum ada brand untuk penawaran KOL. {isAdmin && <Link href="/dashboard/brands/baru">Tambah brand</Link>}</p>
        </section>
      ) : (
        <>
          <form method="get" className={`${styles.filters} ${styles.controls}`} role="search" key={pageUrl(page)}>
            <div className={styles.search}>
              <label htmlFor="kol-rate-q">Pencarian</label>
              <input id="kol-rate-q" type="search" name="q" defaultValue={q} maxLength={120} placeholder="Nama, username, harga, atau bentuk kerja sama" />
            </div>
            {isAdmin && (
              <div>
                <label htmlFor="kol-rate-brand">Brand</label>
                <select id="kol-rate-brand" name="brand" defaultValue={brand?.id || ''}>
                  <option value="">Semua brand</option>
                  {brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="kol-rate-platform">Platform</label>
              <select id="kol-rate-platform" name="platform" defaultValue={platform}>
                <option value="">Semua platform</option>
                {PLATFORMS.map((item) => <option key={item}>{item}</option>)}
                <option value="unknown">Belum dicatat</option>
              </select>
            </div>
            <button>Cari</button>
            {(q || brand || platform) && <Link className="btn" href={KOL_RATE_PATH}>Hapus filter</Link>}
          </form>
          {linkBrand && link ? (
            <KolRateLinkControls key={linkBrand.id} brand={{ ...linkBrand, ...link }} action={manageKolRateLink.bind(null, linkBrand.id, link.kol_rate_token)} />
          ) : (
            <section className="panel" aria-labelledby="kol-rate-link-title">
              <h2 id="kol-rate-link-title">Link formulir KOL</h2>
              <p className="muted">Pilih satu brand pada filter untuk mengelola link formulir.</p>
            </section>
          )}
          <KolRateResults offers={rows.slice(0, PAGE_SIZE)} filtered={Boolean(q || platform)} page={page}
            previous={page > 1 ? pageUrl(page - 1) : null}
            next={rows.length > PAGE_SIZE ? pageUrl(page + 1) : null}
          />
        </>
      )}
    </>
  );
}
