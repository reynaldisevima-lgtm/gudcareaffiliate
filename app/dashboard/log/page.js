import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { ACTIONS, KINDS } from '@/lib/audit';
import { fmtUtc } from '@/lib/format';
import { restoreForm, restoreResponse, revertForm, restoreKol } from '@/app/actions';
import PageHeader from '@/components/PageHeader';
import ConfirmButton from '@/components/ConfirmButton';
import { DataTableToolbar, SearchField, StatusBadge, SurfaceCard } from '@/components/WorkspaceUI';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Log aktivitas' };

const PAGE = 50;
const MODULES = { form: 'Form', response: 'Jawaban', shipment: 'Pengiriman', kol: 'KOL', brand: 'Brand', user: 'Akun', settings: 'Pengaturan', workspace: 'Workspace' };
const ACTION_TONES = { buat: 'green', ubah: 'blue', hapus: 'rose', pulih: 'purple', unduh: 'amber' };

function Changes({ changes }) {
  if (!changes?.length) return null;
  return (
    <ul className="log-changes">
      {changes.map((c, i) => (
        <li key={i}>
          <strong>{c.field}</strong>
          {c.list ? <>: {c.list.join(', ')}</> : null}
          {c.from !== undefined ? <>: <del>{c.from || '(kosong)'}</del> → <ins>{c.to || '(kosong)'}</ins></> : c.to && !c.list ? <>: {c.to}</> : null}
        </li>
      ))}
    </ul>
  );
}

export default async function AuditLogPage({ searchParams }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const kind = KINDS.some((k) => k.value === sp.kind) ? sp.kind : '';
  const module = typeof sp.module === 'string' && Object.hasOwn(MODULES, sp.module) ? sp.module : '';
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 100) : '';
  const brands = await db.all('SELECT id, name FROM brands WHERE workspace_id=? ORDER BY name', admin.workspace_id);
  const brand = brands.find((b) => String(b.id) === sp.brand);
  const before = Number(sp.before) || null;

  const where = [admin.is_owner ? '(workspace_id=? OR workspace_id IS NULL)' : 'workspace_id=?'];
  const args = [admin.workspace_id];
  if (kind) {
    const actions = Object.entries(ACTIONS).filter(([, a]) => a.kind === kind).map(([k]) => k);
    where.push(`action IN (${actions.map(() => '?').join(',')})`);
    args.push(...actions);
  }
  if (brand) { where.push('brand_id=?'); args.push(brand.id); }
  if (module) { where.push('action LIKE ?'); args.push(`${module}.%`); }
  if (q) { where.push('(summary ILIKE ? OR actor_email ILIKE ? OR actor_name ILIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (before) { where.push('id<?'); args.push(before); }
  const rows = await db.all(
    `SELECT * FROM audit_logs WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ${PAGE + 1}`,
    ...args
  );
  const more = rows.length > PAGE;
  const logs = rows.slice(0, PAGE).map((r) => ({ ...r, details: r.details ? JSON.parse(r.details) : null }));

  // Status terkini target agar tombol Pulihkan/Kembalikan hanya muncul bila masih berlaku.
  const ids = (type) => [...new Set(logs.filter((l) => l.target_type === type && l.target_id).map((l) => l.target_id))];
  const formIds = ids('form');
  const responseIds = ids('response');
  const formState = new Map(
    formIds.length ? (await db.all(`SELECT f.id, f.deleted_at FROM forms f JOIN brands b ON b.id=f.brand_id WHERE b.workspace_id=? AND f.id IN (${formIds.map(() => '?').join(',')})`, admin.workspace_id, ...formIds)).map((f) => [f.id, f]) : []
  );
  const responseState = new Map(
    responseIds.length
      ? (await db.all(`SELECT r.id, r.deleted_at, f.deleted_at AS form_deleted_at FROM responses r JOIN forms f ON f.id=r.form_id JOIN brands b ON b.id=f.brand_id WHERE b.workspace_id=? AND r.id IN (${responseIds.map(() => '?').join(',')})`, admin.workspace_id, ...responseIds)).map((r) => [r.id, r])
      : []
  );
  const kolIds = ids('kol');
  const kolState = new Map(
    kolIds.length ? (await db.all(`SELECT k.id, k.deleted_at FROM kols k JOIN brands b ON b.id=k.brand_id WHERE b.workspace_id=? AND k.id IN (${kolIds.map(() => '?').join(',')})`, admin.workspace_id, ...kolIds)).map((k) => [k.id, k]) : []
  );
  const brandName = new Map(brands.map((b) => [b.id, b.name]));
  const href = (extra) => '?' + new URLSearchParams({ ...(kind ? { kind } : {}), ...(module ? { module } : {}), ...(brand ? { brand: brand.id } : {}), ...(q ? { q } : {}), ...extra });

  function Action({ l }) {
    const f = l.target_type === 'form' ? formState.get(l.target_id) : null;
    const r = l.target_type === 'response' ? responseState.get(l.target_id) : null;
    if (l.action === 'form.delete') {
      if (!f) return <span className="muted">Data tidak ada</span>;
      if (!f.deleted_at) return <span className="muted">Sudah dipulihkan</span>;
      return (
        <form action={restoreForm}>
          <input type="hidden" name="id" value={l.target_id} />
          <ConfirmButton className="small" message="Pulihkan form ini beserta semua jawaban, file, dan riwayat pengirimannya?">Pulihkan</ConfirmButton>
        </form>
      );
    }
    if (l.action === 'response.delete') {
      if (!r) return <span className="muted">Data tidak ada</span>;
      if (!r.deleted_at) return <span className="muted">Sudah dipulihkan</span>;
      return (
        <form action={restoreResponse}>
          <input type="hidden" name="id" value={l.target_id} />
          <ConfirmButton className="small" message="Pulihkan jawaban ini beserta file dan riwayat pengirimannya?">Pulihkan</ConfirmButton>
          {r.form_deleted_at && <p className="muted" style={{ margin: '4px 0 0' }}>Form-nya juga terhapus; pulihkan form agar terlihat.</p>}
        </form>
      );
    }
    const k = l.target_type === 'kol' ? kolState.get(l.target_id) : null;
    if (l.action === 'kol.delete') {
      if (!k) return <span className="muted">Data tidak ada</span>;
      if (!k.deleted_at) return <span className="muted">Sudah dipulihkan</span>;
      return (
        <form action={restoreKol}>
          <input type="hidden" name="id" value={l.target_id} />
          <ConfirmButton className="small" message="Pulihkan data KOL ini beserta riwayat pengirimannya?">Pulihkan</ConfirmButton>
        </form>
      );
    }
    if (l.action === 'form.update' && l.details?.before && f && !f.deleted_at) {
      return (
        <form action={revertForm}>
          <input type="hidden" name="log_id" value={l.id} />
          <ConfirmButton className="small" message="Kembalikan judul, deskripsi, pesan, status, dan pertanyaan form ke keadaan sebelum perubahan ini? Jawaban yang sudah masuk tidak terpengaruh.">Kembalikan</ConfirmButton>
        </form>
      );
    }
    if (l.target_type === 'form' && f && !f.deleted_at) return <Link className="btn small" href={`/dashboard/forms/${l.target_id}`}>Buka</Link>;
    if (l.target_type === 'response' && r && !r.deleted_at && !r.form_deleted_at) return <Link className="btn small" href={`/dashboard/shipments/${l.target_id}`}>Buka</Link>;
    if (l.target_type === 'kol' && k && !k.deleted_at) return <Link className="btn small" href={`/dashboard/kol/${l.target_id}`}>Buka</Link>;
    return null;
  }

  return (
    <>
      <PageHeader title="Log aktivitas" subtitle="Siapa melakukan apa dan kapan. Form dan jawaban yang terhapus bisa dipulihkan dari sini." />

      <SurfaceCard className="table-card">
      <DataTableToolbar>
        <SearchField label="Cari log" placeholder="Cari pengguna, email, atau aktivitas" defaultValue={q} />
        <select name="module" defaultValue={module} aria-label="Modul"><option value="">Semua modul</option>{Object.entries(MODULES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        <select name="kind" defaultValue={kind} aria-label="Jenis aktivitas" style={{ width: 'auto' }}>
          <option value="">Semua aktivitas</option>
          {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
        </select>
        <select name="brand" defaultValue={brand?.id || ''} aria-label="Brand" style={{ width: 'auto', minWidth: 180 }}>
          <option value="">Semua brand</option>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button>Terapkan</button>
        {(kind || module || brand || q) && <Link href="/dashboard/log">Hapus filter</Link>}
      </DataTableToolbar>

        {logs.length === 0 ? (
          <p className="muted" style={{ padding: 20, margin: 0 }}>{kind || module || brand || q ? 'Tidak ada aktivitas yang cocok dengan filter.' : 'Belum ada aktivitas tercatat.'}</p>
        ) : (
          <ol className="activity-list" aria-label="Riwayat aktivitas" role="list">
              {logs.map((l) => {
                const a = ACTIONS[l.action] || { label: l.action, kind: 'ubah' };
                const actor = l.actor_name || l.actor_email;
                return (
                  <li key={l.id}>
                    <span className="activity-avatar" aria-hidden="true">{actor ? actor.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() : '—'}</span>
                    <div className="activity-main">
                      <div className="activity-meta"><strong>{actor || 'Tanpa login'}</strong><StatusBadge tone={ACTION_TONES[a.kind]}>{a.label}</StatusBadge><time dateTime={`${l.created_at.replace(' ', 'T')}Z`}>{fmtUtc(l.created_at)}</time></div>
                      {l.actor_email && l.actor_email !== actor && <p className="muted">{l.actor_email}{l.actor_role === 'admin' ? ' · admin' : ''}</p>}
                      <p>{l.summary}</p>
                      {l.brand_id && brandName.get(l.brand_id) && <div className="muted">Brand: {brandName.get(l.brand_id)}{l.ip ? ` · IP ${l.ip}` : ''}</div>}
                      {!l.brand_id && l.ip && <div className="muted">IP {l.ip}</div>}
                      {l.details?.changes?.length > 0 && (
                        <details className="log-details">
                          <summary>Lihat perubahan</summary>
                          <Changes changes={l.details.changes} />
                        </details>
                      )}
                    </div>
                    <div className="activity-actions"><Action l={l} /></div>
                  </li>
                );
              })}
          </ol>
        )}
      </SurfaceCard>
      {more && (
        <p><Link className="btn" href={href({ before: logs[logs.length - 1].id })}>Tampilkan aktivitas lebih lama</Link></p>
      )}
    </>
  );
}
