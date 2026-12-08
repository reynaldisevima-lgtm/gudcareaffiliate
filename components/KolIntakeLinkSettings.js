'use client';

import { useActionState } from 'react';
import ConfirmButton from '@/components/ConfirmButton';
import KolPublicLink from '@/components/KolPublicLink';
import { kolIntakePath } from '@/lib/kol-intake';

export default function KolIntakeLinkSettings({ token, action }) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <div className="stack">
      <p className="muted">Siapa pun yang memiliki link bisa menambahkan data KOL untuk brand ini. Bagikan hanya kepada tim yang mengisi data.</p>
      {token && <KolPublicLink key={token} path={kolIntakePath(token)} label="Link input tim KOL" />}
      <form action={formAction} className="row">
        {token ? (
          <>
            <ConfirmButton name="operation" value="rotate" message="Ganti link input tim KOL? Link lama langsung berhenti menerima data." disabled={pending}>Ganti link</ConfirmButton>
            <ConfirmButton className="danger" name="operation" value="disable" message="Nonaktifkan link input tim KOL? Tim perlu link baru untuk mengirim data." disabled={pending}>Nonaktifkan link</ConfirmButton>
          </>
        ) : <button className="primary" name="operation" value="create" disabled={pending}>Buat link input</button>}
        {pending && <span className="muted" role="status">Memperbarui link...</span>}
        {state?.error && <span className="error" role="alert">{state.error}</span>}
        {state?.ok && <span className="ok" role="status">{state.ok}</span>}
      </form>
    </div>
  );
}
