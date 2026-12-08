'use client';

import { useState } from 'react';
import { saveKol } from '@/app/actions';
import { PLATFORMS } from '@/lib/kol';
import { COLLABORATION_STATUSES } from '@/lib/kol-collaboration';
import { CurrencyInput, FormFooter, SectionDivider } from '@/components/WorkspaceUI';
import usePreservedAction from '@/components/usePreservedAction';

export default function KolProspectForm({ brands, selectedBrandId, action = saveKol, publicPath }) {
  const [status, setStatus] = useState('prospect');
  const { state, pending, form } = usePreservedAction(action, publicPath);
  const declined = status === 'declined';

  if (state?.done && publicPath) {
    return (
      <div className="stack" role="status">
        <h2>Data KOL tersimpan</h2>
        <p>Entri sudah masuk ke daftar KOL brand.</p>
        <a className="btn primary" href={publicPath}>Catat KOL lain</a>
      </div>
    );
  }

  return (
    <form {...form} className="stack">
      {brands?.length === 1 && <input type="hidden" name="brand_id" value={brands[0].id} />}
      {publicPath && <div className="hp" aria-hidden="true"><label htmlFor="prospect-website">Website</label><input id="prospect-website" type="text" name="website" tabIndex={-1} autoComplete="off" /></div>}
      <SectionDivider title="Data awal KOL">
        {brands?.length > 1 && <div>
          <label htmlFor="prospect-brand">Brand</label>
          <select id="prospect-brand" name="brand_id" defaultValue={selectedBrandId || ''} required>
            <option value="" disabled>Pilih brand</option>
            {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
          </select>
        </div>}
        <div className="form-fields">
          <div className="field-wide">
            <label htmlFor="prospect-name">Nama KOL</label>
            <input id="prospect-name" name="name" type="text" maxLength={100} required />
          </div>
          <div>
            <label htmlFor="prospect-rate">Rate card (Rp)</label>
            <CurrencyInput id="prospect-rate" name="rate_card_amount" maxLength={15} required />
          </div>
          <div>
            <label htmlFor="prospect-platform">Platform</label>
            <select id="prospect-platform" name="platform" defaultValue="" required>
              <option value="" disabled>Pilih platform</option>
              {PLATFORMS.map((platform) => <option key={platform}>{platform}</option>)}
            </select>
          </div>
          <div className="field-wide">
            <label htmlFor="prospect-sow">SOW (ruang lingkup kerja)</label>
            <textarea id="prospect-sow" name="sow" rows={3} maxLength={4000} placeholder="Contoh 1 video TikTok dan 2 Story Instagram" required />
          </div>
        </div>
      </SectionDivider>
      <SectionDivider title="Kontak dan progress">
        <div className="form-fields">
          <div>
            <label htmlFor="prospect-phone">WhatsApp (opsional)</label>
            <input id="prospect-phone" name="phone" type="text" inputMode="tel" maxLength={25} />
          </div>
          <div>
            <label htmlFor="prospect-status">Progress</label>
            <select id="prospect-status" name="status" value={status} onChange={(event) => setStatus(event.target.value)}>
              {Object.entries(COLLABORATION_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div className="field-wide">
            <label htmlFor="prospect-notes">Keterangan {declined ? '(wajib)' : '(opsional)'}</label>
            <textarea id="prospect-notes" name="notes" rows={2} maxLength={4000} required={declined} placeholder={declined ? 'Tulis alasan kerja sama tidak deal' : undefined} />
          </div>
        </div>
      </SectionDivider>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <FormFooter cancelHref={publicPath ? undefined : '/dashboard/kol'}>
        <button className="primary" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan KOL'}</button>
      </FormFooter>
    </form>
  );
}
