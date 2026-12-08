export const isKolIntakeToken = (token) => typeof token === 'string' && /^[A-Za-z0-9_-]{32}$/.test(token);
export const kolIntakePath = (token) => `/kol/input/${token}`;
export const KOL_INTAKE_SETTINGS_PATH = '/dashboard/kol/link-input';

// The caller wraps the profile and its first collaboration in the same transaction.
export async function insertKolProspect(tx, brandId, value, requestId = null) {
  const { name, phone, campaign, status, platform, rate_card_amount, sow, notes } = value;
  const kol = await tx.get(
    `INSERT INTO kols (brand_id, name, phone, is_prospect, kol_intake_request_id) VALUES (?, ?, ?, true, ?)
     ON CONFLICT (kol_intake_request_id) DO NOTHING RETURNING id`,
    brandId, name, phone, requestId
  );
  if (kol) {
    await tx.run(
      `INSERT INTO kol_collaborations (kol_id, campaign, status, platform, rate_card_amount, sow, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      kol.id, campaign, status, platform, String(rate_card_amount), sow, notes
    );
  }
  return kol;
}
