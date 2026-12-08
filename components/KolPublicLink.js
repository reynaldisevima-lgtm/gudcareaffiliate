'use client';

import { useEffect, useState } from 'react';
import { waNumber } from '@/lib/format';

export default function KolPublicLink({ path, label, share }) {
  const [origin, setOrigin] = useState('');
  const [message, setMessage] = useState(null);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}${path}`;
  const whatsapp = share && origin
    ? `https://wa.me/${waNumber(share.phone) || ''}?text=${encodeURIComponent(`${share.message}\n${url}`)}`
    : '';

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage({ text: 'Link disalin.' });
    } catch {
      setMessage({ text: 'Salin link langsung dari kolom di atas.', error: true });
    }
  }

  return (
    <div>
      <div className="row">
        <input type="text" readOnly value={url} aria-label={label} className="grow" onFocus={(event) => event.target.select()} />
        <button type="button" onClick={copy}>Salin link</button>
        <a className="btn" href={path} target="_blank" rel="noopener noreferrer">Buka formulir</a>
        {whatsapp && <a className="btn primary" href={whatsapp} target="_blank" rel="noopener noreferrer">Kirim via WhatsApp</a>}
      </div>
      {message && <p className={message.error ? 'error' : 'ok'} role="status" style={{ margin: '8px 0 0' }}>{message.text}</p>}
    </div>
  );
}
