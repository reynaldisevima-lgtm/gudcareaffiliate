'use client';

import { useState } from 'react';
import { submitKolDeal } from '@/app/kol-deal-actions';
import KolDealProductsList from '@/components/KolDealProductsList';
import usePreservedAction from '@/components/usePreservedAction';
import { PROVINCES } from '@/lib/address';
import { kolDealProductsRevision } from '@/lib/kol-deal-products';
import { MAX_FILE } from '@/lib/questions';

export default function KolDealForm({ token, submitted, initialProducts }) {
  const { state, pending, form } = usePreservedAction(submitKolDeal.bind(null, token), `/kol/deal/${token}`);
  const [fields, setFields] = useState({});
  const products = state?.products ?? initialProducts;
  const field = (name) => ({
    id: name,
    name,
    value: fields[name] ?? '',
    onChange: (event) => {
      const { value } = event.target;
      setFields((current) => ({ ...current, [name]: value }));
    },
  });
  const productSummary = products.length > 0 && (
    <section aria-labelledby="deal-products">
      <h2 id="deal-products">Produk yang akan dikirim</h2>
      <KolDealProductsList products={products} />
    </section>
  );

  if (submitted || state?.done) {
    return (
      <div className="panel stack">
        <div role="status">
          <h2>Data dan invoice terkirim</h2>
          <p style={{ margin: 0 }}>Tim brand sudah menerima data pengiriman dan invoice kamu.</p>
        </div>
        {productSummary}
      </div>
    );
  }

  return (
    <form {...form} className="panel stack">
      <input type="hidden" name="products_revision" value={kolDealProductsRevision(products)} />
      {productSummary}
      <section aria-labelledby="deal-contact" className="stack">
        <h2 id="deal-contact" style={{ marginBottom: 0 }}>Kontak penerima</h2>
        <div>
          <label htmlFor="recipient_name">Nama penerima</label>
          <input {...field('recipient_name')} type="text" maxLength={100} autoComplete="name" required />
        </div>
        <div className="address-fields">
          <div>
            <label htmlFor="phone">Nomor WhatsApp</label>
            <input {...field('phone')} type="text" inputMode="tel" maxLength={25} autoComplete="tel" required />
          </div>
          <div>
            <label htmlFor="email">Email <span className="muted">(opsional)</span></label>
            <input {...field('email')} type="email" maxLength={120} autoComplete="email" />
          </div>
        </div>
      </section>
      <section aria-labelledby="deal-shipping">
        <h2 id="deal-shipping">Alamat pengiriman</h2>
        <div className="address-fields">
          <div>
            <label htmlFor="address_province">Provinsi</label>
            <select {...field('address_province')} autoComplete="address-level1" required>
              <option value="" disabled>Pilih provinsi</option>
              {PROVINCES.map((province) => <option key={province}>{province}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="address_city">Kota/Kabupaten</label>
            <input {...field('address_city')} type="text" maxLength={100} autoComplete="address-level2" required />
          </div>
          <div className="span-2">
            <label htmlFor="address_street">Alamat lengkap</label>
            <textarea {...field('address_street')} maxLength={500} autoComplete="street-address" required aria-describedby="deal-street-hint" />
            <p className="muted" id="deal-street-hint" style={{ margin: '4px 0 0' }}>Cantumkan nomor rumah, RT/RW, kelurahan, dan kecamatan.</p>
          </div>
          <div>
            <label htmlFor="address_postal">Kode pos</label>
            <input {...field('address_postal')} type="text" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" required />
          </div>
        </div>
      </section>
      <div>
        <label htmlFor="invoice">File invoice</label>
        <input
          id="invoice"
          name="invoice"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          aria-describedby="deal-invoice-hint"
          style={{ maxWidth: '100%' }}
          required
          onChange={(event) => {
            const input = event.currentTarget;
            input.setCustomValidity(input.files[0]?.size > MAX_FILE ? 'Ukuran invoice maksimal 3 MB.' : '');
          }}
        />
        <p className="muted" id="deal-invoice-hint" style={{ margin: '4px 0 0' }}>PDF, JPG, atau PNG. Maksimal 3 MB.</p>
      </div>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="primary" disabled={pending}>{pending ? 'Mengirim...' : 'Kirim data dan invoice'}</button>
    </form>
  );
}
