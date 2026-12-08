'use client';

import { useEffect, useRef, useState } from 'react';
import { KolProspectFields } from '@/components/KolProspectForm';
import usePreservedAction from '@/components/usePreservedAction';
import { MAX_KOL_BATCH } from '@/lib/kol-intake';

export default function KolIntakeBatchForm({ action, publicPath }) {
  const [rows, setRows] = useState(['r1']);
  const nextRow = useRef(2);
  const focusRow = useRef(null);
  const { state, pending, form } = usePreservedAction(action, publicPath);

  useEffect(() => {
    if (!focusRow.current) return;
    document.getElementById(`${focusRow.current}-name`)?.focus();
    focusRow.current = null;
  }, [rows]);

  useEffect(() => {
    if (state?.rowId) document.getElementById(`${state.rowId}-error`)?.focus();
  }, [state]);

  if (state?.done) {
    return (
      <div className="stack" role="status">
        <h2>{state.count ? `${state.count} data KOL tersimpan` : 'Data KOL tersimpan'}</h2>
        <p>Entri sudah masuk ke daftar KOL brand.</p>
        <a className="btn primary" href={publicPath}>Catat KOL lain</a>
      </div>
    );
  }

  function addRow() {
    const id = `r${nextRow.current++}`;
    focusRow.current = id;
    setRows((current) => [...current, id]);
  }

  return (
    <form {...form} className="stack kol-batch">
      <div className="hp" aria-hidden="true"><label htmlFor="prospect-website">Website</label><input id="prospect-website" type="text" name="website" tabIndex={-1} autoComplete="off" /></div>
      {rows.map((id, index) => (
        <fieldset key={id} className="kol-batch-entry" disabled={pending}>
          <legend>KOL {index + 1}</legend>
          <input type="hidden" name="row_id" value={id} />
          {rows.length > 1 && <div className="row kol-batch-remove">
            <button className="small" type="button" onClick={() => setRows((current) => current.filter((row) => row !== id))} aria-label={`Hapus KOL ${index + 1}`}>Hapus entri</button>
          </div>}
          {state?.error && state.rowId === id && <p id={`${id}-error`} className="error" role="alert" tabIndex={-1}>{state.error}</p>}
          <KolProspectFields rowId={id} />
        </fieldset>
      ))}
      {state?.error && !state.rowId && <p className="error" role="alert">{state.error}</p>}
      <div className="row between">
        <button type="button" onClick={addRow} disabled={pending || rows.length >= MAX_KOL_BATCH}>Tambah entri KOL</button>
        <span className="muted" role="status">{rows.length} dari {MAX_KOL_BATCH} entri</span>
      </div>
      <div className="form-footer">
        <button className="primary" disabled={pending}>{pending ? 'Mengirim...' : 'Kirim semua data'}</button>
      </div>
    </form>
  );
}
