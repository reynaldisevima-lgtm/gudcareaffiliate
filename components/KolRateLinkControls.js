'use client';

import { useActionState } from 'react';
import ConfirmButton from '@/components/ConfirmButton';
import KolPublicLink from '@/components/KolPublicLink';
import styles from '@/components/KolRateCatalog.module.css';

export default function KolRateLinkControls({ brand, action }) {
  const [state, formAction, pending] = useActionState(action, null);
  const token = brand.kol_rate_token;

  return (
    <section className={`panel ${styles.share} ${styles.controls}`} aria-labelledby="kol-rate-link-title">
      <h2 id="kol-rate-link-title">Link formulir KOL</h2>
      <div className="stack">
        <p className="muted">Bagikan formulir penawaran {brand.name} ke KOL. Formulir bisa diisi tanpa login.</p>
        {token && <KolPublicLink key={token} path={`/kol/penawaran/${token}`} label={`Link formulir penawaran ${brand.name}`} />}
        <form action={formAction} className="row">
          {token ? (
            <ConfirmButton message="Ganti link formulir? Link lama langsung berhenti menerima penawaran." disabled={pending}>
              {pending ? 'Mengganti...' : 'Ganti link formulir'}
            </ConfirmButton>
          ) : (
            <button disabled={pending}>{pending ? 'Membuat...' : 'Buat link formulir'}</button>
          )}
          {state?.ok && <span className={styles.success} role="status">{state.ok}</span>}
          {state?.error && <span className={`error ${styles.error}`} role="alert">{state.error}</span>}
        </form>
      </div>
    </section>
  );
}
