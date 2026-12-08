'use client';

import { useActionState, useState } from 'react';
import { saveKolCollaboration } from '@/app/actions';
import { COLLABORATION_AMOUNTS, COLLABORATION_STATUSES } from '@/lib/kol-collaboration';

export default function KolCollaborationForm({ kolId, collaboration }) {
  const [state, action, pending] = useActionState(saveKolCollaboration, null);
  const [fields, setFields] = useState(collaboration || { status: 'prospect' });
  const update = ({ target: { name, value } }) => setFields((current) => ({ ...current, [name]: value }));
  const field = (name) => ({ id: name, name, value: fields[name] ?? '', onChange: update });

  return (
    <form action={action} className="stack">
      <input type="hidden" name="kol_id" value={kolId} />
      {collaboration && <input type="hidden" name="collaboration_id" value={collaboration.id} />}

      <div className="row">
        <div className="grow">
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
      </div>

      <h2 className="sub" style={{ margin: 0 }}>Rate card dan penawaran</h2>
      <div className="row">
        {Object.entries(COLLABORATION_AMOUNTS).map(([name, label]) => (
          <div className="grow" key={name}>
            <label htmlFor={name}>{label} (Rp)</label>
            <input {...field(name)} type="text" inputMode="numeric" maxLength={15} />
          </div>
        ))}
      </div>
      <div>
        <label htmlFor="rate_card_url">Tautan rate card</label>
        <input {...field('rate_card_url')} type="url" maxLength={2000} />
      </div>

      <div>
        <label htmlFor="sow">SOW (ruang lingkup kerja)</label>
        <textarea {...field('sow')} maxLength={4000} placeholder="Jenis dan jumlah konten, jadwal tayang, revisi, dan hak pakai konten" rows={5} />
      </div>
      <div>
        <label htmlFor="notes">Catatan negosiasi</label>
        <textarea {...field('notes')} maxLength={4000} rows={4} />
      </div>

      <div className="row">
        <button className="primary" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan catatan'}</button>
        {state?.error && <span className="error" role="alert">{state.error}</span>}
      </div>
    </form>
  );
}
