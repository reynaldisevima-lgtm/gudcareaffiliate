export const KOL_DEAL_PRODUCTS = [
  { id: 'goatsmilk-soap', name: 'Penatubaby Sabun Goatsmilk' },
  { id: 'oatmilk-serum', name: 'Penatubaby Serum Oatmilk' },
  { id: 'horse-milk-shampoo', name: 'Penatubaby Sampoo Susu kuda' },
];

export const MAX_KOL_DEAL_QUANTITY = 999;

export function readKolDealProducts(fd) {
  const products = [];
  for (const product of KOL_DEAL_PRODUCTS) {
    const raw = fd.get(`quantity_${product.id}`);
    if (raw == null || raw === '') continue;
    if (typeof raw !== 'string' || !/^\d{1,3}$/.test(raw)) {
      return { error: `Isi jumlah ${product.name} dengan angka bulat 0–${MAX_KOL_DEAL_QUANTITY}.` };
    }
    const quantity = Number(raw);
    if (quantity > 0) products.push({ ...product, quantity });
  }
  return products.length ? { products } : { error: 'Isi jumlah minimal satu produk.' };
}

export const kolDealProductsRevision = (products) => products.map(({ id, quantity }) => `${id}:${quantity}`).join(',');
