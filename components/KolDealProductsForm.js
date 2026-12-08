'use client';

import usePreservedAction from '@/components/usePreservedAction';
import { KOL_DEAL_PRODUCTS, MAX_KOL_DEAL_QUANTITY, kolDealProductsRevision } from '@/lib/kol-deal-products';

export default function KolDealProductsForm({ action, products, hasLink }) {
  const { state, pending, form } = usePreservedAction(action);

  return (
    <form {...form} className="stack">
      <input type="hidden" name="products_revision" value={kolDealProductsRevision(products)} />
      <fieldset className="kol-deal-product-fields stack" disabled={pending}>
        <legend>Produk yang akan dikirim</legend>
        <p className="muted" id="deal-quantity-hint">Isi jumlah dalam pcs. Kosongkan atau isi 0 untuk produk yang tidak dikirim.</p>
        {KOL_DEAL_PRODUCTS.map(({ id, name }) => (
          <div key={id} className="kol-deal-product-field">
            <label htmlFor={`quantity_${id}`}>{name}</label>
            <input
              id={`quantity_${id}`}
              name={`quantity_${id}`}
              type="number"
              inputMode="numeric"
              min="0"
              max={MAX_KOL_DEAL_QUANTITY}
              step="1"
              aria-describedby="deal-quantity-hint"
              defaultValue={products.find((product) => product.id === id)?.quantity ?? ''}
            />
          </div>
        ))}
      </fieldset>
      <div className="row">
        <button className="primary" disabled={pending}>{pending ? 'Menyimpan...' : hasLink ? 'Simpan produk' : 'Simpan produk & buat link'}</button>
        {state?.error && <p className="error" role="alert">{state.error}</p>}
        {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      </div>
    </form>
  );
}
