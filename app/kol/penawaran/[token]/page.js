import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import KolRateForm from '@/components/KolRateForm';
import { submitPublicKolRateOffer } from '@/app/kol-rate-actions';
import { parseStyle } from '@/lib/brandStyle';
import { db } from '@/lib/db';
import { isKolRateToken } from '@/lib/kol-rates';
import { getSettings, publicApp } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Penawaran KOL',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function PublicKolRatePage({ params }) {
  const { token } = await params;
  if (!isKolRateToken(token)) notFound();
  const brand = await db.get(
    'SELECT name, logo, color, style, workspace_id FROM brands WHERE kol_rate_token=?', token
  );
  if (!brand) notFound();

  return (
    <PublicShell app={publicApp(await getSettings(brand.workspace_id))} brand={brand} style={parseStyle(brand.style)} cover={null}>
      <h1>Penawaran KOL</h1>
      <p>Isi harga dan rincian kerja sama yang kamu tawarkan kepada {brand.name}.</p>
      <div className="panel">
        <KolRateForm action={submitPublicKolRateOffer.bind(null, token)} publicPath={`/kol/penawaran/${token}`} />
      </div>
    </PublicShell>
  );
}
