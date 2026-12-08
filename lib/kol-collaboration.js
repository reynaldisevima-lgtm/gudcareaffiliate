import { PLATFORMS, readKolIdentity } from '@/lib/kol';

export const COLLABORATION_STATUSES = {
  prospect: 'Prospek',
  contacted: 'Sudah dihubungi',
  negotiating: 'Negosiasi',
  agreed: 'Deal',
  declined: 'Tidak deal',
};

export const COLLABORATION_AMOUNTS = {
  rate_card_amount: 'Nominal rate card',
  offer_amount: 'Penawaran brand',
  agreed_amount: 'Nominal deal',
};

export function readCollaborationForm(fd, { initial = false } = {}) {
  const text = (name) => String(fd.get(name) ?? '').trim();
  const campaign = initial ? 'Penawaran awal' : text('campaign').slice(0, 120);
  const status = text('status') || (initial ? 'prospect' : '');
  const platform = text('platform');
  const sow = text('sow').slice(0, 4000);
  const notes = text('notes').slice(0, 4000);
  if (!campaign) return { error: 'Nama campaign wajib diisi.' };
  if (!Object.hasOwn(COLLABORATION_STATUSES, status)) return { error: 'Pilih status kerja sama yang valid.' };
  if ((initial || platform) && !PLATFORMS.includes(platform)) return { error: 'Pilih platform KOL.' };
  if (status === 'declined' && !notes) return { error: 'Isi keterangan ketika progress Tidak deal.' };
  if (initial && !sow) return { error: 'SOW wajib diisi.' };
  if (sow.includes('\0') || notes.includes('\0')) return { error: 'SOW atau keterangan berisi karakter yang tidak valid.' };

  const amounts = {};
  for (const [name, label] of Object.entries(COLLABORATION_AMOUNTS)) {
    const raw = text(name);
    const digits = raw.replaceAll('.', '');
    if (raw && (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(raw) || digits.length > 12)) {
      return { error: `${label} harus berupa nominal rupiah tanpa desimal, maksimal 12 angka.` };
    }
    amounts[name] = raw ? Number(digits) : null;
  }
  if (initial && amounts.rate_card_amount === null) return { error: 'Rate card wajib diisi.' };

  let rateCardUrl = text('rate_card_url');
  if (rateCardUrl) {
    try {
      const url = new URL(rateCardUrl);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.href.length > 2000) throw new Error();
      rateCardUrl = url.href;
    } catch {
      return { error: 'Tautan rate card harus berupa alamat web HTTP atau HTTPS yang valid.' };
    }
  }

  const followUp = text('follow_up_on');
  if (followUp) {
    const date = new Date(`${followUp}T00:00:00Z`);
    if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(followUp) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== followUp) {
      return { error: 'Tanggal follow-up tidak valid.' };
    }
  }

  return {
    value: {
      campaign, status, platform, ...amounts,
      rate_card_url: rateCardUrl,
      sow,
      notes,
      follow_up_on: followUp || null,
    },
  };
}

export function readKolProspectForm(fd) {
  const identity = readKolIdentity(fd, { contactOptional: true });
  if (identity.error) return identity;
  const collaboration = readCollaborationForm(fd, { initial: true });
  if (collaboration.error) return collaboration;
  return { value: { ...identity.value, ...collaboration.value } };
}
