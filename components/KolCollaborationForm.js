'use client';

import { useActionState, useState } from 'react';
import { saveKolCollaboration } from '@/app/actions';
import { COLLABORATION_AMOUNTS, COLLABORATION_STATUSES } from '@/lib/kol-collaboration';
import { PLATFORMS } from '@/lib/kol';
import { CurrencyInput, FormFooter, FormWorkspace, SectionDivider, StatusBadge, SurfaceCard } from '@/components/WorkspaceUI';

export default function KolCollaborationForm({ kolId, collaboration, profile }) {
  const [state, action, pending] = useActionState(saveKolCollaboration, null);
  const [fields, setFields] = useState(collaboration || { status: 'prospect' });
  const update = ({ target: { name, value } }) => setFields((current) => ({ ...current, [name]: value }));
  const field = (name) => ({ id: name, name, value: fields[name] ?? '', onChange: update });
  const money = (value) => {
    const raw = String(value ?? '');
    return /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(raw) ? Number(raw.replaceAll('.', '')) : null;
  };
  const rupiah = (value) => value === null ? '—' : `Rp${value.toLocaleString('id-ID')}`;
  const rate = money(fields.rate_card_amount);
  const deal = money(fields.agreed_amount);

  return (
    <FormWorkspace sidebar={<SurfaceCard className="stack"><h2>Ringkasan kerja sama</h2><div><strong>{profile.name}</strong><p className="muted">{profile.brand}</p></div><StatusBadge tone={fields.status === 'agreed' ? 'green' : 'neutral'}>{COLLABORATION_STATUSES[fields.status]}</StatusBadge><dl className="workspace-metrics"><div><dt>Rate card</dt><dd>{rupiah(rate)}</dd></div><div><dt>Penawaran brand</dt><dd>{rupiah(money(fields.offer_amount))}</dd></div><div><dt>Nominal deal</dt><dd>{rupiah(deal)}</dd></div><div><dt>Selisih rate card dan deal</dt><dd>{rupiah(rate !== null && deal !== null ? rate - deal : null)}</dd></div></dl></SurfaceCard>}>
    <SurfaceCard className="kol-collaboration">
    <form action={action} className="stack">
      <input type="hidden" name="kol_id" value={kolId} />
      {collaboration && <input type="hidden" name="collaboration_id" value={collaboration.id} />}

      <SectionDivider title="Detail campaign" description="Tentukan status dan tanggal tindak lanjut untuk tim.">
      <div className="form-fields">
        <div className="field-wide">
          <label htmlFor="campaign">Nama campaign</label>
          <input {...field('campaign')} type="text" required maxLength={120} />
        </div>
        <div className="grow">
          <label htmlFor="status">Status kerja sama</label>
          <select {...field('status')}>
            {Object.entries(COLLABORATION_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="grow">
          <label htmlFor="follow_up_on">Tanggal follow-up</label>
          <input {...field('follow_up_on')} type="date" min="1000-01-01" max="9999-12-31" />
        </div>
        <div>
          <label htmlFor="platform">Platform</label>
          <select {...field('platform')}>
            <option value="">Pilih platform</option>
            {PLATFORMS.map((platform) => <option key={platform}>{platform}</option>)}
          </select>
        </div>
      </div>
      </SectionDivider>

      <SectionDivider title="Rate card dan penawaran" description="Catat harga awal, penawaran brand, dan nominal kesepakatan dalam rupiah.">
      <div className="form-fields">
        {Object.entries(COLLABORATION_AMOUNTS).map(([name, label]) => (
          <div className="grow" key={name}>
            <label htmlFor={name}>{label} (Rp)</label>
            <CurrencyInput {...field(name)} maxLength={15} />
          </div>
        ))}
      </div>
      <div>
        <label htmlFor="rate_card_url">Tautan rate card</label>
        <input {...field('rate_card_url')} type="url" maxLength={2000} />
      </div>
      </SectionDivider>

      <SectionDivider title="Ruang lingkup dan catatan">
      <div>
        <label htmlFor="sow">SOW (ruang lingkup kerja)</label>
        <textarea {...field('sow')} maxLength={4000} placeholder="Jenis dan jumlah konten, jadwal tayang, revisi, dan hak pakai konten" rows={5} />
      </div>
      <div>
        <label htmlFor="notes">Keterangan {fields.status === 'declined' ? '(wajib)' : '(opsional)'}</label>
        <textarea {...field('notes')} maxLength={4000} rows={4} required={fields.status === 'declined'} />
      </div>
      </SectionDivider>

      <FormFooter cancelHref={`/dashboard/kol/${kolId}#kerja-sama`}>
        {!collaboration && <button name="save_draft" value="1" disabled={pending} title="Simpan dengan status Prospek">Simpan sebagai draf</button>}
        <button className="primary" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan catatan'}</button>
        {state?.error && <span className="error" role="alert">{state.error}</span>}
      </FormFooter>
    </form>
    </SurfaceCard>
    </FormWorkspace>
  );
}
