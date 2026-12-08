import Link from 'next/link';
import { canAffiliate, requireOwner } from '@/lib/auth';
import { db } from '@/lib/db';
import { fmtNum } from '@/lib/format';
import PageHeader from '@/components/PageHeader';
import { StatusBadge, SurfaceCard } from '@/components/WorkspaceUI';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Semua workspace' };

// Khusus pemilik platform: daftar workspace project leader beserta ukurannya (tanpa membuka isi datanya).
export default async function WorkspacesPage() {
  const owner = await requireOwner();
  const rows = await db.all(
    `SELECT w.id, w.name, w.created_at,
            (SELECT string_agg(u.email, ', ' ORDER BY u.id) FROM users u WHERE u.workspace_id=w.id AND u.role='admin') AS admins,
            (SELECT COUNT(*)::int FROM brands b WHERE b.workspace_id=w.id) AS brands,
            (SELECT COUNT(*)::int FROM users u LEFT JOIN brands b ON b.id=u.brand_id WHERE COALESCE(u.workspace_id,b.workspace_id)=w.id) AS members,
            (SELECT COUNT(*)::int FROM forms f JOIN brands b ON b.id=f.brand_id WHERE b.workspace_id=w.id AND f.deleted_at IS NULL) AS forms,
            (SELECT COUNT(*)::int FROM responses r JOIN forms f ON f.id=r.form_id JOIN brands b ON b.id=f.brand_id
               WHERE b.workspace_id=w.id AND r.deleted_at IS NULL AND f.deleted_at IS NULL) AS responses,
            (SELECT MAX(a.created_at) FROM audit_logs a WHERE a.workspace_id=w.id) AS last_activity
     FROM workspaces w ORDER BY w.id`
  );
  return (
    <>
      <PageHeader title="Semua workspace" subtitle="Project leader yang mendaftar sendiri mendapat workspace terpisah. Halaman ini hanya terlihat oleh pemilik platform." />
      <div className="workspace-grid">
        {rows.map((w) => <SurfaceCard className="stack" key={w.id}>
          <div><h2>{w.name}</h2><StatusBadge tone={w.id === owner.workspace_id ? 'rose' : 'neutral'}>{w.id === owner.workspace_id ? 'Workspace kamu' : 'Workspace project leader'}</StatusBadge></div>
          <p className="muted" style={{ overflowWrap: 'anywhere' }}>{w.admins || 'Belum ada admin'}</p>
          <dl className="workspace-metrics">{[['Anggota', w.members], ['Brand', w.brands], ['Form', w.forms], ['Jawaban', w.responses]].map(([label, total]) => <div key={label}><dt>{label}</dt><dd>{fmtNum(total)}</dd></div>)}</dl>
          <p className="muted">Dibuat <time>{w.created_at.slice(0, 10)}</time><br />Aktivitas terakhir <time>{w.last_activity ? `${w.last_activity.slice(0, 16)} UTC` : '—'}</time></p>
          {w.id === owner.workspace_id && <Link className="btn" href={canAffiliate(owner) ? '/dashboard' : '/dashboard/kol'}>Buka workspace</Link>}
        </SurfaceCard>)}
      </div>
    </>
  );
}
