'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { audit } from '@/lib/audit';
import { brandScope, requireKol } from '@/lib/auth';
import { db } from '@/lib/db';
import { isKolRateToken, KOL_RATE_PATH, parseKolRateId, readKolRateOffer } from '@/lib/kol-rates';

function offerValues({ name, handle, platform, cooperation, duration, amount, notes, rate_card_url }) {
  return [name, handle, platform, cooperation, duration, amount, notes, rate_card_url];
}

export async function manageKolRateLink(brandId, currentToken, _prev, _fd) {
  const user = await requireKol();
  const scope = brandScope(user);
  const id = parseKolRateId(String(brandId));
  if (!id || (currentToken !== null && !isKolRateToken(currentToken))) return { error: 'Link formulir tidak valid.' };

  const token = randomBytes(24).toString('base64url');
  const brand = await db.get(
    `UPDATE brands b SET kol_rate_token=?
     WHERE b.id=? AND ${scope.sql} AND b.kol_rate_token IS NOT DISTINCT FROM ?
     RETURNING b.name`,
    token, id, ...scope.args, currentToken
  );
  if (!brand) return { error: 'Link formulir tidak bisa diperbarui. Muat ulang halaman dan coba lagi.' };

  const verb = currentToken ? 'Mengganti' : 'Membuat';
  await audit(user, {
    action: currentToken ? 'kol.rate_link_rotate' : 'kol.rate_link_create',
    summary: `${verb} link formulir penawaran KOL untuk ${brand.name}`,
    brandId: id,
    target: { type: 'brand', id },
  });
  revalidatePath(KOL_RATE_PATH);
  return { ok: currentToken ? 'Link formulir diganti.' : 'Link formulir dibuat.' };
}

export async function submitPublicKolRateOffer(token, _prev, fd) {
  const invalidLink = { error: 'Link formulir sudah tidak berlaku. Minta link terbaru ke tim brand.' };
  if (!isKolRateToken(token)) return invalidLink;
  if (fd.get('website')) return { ok: true };

  const offer = readKolRateOffer(fd);
  if (offer.error) return offer;

  const result = await db.tx(async (tx) => {
    const brand = await tx.get('SELECT id, workspace_id FROM brands WHERE kol_rate_token=? FOR SHARE', token);
    if (!brand) return null;
    const saved = await tx.get(
      `INSERT INTO kol_rate_offers (brand_id, name, handle, platform, cooperation, duration, amount, notes, rate_card_url, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'kol') RETURNING id`,
      brand.id, ...offerValues(offer.value)
    );
    return { id: saved.id, brandId: brand.id, workspaceId: brand.workspace_id };
  });
  if (!result) return invalidLink;

  await audit(null, {
    action: 'kol.rate_offer_create',
    summary: 'KOL mengirim penawaran melalui formulir publik',
    brandId: result.brandId,
    workspaceId: result.workspaceId,
    target: { type: 'kol_rate_offer', id: result.id },
  });
  revalidatePath(KOL_RATE_PATH);
  return { ok: true };
}

export async function saveTeamKolRateOffer(rawId, _prev, fd) {
  const user = await requireKol();
  const scope = brandScope(user);
  const offer = readKolRateOffer(fd);
  if (offer.error) return offer;

  const values = offerValues(offer.value);
  let saved;
  if (rawId !== null) {
    const id = parseKolRateId(String(rawId));
    if (!id) return { error: 'Penawaran tidak ditemukan.' };
    saved = await db.get(
      `UPDATE kol_rate_offers o SET name=?, handle=?, platform=?, cooperation=?, duration=?, amount=?, notes=?, rate_card_url=?
       FROM brands b WHERE o.id=? AND o.source='team' AND b.id=o.brand_id AND ${scope.sql}
       RETURNING o.id, o.brand_id`,
      ...values, id, ...scope.args
    );
    if (!saved) return { error: 'Penawaran ini tidak bisa diubah.' };
  } else {
    const brandId = user.role === 'admin' ? parseKolRateId(fd.get('brand_id')) : user.brand_id;
    if (!brandId) return { error: 'Pilih brand untuk penawaran ini.', field: 'brand_id' };
    saved = await db.get(
      `INSERT INTO kol_rate_offers (brand_id, name, handle, platform, cooperation, duration, amount, notes, rate_card_url, source)
       SELECT b.id, ?::text, ?::text, ?::text, ?::text, ?::text, ?::bigint, ?::text, ?::text, 'team'
       FROM brands b WHERE b.id=? AND ${scope.sql}
       RETURNING id, brand_id`,
      ...values, brandId, ...scope.args
    );
    if (!saved) return { error: 'Brand tidak tersedia untuk akun ini.', field: 'brand_id' };
  }

  await audit(user, {
    action: rawId === null ? 'kol.rate_offer_create' : 'kol.rate_offer_update',
    summary: `${rawId === null ? 'Menambahkan' : 'Mengubah'} penawaran KOL ${offer.value.name}`,
    brandId: saved.brand_id,
    target: { type: 'kol_rate_offer', id: saved.id },
  });
  revalidatePath(KOL_RATE_PATH);
  redirect(user.role === 'admin' ? `${KOL_RATE_PATH}?brand=${saved.brand_id}` : KOL_RATE_PATH);
}
