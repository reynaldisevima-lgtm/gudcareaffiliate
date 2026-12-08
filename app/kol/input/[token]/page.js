import { randomUUID } from 'node:crypto';
import { notFound } from 'next/navigation';
import { submitKolIntake } from '@/app/kol-intake-actions';
import KolProspectForm from '@/components/KolProspectForm';
import PublicShell from '@/components/PublicShell';
import { parseStyle } from '@/lib/brandStyle';
import { db } from '@/lib/db';
import { isKolIntakeToken, kolIntakePath } from '@/lib/kol-intake';
import { getSettings, publicApp } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Input data KOL', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function KolIntakePage({ params }) {
  const { token } = await params;
  if (!isKolIntakeToken(token)) notFound();
  const brand = await db.get('SELECT name, logo, color, style, workspace_id FROM brands WHERE kol_intake_token=?', token);
  if (!brand) notFound();

  return (
    <PublicShell app={publicApp(await getSettings(brand.workspace_id))} brand={brand} style={parseStyle(brand.style)}>
      <h1>Input data KOL</h1>
      <p>Catat penawaran dan progress KOL untuk {brand.name}.</p>
      <div className="panel">
        <KolProspectForm action={submitKolIntake.bind(null, token, randomUUID())} publicPath={kolIntakePath(token)} />
      </div>
    </PublicShell>
  );
}
