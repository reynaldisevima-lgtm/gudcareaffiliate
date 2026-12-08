import { readAddress } from './address.js';
import { MAX_FILE } from './questions.js';

const extensions = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };

export function isKolDealToken(token) {
  return typeof token === 'string' && token.length === 32 && /^[A-Za-z0-9_-]+$/.test(token);
}

function invoiceMime(bytes) {
  if (/^%PDF-[12]\.\d[\r\n]/.test(bytes.toString('latin1', 0, 12)) &&
      /%%EOF[\x00\t\n\f\r ]*$/.test(bytes.subarray(-1024).toString('latin1'))) {
    return 'application/pdf';
  }
  if (bytes.length >= 45 && bytes.toString('hex', 0, 16) === '89504e470d0a1a0a0000000d49484452' &&
      bytes.subarray(-12).toString('hex') === '0000000049454e44ae426082') {
    return 'image/png';
  }
  if (bytes.length >= 8 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff &&
      bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9) {
    return 'image/jpeg';
  }
  return null;
}

export function safeInvoiceFilename(name, mime) {
  const basename = name.split(/[\\/]/).pop().replace(/\.[^.]*$/, '');
  const stem = basename.normalize('NFKC').replace(/[^\w. -]+/g, ' ').trim().slice(0, 120).replace(/^[. ]+|[. ]+$/g, '');
  return `${stem || 'invoice'}.${extensions[mime] || 'bin'}`;
}

export async function readKolDealSubmission(fd) {
  const text = (key) => {
    const value = fd.get(key);
    return typeof value === 'string' ? value.trim() : '';
  };
  const recipientName = text('recipient_name');
  const phone = text('phone');
  const email = text('email').toLowerCase();
  if (!recipientName || recipientName.length > 100 || recipientName.includes('\0')) {
    return { error: 'Isi nama penerima dengan maksimal 100 karakter.' };
  }
  if (phone.length > 25 || !/^\+?[0-9() -]+$/.test(phone) || !/^\d{8,15}$/.test(phone.replace(/\D/g, ''))) {
    return { error: 'Nomor WhatsApp harus berisi 8 sampai 15 angka.' };
  }
  if (email && (email.length > 120 || !/^[^\s@\x00]+@[^\s@\x00]+\.[^\s@\x00]+$/.test(email))) {
    return { error: 'Email tidak valid.' };
  }

  const address = readAddress(fd, 'address', 'Alamat pengiriman');
  if (address.error) return { error: address.error };
  if (!address.value || Object.values(address.value).some((part) => part.includes('\0'))) {
    return { error: 'Lengkapi alamat pengiriman.' };
  }

  const file = fd.get('invoice');
  if (!file || typeof file === 'string' || file.size === 0) return { error: 'Pilih file invoice.' };
  if (file.size > MAX_FILE) return { error: 'Ukuran invoice maksimal 3 MB.' };
  const invoiceData = Buffer.from(await file.arrayBuffer());
  const mime = invoiceMime(invoiceData);
  if (!mime || (file.type && file.type !== 'application/octet-stream' && file.type !== mime)) {
    return { error: 'Format invoice harus PDF, JPG, atau PNG.' };
  }

  return {
    value: { recipientName, phone, email, address: address.value, invoiceName: safeInvoiceFilename(file.name, mime), invoiceMime: mime, invoiceData },
  };
}
