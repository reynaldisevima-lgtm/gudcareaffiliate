'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const sections = {
  forms: ['Form', '/dashboard/forms'],
  shipments: ['Pengiriman', '/dashboard/shipments'],
  kol: ['KOL', '/dashboard/kol'],
  brands: ['Brand & akun', '/dashboard/brands'],
  log: ['Log aktivitas'],
  pengaturan: ['Pengaturan aplikasi'],
  panduan: ['Panduan admin'],
  workspaces: ['Semua workspace'],
};

export default function WorkspaceBreadcrumbs({ current }) {
  const path = usePathname();
  if (!path?.startsWith('/dashboard')) return null;
  const [, , module, child, detail] = path.split('/');
  const section = sections[module];
  const currentLabel = typeof current === 'string' ? current : section?.[0] || 'Dashboard';
  return (
    <nav className="workspace-breadcrumbs" aria-label="Breadcrumb">
      <ol>
        <li><Link href="/dashboard">Workspace</Link></li>
        {child && section?.[1] && <li><Link href={section[1]}>{section[0]}</Link></li>}
        {module === 'kol' && (child === 'penawaran' && detail ? <li><Link href="/dashboard/kol/penawaran">Penawaran KOL</Link></li> : /^\d+$/.test(child) && detail ? <li><Link href={`/dashboard/kol/${child}`}>Profil KOL</Link></li> : null)}
        <li aria-current="page">{currentLabel}</li>
      </ol>
    </nav>
  );
}
