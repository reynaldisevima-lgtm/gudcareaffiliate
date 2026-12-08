import { isAddress, formatAddress } from '@/lib/address';

// Waktu SQLite (UTC) -> "23 Okt 2026, 09.20 UTC".
export function fmtUtc(s) {
  return (
    new Date(s.replace(' ', 'T') + 'Z').toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
    }) + ' UTC'
  );
}

// Ubah satu jawaban menjadi teks (untuk tabel, laporan, dan ringkasan).
export function answerText(a) {
  if (a === undefined || a === null) return '';
  if (Array.isArray(a)) return a.join(', ');
  if (isAddress(a)) return formatAddress(a);
  if (typeof a === 'object') return a.name || 'file';
  return String(a);
}

// Angka gaya Indonesia: 1.284 / 2,5
export const fmtNum = (n, digits = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: digits });

export function waNumber(text) {
  const digits = String(text || '').replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) return null;
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits.startsWith('62') ? digits : null;
}
