'use client';

import { useState } from 'react';
import { saveKol } from '@/app/actions';
import { PLATFORMS } from '@/lib/kol';
import { COLLABORATION_STATUSES } from '@/lib/kol-collaboration';
import { CurrencyInput, FormFooter, SectionDivider } from '@/components/WorkspaceUI';
import usePreservedAction from '@/components/usePreservedAction';

export function KolProspectFields({ rowId, children }) {
  const [status, setStatus] = useState('prospect');
  const declined = status === 'declined';
  const field = (name) => ({ id: `${rowId || 'prospect'}-${name}`, name: rowId ? `${rowId}_${name}` : name });

  return (
    <>
      <SectionDivider title="Data awal KOL">
        {children}
        <div className="form-fields">
          <div className="field-wide">
            <label htmlFor={field('name').id}>Nama KOL</label>
            <input {...field('name')} type="text" maxLength={100} required />
          </div>
          <div>
            <label htmlFor={field('rate_card_amount').id}>Rate card (Rp)</label>
            <CurrencyInput {...field('rate_card_amount')} maxLength={15} required />
          </div>
          <div>
            <label htmlFor={field('platform').id}>Platform</label>
            <select {...field('platform')} defaultValue="" required>
              <option value="" disabled>Pilih platform</option>
              {PLATFORMS.map((platform) => <option key={platform}>{platform}</option>)}
            </select>
          </div>
          <div className="field-wide">
            <label htmlFor={field('sow').id}>SOW (ruang lingkup kerja)</label>
            <textarea {...field('sow')} rows={3} maxLength={4000} placeholder="Contoh 1 video TikTok dan 2 Story Instagram" required />
          </div>
        </div>
      </SectionDivider>
      <SectionDivider title="Kontak dan progress">
        <div className="form-fields">
          <div>
            <label htmlFor={field('phone').id}>WhatsApp (opsional)</label>
            <input {...field('phone')} type="text" inputMode="tel" maxLength={25} />
          </div>
          <div>
            <label htmlFor={field('status').id}>Progress</label>
            <select {...field('status')} value={status} onChange={(event) => setStatus(event.target.value)}>
              {Object.entries(COLLABORATION_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div className="field-wide">
            <label htmlFor={field('notes').id}>Keterangan {declined ? '(wajib)' : '(opsional)'}</label>
            <textarea {...field('notes')} rows={2} maxLength={4000} required={declined} placeholder={declined ? 'Tulis alasan kerja sama tidak deal' : undefined} />
          </div>
        </div>
      </SectionDivider>
    </>
  );
}

export default function KolProspectForm({ brands, selectedBrandId }) {
  const { state, pending, form } = usePreservedAction(saveKol);

  return (
    <form {...form} className="stack">
      {brands?.length === 1 && <input type="hidden" name="brand_id" value={brands[0].id} />}
      <KolProspectFields>
        {brands?.length > 1 && <div>
          <label htmlFor="prospect-brand">Brand</label>
          <select id="prospect-brand" name="brand_id" defaultValue={selectedBrandId || ''} required>
            <option value="" disabled>Pilih brand</option>
            {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
          </select>
        </div>}
      </KolProspectFields>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <FormFooter cancelHref="/dashboard/kol">
        <button className="primary" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan KOL'}</button>
      </FormFooter>
    </form>
  );
}
