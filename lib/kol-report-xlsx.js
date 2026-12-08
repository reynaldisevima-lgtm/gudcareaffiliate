import ExcelJS from 'exceljs';
import { formatKolReportTime } from '@/lib/kol-report-period';

const rupiah = '"Rp"#,##0';

function styleHeader(row) {
  row.font = { bold: true, color: { argb: 'FF18181B' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF8F6' } };
  row.alignment = { vertical: 'middle', wrapText: true };
  row.height = 26;
}

export async function kolReportXlsx({ rows, period, brandName, byLink, statuses, buckets }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Gudcare';
  const summary = workbook.addWorksheet('Ringkasan');
  summary.columns = [{ width: 28 }, { width: 52 }];
  styleHeader(summary.addRow(['Laporan KOL', period.kind === 'month' ? 'Bulanan' : 'Mingguan']));
  summary.addRows([
    ['Periode (WIB)', period.label],
    ['Brand', brandName],
    ['KOL dicatat', rows.length],
    ['Dari link tim', byLink],
    [],
  ]);
  styleHeader(summary.addRow(['Progress terkini', 'Jumlah KOL']));
  for (const { label, count } of Object.values(statuses)) summary.addRow([label, count]);
  summary.addRow([]);
  styleHeader(summary.addRow(['Tanggal (WIB)', 'KOL dicatat']));
  for (const { date, count } of buckets) summary.addRow([date, count]);

  const data = workbook.addWorksheet('Data KOL', { views: [{ state: 'frozen', ySplit: 1 }] });
  data.columns = [
    { header: 'Dicatat (WIB)', width: 27 },
    { header: 'Nama KOL', width: 27 },
    { header: 'Brand', width: 23 },
    { header: 'Platform', width: 21 },
    { header: 'Sumber', width: 16 },
    { header: 'Progress', width: 22 },
    { header: 'WhatsApp', width: 22, style: { numFmt: '@' } },
    { header: 'Rate card (Rp)', width: 22, style: { numFmt: rupiah } },
    { header: 'Nominal deal (Rp)', width: 22, style: { numFmt: rupiah } },
    { header: 'SOW', width: 44 },
    { header: 'Keterangan', width: 44 },
  ];
  styleHeader(data.getRow(1));
  data.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: data.columns.length } };
  for (const row of rows) {
    data.addRow([
      formatKolReportTime(row.created_at), row.name, row.brand_name, row.platform, row.source,
      statuses[row.status].label, row.phone || '',
      row.rate_card_amount == null ? null : Number(row.rate_card_amount),
      row.agreed_amount == null ? null : Number(row.agreed_amount), row.sow || '', row.notes || '',
    ]).alignment = { vertical: 'top', wrapText: true };
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
