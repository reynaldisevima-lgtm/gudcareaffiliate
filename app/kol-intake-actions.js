'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { brandScope, requireKol } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { db } from '@/lib/db';
import { COLLABORATION_STATUSES, readKolProspectForm } from '@/lib/kol-collaboration';
import { insertKolProspect, isKolIntakeToken, KOL_INTAKE_SETTINGS_PATH } from '@/lib/kol-intake';

export async function manageKolIntakeLink(brandId, currentToken, _previous, fd) {
  const user = await requireKol();
  const scope = brandScope(user);
  const id = Number(brandId);
  const operation = fd.get('operation');
  if (!Number.isInteger(id) || id < 1 || (currentToken !== null && !isKolIntakeToken(currentToken))) {
    return { error: 'Pengaturan link tidak valid.' };
  }
  if (currentToken ? !['rotate', 'disable'].includes(operation) : operation !== 'create') {
    return { error: 'Pilih tindakan yang tersedia.' };
  }
  const token = operation === 'disable' ? null : randomBytes(24).toString('base64url');
  const brand = await db.get(
    `UPDATE brands b SET kol_intake_token=? WHERE b.id=? AND ${scope.sql}
     AND b.kol_intake_token IS NOT DISTINCT FROM ? RETURNING b.name`,
    token, id, ...scope.args, currentToken
  );
  if (!brand) return { error: 'Link sudah berubah atau brand tidak tersedia. Muat ulang halaman.' };

  const verb = { create: 'Membuat', rotate: 'Mengganti', disable: 'Menonaktifkan' }[operation];
  await audit(user, { action: 'kol.intake_link', summary: `${verb} link input tim KOL untuk ${brand.name}`, brandId: id, target: { type: 'brand', id } });
  revalidatePath(KOL_INTAKE_SETTINGS_PATH);
  return { ok: { create: 'Link input siap dibagikan.', rotate: 'Link input diganti.', disable: 'Link input dinonaktifkan.' }[operation] };
}

export async function submitKolIntake(token, requestId, _previous, fd) {
  const invalidLink = { error: 'Link input sudah tidak aktif. Minta link terbaru kepada pengelola Gudcare.' };
  if (!isKolIntakeToken(token) || typeof requestId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/.test(requestId)) return invalidLink;
  if (fd.get('website')) return { done: true };
  const result = readKolProspectForm(fd);
  if (result.error) return result;

  const saved = await db.tx(async (t) => {
    const brand = await t.get('SELECT id, workspace_id FROM brands WHERE kol_intake_token=? FOR SHARE', token);
    if (!brand) return null;
    const kol = await insertKolProspect(t, brand.id, result.value, requestId);
    return { brand, kol };
  });
  if (!saved) return invalidLink;

  if (saved.kol) {
    const { name, status } = result.value;
    await audit(null, {
      action: 'kol.intake_submit', summary: `Mencatat KOL ${name} melalui link tim (${COLLABORATION_STATUSES[status]})`,
      target: { type: 'kol', id: saved.kol.id }, brandId: saved.brand.id, workspaceId: saved.brand.workspace_id,
    });
    revalidatePath('/dashboard', 'layout');
  }
  return { done: true };
}
