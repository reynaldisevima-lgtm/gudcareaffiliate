import Link from 'next/link';
import { notFound } from 'next/navigation';
import BarList from '@/components/BarList';
import PageHeader from '@/components/PageHeader';
import TrendChart from '@/components/TrendChart';
import { DataTableToolbar, FormWorkspace, StatusBadge, SurfaceCard } from '@/components/WorkspaceUI';
import { requireKol } from '@/lib/auth';
import { fmtNum } from '@/lib/format';
import { KOL_REPORT_EXPORT, KOL_REPORT_SOURCES, kolReportMetrics, readKolReport } from '@/lib/kol-report';
import { formatKolReportTime } from '@/lib/kol-report-period';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Laporan KOL' };

const PAGE_SIZE = 30;
const statusTones = { contacted: 'blue', negotiating: 'amber', agreed: 'green', declined: 'rose' };
const sourceSplit = { key: 'byLink', base: KOL_REPORT_SOURCES.dashboard, accent: KOL_REPORT_SOURCES.link };

export default async function KolReportPage({ searchParams }) {
  const user = await requireKol();
  const sp = await searchParams;
  const report = await readKolReport(user, sp);
  if (!report) notFound();
  const { rows, period, brands, selected, brandName, statuses, buckets } = report;
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const requestedPage = Number(sp.page);
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(pageCount, requestedPage)) : 1;
  const start = (page - 1) * PAGE_SIZE;
  const params = (extra = {}) => new URLSearchParams({ period: period.kind, date: period.anchor, ...(selected ? { brand: selected.id } : {}), ...extra });

  return (
    <>
      <PageHeader title="Laporan KOL" metadata={brandName} subtitle="Pantau KOL yang dicatat per minggu atau bulan dan progress terakhirnya.">
        <Link className="btn" href="/dashboard/kol">Kembali ke KOL</Link>
        <a className="btn primary" href={`${KOL_REPORT_EXPORT}?${params()}`}>Unduh PDF</a>
      </PageHeader>

      <SurfaceCard className="table-card">
        <DataTableToolbar role={undefined}>
          <select aria-label="Periode laporan" name="period" defaultValue={period.kind}>
            <option value="week">Mingguan</option><option value="month">Bulanan</option>
          </select>
          <input type="date" name="date" aria-label="Tanggal acuan" defaultValue={period.anchor} style={{ width: 'auto' }} />
          {user.role === 'admin' && <select name="brand" aria-label="Filter brand" defaultValue={selected?.id || ''}>
            <option value="">Semua brand</option>
            {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
          </select>}
          <button>Terapkan</button>
        </DataTableToolbar>
        <div className="row between toolbar-actions">
          <strong className="num">{period.label} <span className="muted">WIB</span></strong>
          <nav className="row" aria-label="Pindah periode">
            <Link className="btn small" href={`?${params({ date: period.previous })}`}>Sebelumnya</Link>
            <Link className="btn small" href={`?${params({ date: period.next })}`}>Berikutnya</Link>
          </nav>
        </div>
      </SurfaceCard>

      <div className="dashboard-kpis">
        {kolReportMetrics(report).map(([label, value]) => <SurfaceCard className="stat" key={label}>
          <p className="stat-label">{label}</p><p className="stat-value">{fmtNum(value)}</p>
        </SurfaceCard>)}
      </div>

      <FormWorkspace sidebar={<SurfaceCard><h2>Distribusi progress</h2><BarList rows={Object.values(statuses)} total={rows.length} /></SurfaceCard>}>
        <SurfaceCard>
          <h2>Tren pendataan KOL</h2>
          {rows.length ? <>
            <ul className="kol-trend-legend" aria-label="Sumber pendataan">
              {Object.values(KOL_REPORT_SOURCES).map(({ label, color }) => (
                <li key={label}><span aria-hidden="true" style={{ backgroundColor: color }} />{label}</li>
              ))}
            </ul>
            <TrendChart key={period.from} buckets={buckets} subject="KOL" split={sourceSplit} />
          </> : <p className="muted">Belum ada KOL yang dicatat pada periode ini.</p>}
        </SurfaceCard>
      </FormWorkspace>

      <SurfaceCard className="table-card">
        <div className="row between toolbar-actions">
          <h2 style={{ margin: 0 }}>Rincian KOL</h2><span className="muted num">{fmtNum(rows.length)} entri</span>
        </div>
        {rows.length ? (
          <div className="scroll" role="region" aria-label="Rincian laporan KOL" tabIndex={0}>
            <table>
              <thead><tr><th>Dicatat (WIB)</th><th>Nama</th><th>Brand</th><th>Platform</th><th>Sumber</th><th>Progress</th><th>SOW dan keterangan</th><th className="num">Rate card</th><th className="num">Nominal deal</th></tr></thead>
              <tbody>{rows.slice(start, start + PAGE_SIZE).map((row) => (
                <tr key={row.id}>
                  <td><time dateTime={`${row.created_at.replace(' ', 'T')}Z`}>{formatKolReportTime(row.created_at)}</time></td>
                  <td><Link href={`/dashboard/kol/${row.id}`}>{row.name}</Link></td>
                  <td>{row.brand_name}</td><td>{row.platform || '—'}</td><td>{row.source}</td>
                  <td><StatusBadge tone={statusTones[row.status]}>{statuses[row.status].label}</StatusBadge></td>
                  <td style={{ minWidth: 150, maxWidth: 280, overflowWrap: 'anywhere' }}>
                    {row.sow ? `${row.sow.slice(0, 90)}${row.sow.length > 90 ? '…' : ''}` : '—'}
                    {row.notes && <div className="muted">{row.notes.slice(0, 90)}{row.notes.length > 90 ? '…' : ''}</div>}
                  </td>
                  <td className="num">{row.rate_card_amount == null ? '—' : `Rp${fmtNum(Number(row.rate_card_amount))}`}</td>
                  <td className="num">{row.agreed_amount == null ? '—' : `Rp${fmtNum(Number(row.agreed_amount))}`}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="muted" style={{ margin: 0, padding: 16 }}>Tidak ada entri untuk filter ini.</p>}
        {pageCount > 1 && <nav className="row between toolbar-actions" aria-label="Halaman rincian">
          <span className="muted num">Halaman {page} dari {pageCount}</span>
          <div className="row">
            {page > 1 && <Link className="btn small" href={`?${params({ page: page - 1 })}`}>Halaman sebelumnya</Link>}
            {page < pageCount && <Link className="btn small" href={`?${params({ page: page + 1 })}`}>Halaman berikutnya</Link>}
          </div>
        </nav>}
      </SurfaceCard>
    </>
  );
}
