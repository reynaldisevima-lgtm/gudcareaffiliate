import { PLATFORMS } from '@/lib/kol';

export const KOL_RATE_PATH = '/dashboard/kol/penawaran';

export const KOL_RATE_FIELDS = {
  name: { label: 'Nama KOL', maxLength: 100 },
  handle: { label: 'Username', maxLength: 80 },
  platform: { label: 'Platform', maxLength: 40 },
  amount: { label: 'Harga KOL (Rp)', maxLength: 15 },
  cooperation: { label: 'Bentuk kerja sama', maxLength: 1000 },
  duration: { label: 'Jangka waktu', maxLength: 120 },
  rate_card_url: { label: 'Tautan rate card', maxLength: 2000, optional: true },
  notes: { label: 'Catatan', maxLength: 1000, optional: true },
};

export function isKolRateToken(token) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{32}$/.test(token);
}

export function parseKolRateId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d{0,9}$/.test(raw)) return null;
  const id = Number(raw);
  return id <= 2147483647 ? id : null;
}

export function parseKolRateAmount(raw) {
  const digits = raw.replaceAll('.', '');
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(raw) || digits.length > 12) return null;
  return digits.replace(/^0+(?=\d)/, '');
}

export function safeRateCardUrl(raw) {
  if (!/^https?:\/\//i.test(raw) || /[\u0000-\u0020\u007f]/.test(raw)) return '';
  try {
    const url = new URL(raw);
    return !url.username && !url.password && url.href.length <= KOL_RATE_FIELDS.rate_card_url.maxLength ? url.href : '';
  } catch {
    return '';
  }
}

export function readKolRateOffer(fd) {
  const value = {};
  for (const [key, { label, maxLength, optional }] of Object.entries(KOL_RATE_FIELDS)) {
    const raw = fd.get(key);
    const field = typeof raw === 'string' ? raw.trim() : '';
    if (!field && !optional) return { error: `${label} wajib diisi.`, field: key };
    if (field.length > maxLength || field.includes('\0')) return { error: `${label} berisi karakter yang tidak valid atau terlalu panjang.`, field: key };
    value[key] = field;
  }

  value.handle = value.handle.replace(/^@/, '');
  if (!/^[^\s@/:?#]+$/u.test(value.handle)) return { error: 'Isi username akun, tanpa link profil.', field: 'handle' };
  if (!PLATFORMS.includes(value.platform)) return { error: 'Pilih platform yang tersedia.', field: 'platform' };

  const amount = parseKolRateAmount(value.amount);
  if (amount === null) {
    return { error: 'Isi harga dalam rupiah tanpa desimal, maksimal 12 angka.', field: 'amount' };
  }
  value.amount = amount;

  if (value.rate_card_url) {
    const url = safeRateCardUrl(value.rate_card_url);
    if (!url) return { error: 'Isi tautan rate card yang diawali https:// atau http://.', field: 'rate_card_url' };
    value.rate_card_url = url;
  }
  return { value };
}
