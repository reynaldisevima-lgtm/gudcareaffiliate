'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireUser, getAccessibleKol } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { db } from '@/lib/db';
import { isKolDealToken, readKolDealSubmission } from '@/lib/kol-deal';
import { kolDealProductsRevision, readKolDealProducts } from '@/lib/kol-deal-products';

const unavailable = 'Link pengisian sudah tidak aktif.';
const collaborationPath = (kolId, collaborationId) => `/dashboard/kol/${kolId}/kerja-sama/${collaborationId}`;
const productsUpdated = (products) => ({ error: 'Tim brand memperbarui daftar produk. Periksa lagi produknya, lalu kirim kembali.', products });

export async function saveKolDealProducts(kolId, collaborationId, _previous, fd) {
  const user = await requireUser();
  const kol = await getAccessibleKol(user, kolId);
  if (!kol) return { error: 'KOL tidak ditemukan.' };
  const selection = readKolDealProducts(fd);
  if (selection.error) return selection;
  const { products } = selection;

  const result = await db.tx(async (t) => {
    const active = await t.get('SELECT id FROM kols WHERE id=? AND brand_id=? AND deleted_at IS NULL FOR UPDATE', kol.id, kol.brand_id);
    if (!active) return null;
    const collaboration = await t.get(
      `SELECT c.id, c.deal_token, c.deal_products,
              EXISTS (SELECT 1 FROM kol_deal_submissions s WHERE s.collaboration_id=c.id) AS submitted
       FROM kol_collaborations c WHERE c.id=? AND c.kol_id=? AND c.status='agreed' FOR UPDATE OF c`,
      Number(collaborationId), kol.id
    );
    if (!collaboration) return null;
    const savedRevision = kolDealProductsRevision(collaboration.deal_products);
    const changed = kolDealProductsRevision(products) !== savedRevision;
    if (changed && collaboration.submitted && savedRevision) {
      return { error: 'Daftar produk terkunci setelah data dari KOL diterima.' };
    }
    if (changed && fd.get('products_revision') !== savedRevision) {
      return { error: 'Daftar produk sudah diubah. Muat ulang halaman untuk melihat jumlah terbaru.' };
    }

    const created = !collaboration.deal_token;
    const token = collaboration.deal_token || randomBytes(24).toString('base64url');
    if (changed || created) {
      await t.run('UPDATE kol_collaborations SET deal_token=?, deal_products=?::text::jsonb WHERE id=?', token, JSON.stringify(products), collaboration.id);
    }
    return { token, created, changed };
  });
  if (!result) return { error: 'Ubah status kerja sama menjadi Deal untuk menyimpan produk dan membuat link.' };
  if (result.error) return result;

  if (result.changed || result.created) {
    await audit(user, {
      action: result.created ? 'kol.deal_link_create' : 'kol.deal_products_update',
      summary: result.created ? 'Menyimpan produk dan membuat link pengisian KOL' : 'Mengubah jumlah produk kiriman KOL',
      brandId: kol.brand_id,
      target: { type: 'kol', id: kol.id },
      details: { collaborationId: Number(collaborationId), products },
    });
    revalidatePath(`/kol/deal/${result.token}`);
  }
  revalidatePath(collaborationPath(kol.id, collaborationId));
  return { ok: result.created ? 'Produk tersimpan. Link pengisian siap dibagikan.' : 'Daftar produk tersimpan.' };
}

export async function submitKolDeal(token, _previous, fd) {
  if (!isKolDealToken(token)) return { error: unavailable };
  const existing = await db.get(
    `SELECT c.id, c.kol_id, c.deal_products, s.collaboration_id IS NOT NULL AS submitted
     FROM kol_collaborations c JOIN kols k ON k.id=c.kol_id
     LEFT JOIN kol_deal_submissions s ON s.collaboration_id=c.id
     WHERE c.deal_token=? AND c.status='agreed' AND k.deleted_at IS NULL`,
    token
  );
  if (!existing) return { error: unavailable };
  if (existing.submitted) return { done: true };

  const revision = fd.get('products_revision') ?? '';
  if (revision !== kolDealProductsRevision(existing.deal_products)) return productsUpdated(existing.deal_products);
  const submission = await readKolDealSubmission(fd);
  if (submission.error) return { error: submission.error, products: existing.deal_products };
  const { recipientName, phone, email, address, invoiceName, invoiceMime, invoiceData } = submission.value;

  const result = await db.tx(async (t) => {
    const kol = await t.get(
      `SELECT k.id, k.brand_id, b.workspace_id FROM kols k JOIN brands b ON b.id=k.brand_id
       WHERE k.id=? AND k.deleted_at IS NULL FOR UPDATE OF k`,
      existing.kol_id
    );
    if (!kol) return null;
    const collaboration = await t.get(
      "SELECT id, deal_products FROM kol_collaborations WHERE id=? AND kol_id=? AND deal_token=? AND status='agreed' FOR UPDATE",
      existing.id, kol.id, token
    );
    if (!collaboration) return null;
    if (revision !== kolDealProductsRevision(collaboration.deal_products)) return productsUpdated(collaboration.deal_products);
    const inserted = await t.get(
      `INSERT INTO kol_deal_submissions
       (collaboration_id, recipient_name, phone, email, address, invoice_name, invoice_mime, invoice_data)
       VALUES (?,?,?,?,?,?,?,?) ON CONFLICT (collaboration_id) DO NOTHING RETURNING collaboration_id`,
      collaboration.id, recipientName, phone, email, JSON.stringify(address), invoiceName, invoiceMime, invoiceData
    );
    return { kol, inserted };
  });
  if (!result) return { error: unavailable };
  if (result.error) return result;

  if (result.inserted) {
    await audit(null, {
      action: 'kol.deal_submit',
      summary: 'Menerima data pengiriman dan invoice untuk kerja sama KOL',
      brandId: result.kol.brand_id,
      workspaceId: result.kol.workspace_id,
      target: { type: 'kol', id: result.kol.id },
      details: { collaborationId: existing.id },
    });
  }
  revalidatePath(collaborationPath(existing.kol_id, existing.id));
  revalidatePath(`/dashboard/kol/${existing.kol_id}`);
  return { done: true };
}

export async function applyKolDealShipping(kolId, collaborationId) {
  const user = await requireUser();
  const kol = await getAccessibleKol(user, kolId);
  if (!kol) return { error: 'KOL tidak ditemukan.' };

  const result = await db.tx(async (t) => {
    const profile = await t.get(
      'SELECT phone, email, address FROM kols WHERE id=? AND brand_id=? AND deleted_at IS NULL FOR UPDATE',
      kol.id, kol.brand_id
    );
    if (!profile) return null;
    const submission = await t.get(
      `SELECT s.recipient_name, s.phone, s.email, s.address FROM kol_deal_submissions s
       JOIN kol_collaborations c ON c.id=s.collaboration_id WHERE c.id=? AND c.kol_id=?`,
      Number(collaborationId), kol.id
    );
    if (!submission) return null;

    const email = submission.email || profile.email;
    const address = JSON.stringify({ ...JSON.parse(submission.address), recipient: submission.recipient_name });
    if (profile.phone === submission.phone && profile.email === email && profile.address === address) {
      return { updated: false };
    }
    await t.run('UPDATE kols SET phone=?, email=?, address=?, updated_at=utc_now() WHERE id=?', submission.phone, email, address, kol.id);
    return { updated: true };
  });
  if (!result) return { error: 'Data pengiriman dari KOL tidak ditemukan.' };

  if (result.updated) {
    await audit(user, {
      action: 'kol.deal_apply_shipping',
      summary: 'Menyalin kontak dan alamat pengiriman dari kerja sama ke profil KOL',
      brandId: kol.brand_id,
      target: { type: 'kol', id: kol.id },
      details: { collaborationId: Number(collaborationId) },
    });
    revalidatePath(`/dashboard/kol/${kol.id}`);
  }
  return { ok: result.updated ? 'Kontak dan alamat sudah disalin ke profil KOL.' : 'Profil KOL sudah memakai data pengiriman ini.' };
}
