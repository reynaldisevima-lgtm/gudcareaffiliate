import Link from 'next/link';
import { requireKol, brandScope } from '@/lib/auth';
import { db } from '@/lib/db';
import { parseKol } from '@/lib/kol';
import { COLLABORATION_STATUSES } from '@/lib/kol-collaboration';
import { fmtNum } from '@/lib/format';
import PageHeader from '@/components/PageHeader';
import { StatusTag } from '@/components/ShipmentsBoard';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'KOL' };

export default async function KolListPage({ searchParams }) {
  const user = await requireKol();
  const isAdmin = user.role === 'admin';
  const sp = await searchParams;
  const q = String(sp.q || '').trim().slice(0, 80);
  const status = typeof sp.status === 'string' && Object.hasOwn(COLLABORATION_STATUSES, sp.status) ? sp.status : '';
  const scope = brandScope(user);
  const brands = isAdmin ? await db.all('SELECT id, name FROM brands WHERE workspace_id=? ORDER BY name', user.workspace_id) : [];
  const brand = brands.find((b) => String(b.id) === sp.brand);
  const collaborationStatus = "COALESCE(latest.status, CASE WHEN k.is_prospect THEN 'prospect' END)";
  const rows = (
    await db.all(
      `SELECT k.id, k.name, k.phone, k.address, k.socials, b.name AS brand_name, ${collaborationStatus} AS collaboration_status,
              (SELECT COUNT(*)::int FROM shipments s WHERE s.kol_id=k.id) AS shipments,
              (SELECT s.status FROM shipments s WHERE s.kol_id=k.id ORDER BY s.id DESC LIMIT 1) AS last_status
       FROM kols k JOIN brands b ON b.id=k.brand_id
       LEFT JOIN LATERAL (SELECT status FROM kol_collaborations WHERE kol_id=k.id ORDER BY id DESC LIMIT 1) latest ON true
       WHERE k.deleted_at IS NULL AND ${scope.sql} ${brand ? 'AND b.id=?' : ''}
             ${status ? `AND ${collaborationStatus}=?` : ''}
       ORDER BY k.name`,
      ...scope.args, ...(brand ? [brand.id] : []), ...(status ? [status] : [])
    )
  ).map(parseKol);
  const needle = q.toLowerCase();
  const shown = needle
    ? rows.filter((k) => [k.name, k.phone, k.address.city, ...k.socials.map((s) => s.username)].some((v) => String(v || '').toLowerCase().includes(needle)))
    : rows;

  return (
    <>
      <PageHeader title="KOL" subtitle="Kelola prospek, kerja sama, dan pengiriman ke KOL.">
        <Link className="btn" href="/dashboard/kol/penawaran">Data harga KOL</Link>
        <Link className="btn primary" href="/dashboard/kol/baru">Tambah KOL</Link>
        <Link className="btn" href="/dashboard/kol/baru?prospek=1">Tambah prospek</Link>
      </PageHeader>
      <form method="get" className="row" style={{ marginBottom: 16 }} role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Cari nama, no. HP, kota, atau username" aria-label="Cari KOL" style={{ maxWidth: 340 }} />
        {isAdmin && (
          <select name="brand" defaultValue={brand?.id || ''} aria-label="Filter brand" style={{ width: 'auto', minWidth: 180 }}>
            <option value="">Semua brand</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        <select name="status" defaultValue={status} aria-label="Status kerja sama" style={{ width: 'auto' }}>
          <option value="">Semua status kerja sama</option>
          {Object.entries(COLLABORATION_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button>Cari</button>
        {(q || brand || status) && <Link href="/dashboard/kol">Hapus filter</Link>}
      </form>
      <div className="panel scroll" style={{ padding: 0 }}>
        {shown.length === 0 ? (
          <p className="muted" style={{ padding: 20, margin: 0 }}>{q || brand || status ? 'Tidak ada KOL yang cocok.' : 'Belum ada data KOL.'}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                {isAdmin && <th>Brand</th>}
                <th>Sosial media</th>
                <th>No. HP</th>
                <th>Kota</th>
                <th>Status kerja sama</th>
                <th>Pengiriman</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((k) => (
                <tr key={k.id}>
                  <td><Link href={`/dashboard/kol/${k.id}`}>{k.name}</Link></td>
                  {isAdmin && <td>{k.brand_name}</td>}
                  <td>
                    <div className="chips">
                      {k.socials.map((s, i) => (
                        <span className="chip" key={i}>{s.platform} · @{s.username}{s.followers ? ` · ${fmtNum(s.followers)}` : ''}</span>
                      ))}
                    </div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{k.phone || '-'}</td>
                  <td>{k.address.city || '-'}</td>
                  <td>{COLLABORATION_STATUSES[k.collaboration_status] || '-'}</td>
                  <td>{k.shipments ? <>{fmtNum(k.shipments)}× <StatusTag status={k.last_status} /></> : <span className="muted">Belum</span>}</td>
                  <td><Link className="btn small" href={`/dashboard/kol/${k.id}`}>Detail</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
