import { notFound } from 'next/navigation';
import PublicShell from '@/components/PublicShell';
import KolDealForm from '@/components/KolDealForm';
import { parseStyle } from '@/lib/brandStyle';
import { db } from '@/lib/db';
import { isKolDealToken } from '@/lib/kol-deal';
import { getSettings, publicApp } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Data pengiriman dan invoice KOL',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function KolDealPage({ params }) {
  const { token } = await params;
  if (!isKolDealToken(token)) notFound();

  const deal = await db.get(
    `SELECT c.campaign, c.deal_products, b.name AS brand_name, b.logo, b.color, b.style, b.workspace_id,
            s.collaboration_id IS NOT NULL AS submitted
     FROM kol_collaborations c JOIN kols k ON k.id=c.kol_id JOIN brands b ON b.id=k.brand_id
     LEFT JOIN kol_deal_submissions s ON s.collaboration_id=c.id
     WHERE c.deal_token=? AND c.status='agreed' AND k.deleted_at IS NULL`,
    token
  );
  if (!deal) notFound();

  return (
    <PublicShell
      app={publicApp(await getSettings(deal.workspace_id))}
      brand={{ name: deal.brand_name, logo: deal.logo, color: deal.color }}
      style={parseStyle(deal.style)}
    >
      <h1>Data pengiriman dan invoice</h1>
      <p style={{ overflowWrap: 'anywhere' }}>{deal.campaign}</p>
      <KolDealForm token={token} submitted={deal.submitted} initialProducts={deal.deal_products} />
    </PublicShell>
  );
}
