import { readKolProspectForm } from '@/lib/kol-collaboration';

export const isKolIntakeToken = (token) => typeof token === 'string' && /^[A-Za-z0-9_-]{32}$/.test(token);
export const kolIntakePath = (token) => `/kol/input/${token}`;
export const KOL_INTAKE_SETTINGS_PATH = '/dashboard/kol/link-input';
export const MAX_KOL_BATCH = 20;

export function readKolIntakeBatch(fd) {
  const ids = fd.getAll('row_id');
  if (!ids.length) {
    const single = readKolProspectForm(fd);
    return single.error ? single : { values: [single.value] };
  }
  if (ids.length > MAX_KOL_BATCH || new Set(ids).size !== ids.length || ids.some((id) => typeof id !== 'string' || !/^r\d{1,7}$/.test(id))) {
    return { error: `Kirim maksimal ${MAX_KOL_BATCH} entri KOL sekaligus.` };
  }
  const values = [];
  for (const [index, id] of ids.entries()) {
    const result = readKolProspectForm({ get: (field) => fd.get(`${id}_${field}`) });
    if (result.error) return { error: `KOL ${index + 1}: ${result.error}`, rowId: id };
    values.push(result.value);
  }
  return { values };
}

// The caller wraps the profile and its first collaboration in the same transaction.
export async function insertKolProspect(tx, brandId, value, requestId = null, batchSize = null) {
  const { name, phone, campaign, status, platform, rate_card_amount, sow, notes } = value;
  const kol = await tx.get(
    `INSERT INTO kols (brand_id, name, phone, is_prospect, kol_intake_request_id, kol_intake_batch_size) VALUES (?, ?, ?, true, ?, ?)
     ON CONFLICT (kol_intake_request_id) DO NOTHING RETURNING id`,
    brandId, name, phone, requestId, batchSize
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
