import Link from 'next/link';
import { brandScope, canKol, requireAffiliate } from '@/lib/auth';
import { db } from '@/lib/db';
import { RANGES } from '@/lib/stats';
import { buildOverview } from '@/lib/overview';
import { fmtNum, fmtUtc } from '@/lib/format';
import PageHeader from '@/components/PageHeader';
import BarList from '@/components/BarList';
import TrendChart from '@/components/TrendChart';
import StatDelta from '@/components/StatDelta';
import { StatusTag } from '@/components/ShipmentsBoard';
import { FormWorkspace, StatusBadge, SurfaceCard, WorkspaceIcon } from '@/components/WorkspaceUI';
import { COLLABORATION_STATUSES } from '@/lib/kol-collaboration';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard' };

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const pipeline = ['prospect', 'contacted', 'negotiating', 'agreed'];

async function operationSummary(user, brandId) {
  const scope = brandScope(user);
  const match = `${scope.sql}${brandId ? ' AND b.id=?' : ''}`;
  const args = [...scope.args, ...(brandId ? [brandId] : [])];
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const kolJoin = 'FROM kol_collaborations c JOIN kols k ON k.id=c.kol_id JOIN brands b ON b.id=k.brand_id';
  const [stages, followUps, pending] = await Promise.all([
    canKol(user) ? db.all(`SELECT c.status, COUNT(*)::int AS count ${kolJoin} WHERE k.deleted_at IS NULL AND ${match} GROUP BY c.status`, ...args) : [],
    canKol(user) ? db.all(`SELECT c.id, c.kol_id, c.campaign, k.name, c.follow_up_on::text AS due ${kolJoin}
      WHERE k.deleted_at IS NULL AND ${match} AND c.status IN ('prospect','contacted','negotiating') AND c.follow_up_on<=?::date
      ORDER BY c.follow_up_on, c.id LIMIT 5`, ...args, today) : [],
    db.get(`SELECT COUNT(*)::int AS count FROM responses r JOIN forms f ON f.id=r.form_id JOIN brands b ON b.id=f.brand_id
      LEFT JOIN shipments s ON s.response_id=r.id WHERE r.deleted_at IS NULL AND f.deleted_at IS NULL AND ${match} AND COALESCE(s.status, 'pending')='pending'`, ...args),
  ]);
  const pendingKol = canKol(user) ? await db.get(`SELECT COUNT(*)::int AS count FROM shipments s JOIN kols k ON k.id=s.kol_id
    JOIN brands b ON b.id=k.brand_id WHERE k.deleted_at IS NULL AND s.status='pending' AND ${match}`, ...args) : null;
  return { stages, followUps, pending: pending.count + (pendingKol?.count ?? 0), today };
}

export default async function OverviewPage({ searchParams }) {
  const user = await requireAffiliate();
  const isAdmin = user.role === 'admin';
  const sp = await searchParams;
  const range = RANGES.some((r) => r.value === sp.range) ? sp.range : '30';
  const brands = isAdmin ? await db.all('SELECT id, name FROM brands WHERE workspace_id=? ORDER BY name', user.workspace_id) : [];
  const brand = isAdmin ? brands.find((b) => String(b.id) === sp.brand) : null;
  const [o, ops] = await Promise.all([buildOverview(user, { range, brandId: brand?.id }), operationSummary(user, brand?.id)]);
  const scopeName = isAdmin ? (brand ? brand.name : 'Semua brand') : user.brand_name;
  const rangeHref = (r) => '?' + new URLSearchParams({ range: r, ...(brand ? { brand: brand.id } : {}) });

  return (
    <>
      <PageHeader title="Dashboard" metadata={scopeName} subtitle="Pantau jawaban affiliate, pengiriman, dan tindak lanjut kerja sama." />

      <div className="row dashboard-filter">
        <nav className="seg" aria-label="Rentang waktu">
          {RANGES.map((r) => (
            <Link key={r.value} href={rangeHref(r.value)} className={r.value === range ? 'active' : undefined} aria-current={r.value === range ? 'true' : undefined}>{r.label}</Link>
          ))}
        </nav>
        {isAdmin && (
          <form method="get" className="row">
            <input type="hidden" name="range" value={range} />
            <select name="brand" defaultValue={brand?.id || ''} aria-label="Filter brand" style={{ width: 'auto', minWidth: 200 }}>
              <option value="">Semua brand</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <button>Terapkan</button>
          </form>
        )}
      </div>

      <div className="dashboard-kpis">
        <SurfaceCard className="stat">
          <p className="metric-top"><span className="metric-icon"><WorkspaceIcon name="activity" /></span>Jawaban masuk</p>
          <p className="stat-value">{fmtNum(o.total)}</p>
          <StatDelta total={o.total} prev={o.prev} days={o.days} />
        </SurfaceCard>
        <SurfaceCard className="stat">
          <p className="metric-top"><span className="metric-icon"><WorkspaceIcon name="people" /></span>Affiliate unik</p>
          <p className="stat-value">{fmtNum(o.affiliates)}</p>
          <p className="stat-delta">dihitung dari nomor WhatsApp</p>
        </SurfaceCard>
        <SurfaceCard className="stat">
          <p className="metric-top"><span className="metric-icon"><WorkspaceIcon name="package" /></span>Barang dikirim</p>
          <p className="stat-value">{fmtNum(o.shipped)}</p>
          <p className="stat-delta">{pct(o.shipped, o.total)}% dari jawaban masuk</p>
        </SurfaceCard>
        <SurfaceCard className="stat">
          <p className="metric-top"><span className="metric-icon"><WorkspaceIcon name="play" /></span>Konten tayang</p>
          <p className="stat-value">{fmtNum(o.posted)}</p>
          <p className="stat-delta">{pct(o.posted, o.shipped)}% dari barang dikirim</p>
        </SurfaceCard>
      </div>

      <FormWorkspace sidebar={<>
        {canKol(user) && <SurfaceCard><h2>Follow-up KOL</h2>
          {ops.followUps.length ? <ul className="answers">{ops.followUps.map((row) => <li key={row.id}><span><Link href={`/dashboard/kol/${row.kol_id}/kerja-sama/${row.id}`}>{row.name}</Link><br /><span className="muted">{row.campaign}</span></span><StatusBadge tone={row.due < ops.today ? 'rose' : 'amber'}>{row.due < ops.today ? 'Lewat jadwal' : 'Hari ini'}</StatusBadge></li>)}</ul> : <p className="muted">Tidak ada follow-up yang jatuh tempo.</p>}
          <Link href="/dashboard/kol">Buka daftar KOL</Link>
        </SurfaceCard>}
        <SurfaceCard className="stat"><h2>Pengiriman tertunda</h2><p className="stat-value">{fmtNum(ops.pending)}</p><p className="muted">Belum diproses, dari semua periode</p><Link href="/dashboard/shipments?status=pending">Lihat pengiriman</Link></SurfaceCard>
        <SurfaceCard><h2>Aktivitas terbaru</h2>
          {o.activity.length ? <ul className="answers">{o.activity.map((a) => <li key={a.key}><span><Link href={`/dashboard/shipments/${a.responseId}`}>{a.who}</Link><br /><span className="muted">{a.what}</span> {a.status && <StatusTag status={a.status} />}</span><time className="muted">{fmtUtc(a.at)}</time></li>)}</ul> : <p className="muted">Belum ada aktivitas.</p>}
        </SurfaceCard>
      </>}>
      <div className="panel">
        <h2 style={{ marginBottom: 4 }}>Jawaban per {o.step === 7 ? 'minggu' : 'hari'}</h2>
        <p className="muted">Semua form {scopeName === 'Semua brand' ? 'dari semua brand' : scopeName}. Tanggal dalam UTC.</p>
        <TrendChart buckets={o.buckets} weekly={o.step === 7} />
        <details className="table-view">
          <summary>Lihat sebagai tabel</summary>
          {o.total === 0 ? (
            <p className="muted">Belum ada jawaban pada rentang ini.</p>
          ) : (
            <table>
              <thead><tr><th>{o.step === 7 ? 'Minggu mulai' : 'Tanggal'}</th><th className="num">Jawaban</th></tr></thead>
              <tbody>
                {o.buckets.filter((b) => b.count > 0).reverse().map((b) => (
                  <tr key={b.date}><td>{b.date}</td><td className="num">{b.count}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </details>
      </div>

      {canKol(user) && <SurfaceCard><div className="row between"><h2>Pipeline kerja sama KOL</h2><Link href="/dashboard/kol">Lihat KOL</Link></div>
        <dl className="workspace-metrics pipeline-metrics">{pipeline.map((status) => <div key={status}><dt>{COLLABORATION_STATUSES[status]}</dt><dd>{fmtNum(ops.stages.find((stage) => stage.status === status)?.count ?? 0)}</dd></div>)}</dl>
      </SurfaceCard>}

      {o.total === 0 ? (
        <div className="panel"><p className="muted" style={{ margin: 0 }}>Belum ada jawaban pada rentang ini. Bagikan link form ke affiliate, lalu progres pengiriman dan rekap per brand/form akan muncul di sini.</p></div>
      ) : (
        <div className="q-grid" style={{ marginBottom: 24 }}>
          <section className="panel">
            <h2 style={{ marginBottom: 2 }}>Progres pengiriman barang</h2>
            <p className="muted">Berapa pengisi yang sudah mencapai tiap tahap (persentase dari jawaban masuk).</p>
            <BarList rows={o.funnel} total={o.total} />
            {o.returned > 0 && <p className="error" style={{ margin: '14px 0 0' }}>{fmtNum(o.returned)} pengiriman gagal / dikembalikan.</p>}
            <Link href="/dashboard/shipments" className="more-link">Buka menu Pengiriman</Link>
          </section>

          {isAdmin && !brand ? (
            <section className="panel">
              <h2 style={{ marginBottom: 2 }}>Jawaban per brand</h2>
              <p className="muted">{o.byBrand.length} brand menerima jawaban pada rentang ini.</p>
              <BarList rows={o.byBrand} total={o.total} />
            </section>
          ) : (
            <section className="panel">
              <h2 style={{ marginBottom: 2 }}>Jawaban per form</h2>
              <p className="muted">{o.byForm.length} form menerima jawaban pada rentang ini.</p>
              <BarList rows={o.byForm} total={o.total} />
            </section>
          )}

          {isAdmin && !brand && (
            <section className="panel">
              <h2 style={{ marginBottom: 2 }}>Jawaban per form</h2>
              <p className="muted">Form dengan jawaban terbanyak.</p>
              <BarList rows={o.byForm} total={o.total} />
            </section>
          )}

        </div>
      )}
      </FormWorkspace>
    </>
  );
}
