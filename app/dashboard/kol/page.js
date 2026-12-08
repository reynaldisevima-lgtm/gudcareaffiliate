import Link from 'next/link';
import { requireKol, brandScope } from '@/lib/auth';
import { db } from '@/lib/db';
import { parseKol } from '@/lib/kol';
import { COLLABORATION_STATUSES } from '@/lib/kol-collaboration';
import { parseKolRateAmount } from '@/lib/kol-rates';
import { KOL_INTAKE_SETTINGS_PATH } from '@/lib/kol-intake';
import { KOL_REPORT_PATH } from '@/lib/kol-report';
import { fmtNum } from '@/lib/format';
import PageHeader from '@/components/PageHeader';
import { DataTableToolbar, SearchField, StatusBadge, SurfaceCard } from '@/components/WorkspaceUI';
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
              latest.platform, latest.rate_card_amount, latest.sow, latest.notes AS collaboration_notes,
              (SELECT COUNT(*)::int FROM shipments s WHERE s.kol_id=k.id) AS shipments,
              (SELECT s.status FROM shipments s WHERE s.kol_id=k.id ORDER BY s.id DESC LIMIT 1) AS last_status
       FROM kols k JOIN brands b ON b.id=k.brand_id
       LEFT JOIN LATERAL (SELECT status, platform, rate_card_amount, sow, notes FROM kol_collaborations WHERE kol_id=k.id ORDER BY id DESC LIMIT 1) latest ON true
       WHERE k.deleted_at IS NULL AND ${scope.sql} ${brand ? 'AND b.id=?' : ''}
             ${status ? `AND ${collaborationStatus}=?` : ''}
       ORDER BY k.name`,
      ...scope.args, ...(brand ? [brand.id] : []), ...(status ? [status] : [])
    )
  ).map(parseKol);
  const needle = q.toLowerCase();
  const amount = parseKolRateAmount(needle.replace(/^rp\s*/, ''));
  const shown = needle
    ? rows.filter((k) => (amount !== null && String(k.rate_card_amount) === amount) ||
      [k.name, k.phone, k.address.city, k.platform, k.sow, ...k.socials.map((s) => s.username)].some((v) => String(v || '').toLowerCase().includes(needle)))
    : rows;

  return (
    <>
      <PageHeader title="KOL" subtitle="Kelola prospek, kerja sama, dan pengiriman ke KOL.">
        <Link className="btn" href={`${KOL_REPORT_PATH}${brand ? `?brand=${brand.id}` : ''}`}>Laporan KOL</Link>
        <Link className="btn" href={`${KOL_INTAKE_SETTINGS_PATH}${brand ? `?brand=${brand.id}` : ''}`}>Link input tim</Link>
        <Link className="btn" href="/dashboard/kol/penawaran">Data harga KOL</Link>
        <Link className="btn primary" href={`/dashboard/kol/baru${brand ? `?brand=${brand.id}` : ''}`}>Tambah KOL</Link>
      </PageHeader>
      <SurfaceCard className="table-card">
      <DataTableToolbar>
        <SearchField label="Cari KOL" placeholder="Cari nama, rate card, SOW, atau platform" defaultValue={q} />
        {isAdmin && (
          <select name="brand" defaultValue={brand?.id || ''} aria-label="Filter brand" style={{ width: 'auto', minWidth: 180 }}>
            <option value="">Semua brand</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        <select name="status" defaultValue={status} aria-label="Progress" style={{ width: 'auto' }}>
          <option value="">Semua progress</option>
          {Object.entries(COLLABORATION_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button>Cari</button>
        {(q || brand || status) && <Link href="/dashboard/kol">Hapus filter</Link>}
      </DataTableToolbar>
      <div className="scroll" tabIndex={0} role="region" aria-label="Daftar KOL">
        {shown.length === 0 ? (
          <p className="muted" style={{ padding: 20, margin: 0 }}>{q || brand || status ? 'Tidak ada KOL yang cocok.' : 'Belum ada data KOL.'}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                {isAdmin && <th>Brand</th>}
                <th>Platform</th>
                <th className="num">Rate card</th>
                <th>SOW</th>
                <th>WhatsApp</th>
                <th>Progress</th>
                <th>Pengiriman</th>
                <th className="table-actions">Tindakan</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((k) => (
                <tr key={k.id}>
                  <td><Link href={`/dashboard/kol/${k.id}`}>{k.name}</Link></td>
                  {isAdmin && <td>{k.brand_name}</td>}
                  <td>
                    <div className="chips">
                      {k.platform && !k.socials.some((social) => social.platform === k.platform) && <span className="chip">{k.platform}</span>}
                      {k.socials.map((s, i) => (
                        <span className="chip" key={i}>{s.platform} · @{s.username}{s.followers ? ` · ${fmtNum(s.followers)}` : ''}</span>
                      ))}
                      {!k.platform && !k.socials.length && '—'}
                    </div>
                  </td>
                  <td className="num" style={{ whiteSpace: 'nowrap' }}>{k.rate_card_amount == null ? '—' : `Rp${fmtNum(Number(k.rate_card_amount))}`}</td>
                  <td style={{ minWidth: 140, maxWidth: 260, overflowWrap: 'anywhere' }}>{k.sow ? `${k.sow.slice(0, 110)}${k.sow.length > 110 ? '…' : ''}` : '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{k.phone || '—'}</td>
                  <td>
                    {k.collaboration_status ? <StatusBadge tone={{ negotiating: 'amber', agreed: 'green', contacted: 'blue', declined: 'rose' }[k.collaboration_status]}>{COLLABORATION_STATUSES[k.collaboration_status]}</StatusBadge> : '—'}
                    {k.collaboration_status === 'declined' && k.collaboration_notes && <div className="muted" style={{ minWidth: 110, maxWidth: 200, overflowWrap: 'anywhere' }}>{k.collaboration_notes.slice(0, 100)}{k.collaboration_notes.length > 100 && '…'}</div>}
                  </td>
                  <td>{k.shipments ? <>{fmtNum(k.shipments)}× <StatusTag status={k.last_status} /></> : <span className="muted">Belum</span>}</td>
                  <td className="table-actions"><Link className="btn small" href={`/dashboard/kol/${k.id}`}>Detail</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      </SurfaceCard>
    </>
  );
}
