// Data talent KOL: validasi, penyamaran data sensitif, dan pengecekan akses.
import { PROVINCES } from '@/lib/address';

export const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'X (Twitter)', 'Facebook', 'Threads', 'Shopee Video', 'Lainnya'];

export const BANKS = ['BCA', 'BRI', 'BNI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Danamon', 'BTN', 'OCBC', 'Jago', 'SeaBank', 'Blu by BCA', 'Jenius (SMBC)'];

const digits = (v) => String(v || '').replace(/\D/g, '');

// NPWP 15 digit: 99.999.999.9-999.999; NPWP 16 digit (berbasis NIK) ditampilkan per 4 angka.
export function formatNpwp(v) {
  const d = digits(v);
  if (d.length === 15) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}.${d.slice(8, 9)}-${d.slice(9, 12)}.${d.slice(12)}`;
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
}

// Hanya 4 angka terakhir yang terlihat.
export const mask = (v) => (digits(v) ? `•••• ${digits(v).slice(-4)}` : '-');

export const parseKol = (k) => ({ ...k, address: JSON.parse(k.address || '{}'), socials: JSON.parse(k.socials || '[]') });

export function hasKolShippingDetails({ phone, address }) {
  return digits(phone).length >= 8 && Boolean(address.province && address.city && address.street && /^\d{5}$/.test(address.postal));
}

export function readKolIdentity(fd, { contactOptional = false } = {}) {
  const name = String(fd.get('name') || '').trim().slice(0, 100);
  const rawPhone = String(fd.get('phone') || '').trim().slice(0, 25);
  const phone = rawPhone.replace(/[^0-9+()\- ]/g, '').trim();
  if (!name || name.includes('\0')) return { error: 'Nama KOL wajib diisi dengan benar.' };
  if ((!contactOptional || rawPhone) && digits(phone).length < 8) return { error: 'No. HP/WhatsApp harus berisi minimal 8 angka.' };
  return { value: { name, phone } };
}

// NPWP dan no. rekening yang kosong saat mengubah profil mempertahankan nilai lama.
export function readKolForm(fd, { editing = false, contactOptional = false, socialOptional = false } = {}) {
  const identity = readKolIdentity(fd, { contactOptional });
  if (identity.error) return identity;
  const text = (k, max) => String(fd.get(k) || '').trim().slice(0, max);
  const v = {
    ...identity.value,
    email: text('email', 120).toLowerCase(),
    notes: text('notes', 1000),
    bank_name: text('bank_name', 60),
    bank_holder: text('bank_holder', 100),
  };
  if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) return { error: 'Format email tidak valid.' };

  const address = { province: text('addr_province', 60), city: text('addr_city', 100), street: text('addr_street', 500), postal: text('addr_postal', 10) };
  if (!contactOptional && Object.values(address).some((part) => !part)) return { error: 'Lengkapi provinsi, kota/kabupaten, alamat lengkap, dan kode pos.' };
  if (address.province && !PROVINCES.includes(address.province)) return { error: 'Provinsi tidak valid.' };
  if (address.postal && !/^\d{5}$/.test(address.postal)) return { error: 'Kode pos harus 5 angka.' };
  const recipient = text('addr_recipient', 100);
  if (recipient) address.recipient = recipient;
  v.address = JSON.stringify(address);

  const platforms = fd.getAll('social_platform').map(String);
  const usernames = fd.getAll('social_username').map((u) => String(u).trim().replace(/^@/, '').slice(0, 80));
  const followers = fd.getAll('social_followers').map((f) => digits(f).slice(0, 12));
  const socials = usernames
    .map((username, i) => ({ platform: PLATFORMS.includes(platforms[i]) ? platforms[i] : 'Lainnya', username, followers: followers[i] ? Number(followers[i]) : null }))
    .filter((s) => s.username)
    .slice(0, 10);
  if (!socials.length && !socialOptional) return { error: 'Isi minimal satu akun sosial media.' };
  v.socials = JSON.stringify(socials);

  const npwp = digits(fd.get('npwp'));
  if (npwp && npwp.length !== 15 && npwp.length !== 16) return { error: 'NPWP harus 15 atau 16 angka.' };
  const account = digits(fd.get('bank_account'));
  if (account && (account.length < 5 || account.length > 20)) return { error: 'No. rekening harus 5 sampai 20 angka.' };
  if (account && (!v.bank_name || !v.bank_holder)) return { error: 'Lengkapi nama bank dan nama pemilik rekening.' };
  // Saat mengubah: kosong = biarkan nilai lama.
  if (npwp || !editing) v.npwp = npwp;
  if (account || !editing) v.bank_account = account;
  return { value: v };
}
