'use client';

import { useEffect, useId, useRef, useState } from 'react';
import usePreservedAction from '@/components/usePreservedAction';
import { CurrencyInput, FormFooter } from '@/components/WorkspaceUI';
import { KOL_RATE_FIELDS } from '@/lib/kol-rates';
import { PLATFORMS } from '@/lib/kol';
import styles from '@/components/KolRateCatalog.module.css';

const hints = {
  cooperation: 'Contoh 1 video TikTok dan 1 sesi live.',
  duration: 'Contoh 30 hari sejak konten tayang.',
};

export default function KolRateForm({ action, offer, brands, defaultBrandId, publicPath }) {
  const { state, pending, form } = usePreservedAction(action, publicPath);
  const [fields, setFields] = useState(() => ({ ...offer, brand_id: defaultBrandId ?? '' }));
  const formRef = useRef(null);
  const successRef = useRef(null);
  const prefix = useId();
  const errorId = `${prefix}-error`;

  useEffect(() => {
    if (state?.field) formRef.current?.elements.namedItem(state.field)?.focus();
    else if (state?.ok) successRef.current?.focus();
  }, [state]);

  const props = (key) => ({
    id: `${prefix}-${key}`,
    name: key,
    value: fields[key] ?? '',
    onChange: (event) => setFields((current) => ({ ...current, [key]: event.target.value })),
    'aria-invalid': state?.field === key || undefined,
    'aria-describedby': [hints[key] && `${prefix}-${key}-hint`, state?.field === key && errorId].filter(Boolean).join(' ') || undefined,
  });

  if (publicPath && state?.ok) {
    return (
      <section className={styles.controls}>
        <h2 ref={successRef} tabIndex={-1}>Penawaran terkirim</h2>
        <p>Tim brand sudah menerima penawaranmu.</p>
        <a className="btn" href={publicPath}>Kirim penawaran lain</a>
      </section>
    );
  }

  return (
    <form {...form} ref={formRef} className={`stack ${styles.controls}`}>
      {publicPath && <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />}
      <div className={styles.formGrid}>
        {brands && (
          <div className={styles.wide}>
            <label htmlFor={`${prefix}-brand_id`}>Brand</label>
            <select {...props('brand_id')} required>
              <option value="">Pilih brand</option>
              {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
            </select>
          </div>
        )}
        {Object.entries(KOL_RATE_FIELDS).map(([key, { label, maxLength, optional }]) => {
          const field = { ...props(key), required: !optional, maxLength };
          const isTextArea = key === 'cooperation' || key === 'notes';
          return (
            <div key={key} className={isTextArea || key === 'duration' || key === 'rate_card_url' ? styles.wide : undefined}>
              <label htmlFor={field.id}>{label}{optional && ' (opsional)'}</label>
              {key === 'platform' ? (
                <select {...props(key)} required>
                  <option value="">Pilih platform</option>
                  {PLATFORMS.map((platform) => <option key={platform}>{platform}</option>)}
                </select>
              ) : isTextArea ? (
                <textarea {...field} rows={3} />
              ) : key === 'amount' ? <CurrencyInput {...field} /> : (
                <input
                  {...field}
                  type={key === 'rate_card_url' ? 'url' : 'text'}
                  autoComplete={key === 'name' ? 'name' : undefined}
                  autoCapitalize={key === 'handle' ? 'none' : undefined}
                  spellCheck={key === 'handle' ? false : undefined}
                />
              )}
              {hints[key] && <p className={`muted ${styles.hint}`} id={`${prefix}-${key}-hint`}>{hints[key]}</p>}
            </div>
          );
        })}
      </div>
      {state?.error && <p className={`error ${styles.error}`} id={errorId} role="alert">{state.error}</p>}
      <FormFooter cancelHref={publicPath ? undefined : '/dashboard/kol/penawaran'}><button className="primary" disabled={pending}>
        {publicPath ? (pending ? 'Mengirim...' : 'Kirim penawaran') : (pending ? 'Menyimpan...' : 'Simpan penawaran')}
      </button></FormFooter>
    </form>
  );
}
