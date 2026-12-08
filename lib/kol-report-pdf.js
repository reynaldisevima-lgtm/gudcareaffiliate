import PDFDocument from 'pdfkit';
import { fmtNum } from '@/lib/format';
import { KOL_REPORT_SOURCES, kolReportMetrics } from '@/lib/kol-report';
import { formatKolReportTime } from '@/lib/kol-report-period';
import { JAKARTA_BOLD, JAKARTA_REGULAR } from '@/lib/pdf-fonts';
import { trendDate, trendScale } from '@/lib/trend-chart';

const INK = '#18181B';
const MUTED = '#52525B';
const SURFACE = '#FAF8F6';
const LINE = '#E7E2DC';
const clean = (value) => String(value ?? '').replace(/[^\t\n\r\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018-\u201D\u2022\u2026]/gu, '?');
const money = (value) => value == null ? '-' : `Rp${fmtNum(Number(value))}`;

export function kolReportPdf(report) {
  const { rows, period, brandName, buckets, statuses } = report;
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 78, bottom: 52, left: 42, right: 42 },
    bufferPages: true,
    font: JAKARTA_REGULAR,
    info: { Title: 'Laporan KOL', Author: 'Gudcare' },
  });
  doc.registerFont('Regular', JAKARTA_REGULAR);
  doc.registerFont('Bold', JAKARTA_BOLD);
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  const { left, right } = doc.page.margins;
  const width = doc.page.width - left - right;
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  const number = (n) => fmtNum(n);

  function text(value, x, y, { size = 10, bold = false, color = INK, ...options } = {}) {
    doc.font(bold ? 'Bold' : 'Regular').fontSize(size).fillColor(color).text(clean(value), x, y, { width, ...options });
  }

  function rule(y) {
    doc.moveTo(left, y).lineTo(left + width, y).lineWidth(0.65).strokeColor(LINE).stroke();
  }

  function dailyChart(y) {
    text('Tren pendataan KOL', left, y, { size: 14, bold: true });
    for (const [i, source] of Object.values(KOL_REPORT_SOURCES).entries()) {
      const x = left + i * 90;
      doc.roundedRect(x, y + 27, 8, 8, 1).fill(source.color);
      text(source.label, x + 14, y + 24, { size: 9, color: MUTED, width: 72 });
    }

    const { top, ticks } = trendScale(buckets);
    const plotX = left + 36;
    const plotWidth = width - 36;
    const height = 136;
    const axis = y + 56 + height;
    for (const tick of ticks) {
      const gridY = axis - tick / top * height;
      doc.moveTo(plotX, gridY).lineTo(plotX + plotWidth, gridY).lineWidth(0.65).strokeColor(LINE).stroke();
      text(number(tick), left, gridY - 6, { align: 'right', width: 29, size: 8, color: MUTED });
    }

    const slot = plotWidth / buckets.length;
    const bar = Math.min(25, slot * 0.72);
    const labelStep = buckets.length > 7 ? 5 : 1;
    for (const [i, { count, byLink, date }] of buckets.entries()) {
      const center = plotX + slot * (i + 0.5);
      const dashboard = (count - byLink) / top * height;
      const link = byLink / top * height;
      if (dashboard) doc.rect(center - bar / 2, axis - dashboard, bar, dashboard).fill(KOL_REPORT_SOURCES.dashboard.color);
      if (link) doc.rect(center - bar / 2, axis - dashboard - link, bar, link).fill(KOL_REPORT_SOURCES.link.color);
      if (i % labelStep === 0) {
        text(trendDate(date), Math.min(center - 29, left + width - 58), axis + 5, { size: 8, align: 'center', color: MUTED, width: 58 });
      }
    }
    return axis + 36;
  }

  function progressChart(y) {
    text('Distribusi progress', left, y, { size: 14, bold: true });
    const start = y + 29;
    const barX = left + 112;
    const barWidth = width - 183;
    for (const [i, { label, count }] of Object.values(statuses).entries()) {
      const rowY = start + i * 23;
      const fraction = rows.length ? count / rows.length : 0;
      text(label, left, rowY, { size: 9, width: 108 });
      doc.roundedRect(barX, rowY + 3, barWidth, 8, 3).fill(SURFACE);
      if (count) doc.rect(barX, rowY + 3, barWidth * fraction, 8).fill(KOL_REPORT_SOURCES.link.color);
      text(`${number(count)}  ·  ${number(Math.round(fraction * 100))}%`, barX + barWidth + 8, rowY, { size: 9, align: 'right', width: 63 });
    }
  }

  doc.rect(0, 0, doc.page.width, 5).fill(KOL_REPORT_SOURCES.link.color);
  text('Gudcare', left, 42, { size: 10, bold: true, color: MUTED });
  text('Laporan KOL', left, 66, { size: 25, bold: true });
  text(brandName, left, doc.y + 6, { size: 11, bold: true });
  text(`${period.kind === 'month' ? 'Bulanan' : 'Mingguan'}  ·  ${period.label} WIB`, left, doc.y + 2, { color: MUTED });
  const cardsY = doc.y + 22;
  const cardWidth = (width - 27) / 4;
  for (const [i, [label, count]] of kolReportMetrics(report).entries()) {
    const x = left + (cardWidth + 9) * i;
    doc.roundedRect(x, cardsY, cardWidth, 54, 6).fill(SURFACE);
    text(label, x + 10, cardsY + 8, { size: 9, color: MUTED, width: cardWidth - 20 });
    text(number(count), x + 10, cardsY + 24, { size: 17, bold: true, width: cardWidth - 20 });
  }

  if (!rows.length) {
    text('Belum ada KOL yang dicatat pada periode ini.', left, cardsY + 74, { color: MUTED });
  }
  progressChart(dailyChart(cardsY + (rows.length ? 78 : 104)));

  if (rows.length) {
    doc.on('pageAdded', () => {
      text('Rincian KOL', left, 34, { size: 15, bold: true, lineBreak: false });
      rule(63);
      doc.x = left;
      doc.y = doc.page.margins.top;
      doc.font('Regular').fontSize(9).fillColor(INK);
    });
    doc.addPage();
    for (const row of rows) {
      doc.font('Bold').fontSize(12);
      const nameHeight = doc.heightOfString(clean(row.name), { width });
      doc.font('Regular').fontSize(9);
      const metadata = `${row.brand_name}  ·  ${row.platform || '-'}  ·  ${row.source}  ·  ${formatKolReportTime(row.created_at)}`;
      const metadataHeight = doc.heightOfString(clean(metadata), { width });
      if (doc.y + nameHeight + metadataHeight + 86 > bottom()) doc.addPage();

      text(row.name, left, doc.y, { size: 12, bold: true });
      text(metadata, left, doc.y + 3, { size: 9, color: MUTED });
      text(`Progress: ${statuses[row.status].label}  ·  Rate card: ${money(row.rate_card_amount)}  ·  Nominal deal: ${money(row.agreed_amount)}`, left, doc.y + 4, { size: 9 });
      if (row.phone) text(`WhatsApp: ${row.phone}`, left, doc.y + 3, { size: 9 });
      for (const [label, value] of [['SOW', row.sow], ['Keterangan', row.notes]]) {
        if (!value) continue;
        if (doc.y + 37 > bottom()) doc.addPage();
        text(label, left, doc.y + 6, { size: 9, bold: true });
        text(value, left, doc.y + 2, { size: 9 });
      }
      if (doc.y + 14 <= bottom()) rule(doc.y + 5);
      doc.y += 14;
    }
  }

  const { start, count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i += 1) {
    doc.switchToPage(start + i);
    text(`Gudcare  ·  ${i + 1} / ${count}`, left, doc.page.height - 31, { size: 8, color: MUTED, align: 'center', height: 14 });
  }
  doc.end();
  return done;
}
