import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { LaporanExportData, Transaksi } from '@/types/api';

export interface ExportFilterContext {
  periodLabel: string;
  dateRangeLabel: string;
  areaLabel: string;
  statusLabel: string;
}

function formatDateTimeId(value: string | null): string {
  if (!value) return '-';
  return new Date(value).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '-';
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

function getPaymentSummary(tx: Transaksi) {
  const paid = tx.pembayaran?.[0];
  if (!paid) {
    return {
      metode: tx.status === 'keluar' ? 'Lunas' : 'Belum Bayar',
      uangDiterima: null as number | null,
      kembalian: null as number | null,
    };
  }
  return {
    metode: paid.metode === 'qris' ? 'QRIS' : 'Tunai (Cash)',
    uangDiterima: paid.uang_diterima ?? null,
    kembalian: paid.kembalian ?? null,
  };
}

function formatAllowedVehicles(
  jenis: Transaksi['area_parkir']['jenis_diizinkan'],
): string {
  if (!Array.isArray(jenis) || jenis.length === 0) return 'Semua Jenis';
  return jenis
    .map((j) => (j === 'mobil' ? 'Mobil' : j === 'motor' ? 'Motor' : 'Lainnya'))
    .join(', ');
}

function buildExportFilename(ext: 'xlsx' | 'pdf'): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `Laporan-Parkir-eParking-${y}${m}${d}-${hh}${mm}.${ext}`;
}

/**
 * Mengekspor laporan rekapitulasi & detail transaksi ke file Excel (.xlsx)
 */
export function exportLaporanToExcel(
  data: LaporanExportData,
  ctx: ExportFilterContext,
) {
  const wb = XLSX.utils.book_new();
  const printedAt = new Date().toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  // Sheet 1: Ringkasan Eksekutif & Okupansi Area
  const summaryRows: Array<Array<string | number>> = [
    ['LAPORAN REKAPITULASI PARKIR — ITC DEPOK CITY'],
    ['Managed by eParking Team'],
    [],
    ['Parameter Filter', 'Nilai'],
    ['Periode', ctx.periodLabel],
    ['Rentang Tanggal (Waktu Masuk)', ctx.dateRangeLabel],
    ['Filter Area Parkir', ctx.areaLabel],
    ['Filter Status Transaksi', ctx.statusLabel],
    ['Tanggal & Waktu Ekspor', printedAt],
    [],
    ['RINGKASAN EKSEKUTIF', 'Nilai'],
    ['Total Pendapatan (Transaksi Keluar)', data.ringkasan.total_pendapatan],
    ['Total Transaksi Selesai', data.ringkasan.total_transaksi_selesai],
    ['Kendaraan Masih Parkir', data.ringkasan.kendaraan_sedang_parkir],
    ['Akumulasi Durasi (Jam)', data.ringkasan.total_durasi_jam],
    ['Total Baris Transaksi Diekspor', data.transaksi.length],
    [],
    [
      'OKUPANSI AREA PARKIR REAL-TIME',
      'Kendaraan Diizinkan',
      'Terisi',
      'Kapasitas',
      'Tersedia',
      'Okupansi (%)',
    ],
    ...data.okupansi_area.map((area) => [
      area.nama_area,
      formatAllowedVehicles(area.jenis_diizinkan),
      area.terisi,
      area.kapasitas,
      area.tersedia,
      `${area.occupancy_rate_persen}%`,
    ]),
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [
    { wch: 36 },
    { wch: 24 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Ringkasan');

  // Sheet 2: Detail Transaksi Lengkap
  const txHeader = [
    'No',
    'Plat Nomor',
    'Jenis Kendaraan',
    'Pemilik',
    'Area Parkir',
    'Petugas Gate',
    'Waktu Masuk',
    'Waktu Keluar',
    'Durasi (Jam)',
    'Status',
    'Metode Bayar',
    'Total Biaya (Rp)',
    'Uang Diterima (Rp)',
    'Kembalian (Rp)',
  ];

  const txRows = data.transaksi.map((tx, idx) => {
    const pay = getPaymentSummary(tx);
    return [
      idx + 1,
      tx.kendaraan.plat_nomor,
      tx.kendaraan.jenis_kendaraan.toUpperCase(),
      tx.kendaraan.pemilik,
      tx.area_parkir.nama_area,
      tx.petugas?.nama_lengkap ?? '-',
      formatDateTimeId(tx.waktu_masuk),
      formatDateTimeId(tx.waktu_keluar),
      tx.durasi_jam ?? 0,
      tx.status.toUpperCase(),
      pay.metode,
      tx.biaya_total ?? 0,
      pay.uangDiterima ?? '-',
      pay.kembalian ?? '-',
    ];
  });

  const totalBiaya = data.transaksi.reduce(
    (sum, tx) => sum + (tx.biaya_total ?? 0),
    0,
  );
  const txFooter = [
    '',
    'TOTAL',
    '',
    '',
    '',
    '',
    '',
    '',
    data.transaksi.reduce((sum, tx) => sum + (tx.durasi_jam ?? 0), 0),
    '',
    '',
    totalBiaya,
    '',
    '',
  ];

  const detailSheet = XLSX.utils.aoa_to_sheet([txHeader, ...txRows, txFooter]);
  detailSheet['!cols'] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 14 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
    { wch: 10 },
    { wch: 15 },
    { wch: 16 },
    { wch: 18 },
    { wch: 15 },
  ];
  XLSX.utils.book_append_sheet(wb, detailSheet, 'Detail Transaksi');

  XLSX.writeFile(wb, buildExportFilename('xlsx'));
}

/**
 * Mengekspor laporan rekapitulasi & detail transaksi ke file PDF (.pdf)
 */
export function exportLaporanToPdf(
  data: LaporanExportData,
  ctx: ExportFilterContext,
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const printedAt = new Date().toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  // Header brand strip
  doc.setFillColor(0, 170, 19);
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('ITC DEPOK CITY — LAPORAN TRANSAKSI PARKIR', 14, 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Managed by eParking Team', 14, 16.5);
  doc.text(`Dicetak: ${printedAt}`, pageWidth - 14, 16.5, {
    align: 'right',
  });

  // Filter metadata
  doc.setTextColor(16, 24, 40);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`Periode: ${ctx.periodLabel}`, 14, 32);
  doc.setFont('helvetica', 'normal');
  doc.text(`Rentang: ${ctx.dateRangeLabel}`, 14, 37.5);
  doc.text(`Area: ${ctx.areaLabel}  |  Status: ${ctx.statusLabel}`, 14, 43);

  // KPI Ringkasan
  autoTable(doc, {
    startY: 47,
    theme: 'grid',
    head: [
      [
        'Total Pendapatan',
        'Transaksi Selesai',
        'Kendaraan Parkir Aktif',
        'Total Durasi',
        'Jumlah Data Diekspor',
      ],
    ],
    body: [
      [
        formatRupiah(data.ringkasan.total_pendapatan),
        `${data.ringkasan.total_transaksi_selesai} transaksi`,
        `${data.ringkasan.kendaraan_sedang_parkir} kendaraan`,
        `${data.ringkasan.total_durasi_jam} Jam`,
        `${data.transaksi.length} baris`,
      ],
    ],
    headStyles: {
      fillColor: [230, 247, 232],
      textColor: [0, 136, 13],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      textColor: [16, 24, 40],
      fontStyle: 'bold',
      fontSize: 9,
    },
    margin: { left: 14, right: 14 },
  });

  const afterKpiY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 68;

  // Detail Transaksi Table
  autoTable(doc, {
    startY: afterKpiY + 5,
    head: [
      [
        'No',
        'Plat Nomor',
        'Jenis',
        'Area Parkir',
        'Petugas',
        'Waktu Masuk',
        'Waktu Keluar',
        'Durasi',
        'Status',
        'Metode',
        'Biaya',
      ],
    ],
    body:
      data.transaksi.length === 0
        ? [['-', 'Tidak ada transaksi pada filter ini', '', '', '', '', '', '', '', '', '']]
        : data.transaksi.map((tx, idx) => {
            const pay = getPaymentSummary(tx);
            return [
              String(idx + 1),
              tx.kendaraan.plat_nomor,
              tx.kendaraan.jenis_kendaraan.toUpperCase(),
              tx.area_parkir.nama_area,
              tx.petugas?.nama_lengkap ?? '-',
              formatDateTimeId(tx.waktu_masuk),
              formatDateTimeId(tx.waktu_keluar),
              tx.durasi_jam ? `${tx.durasi_jam} Jam` : '-',
              tx.status.toUpperCase(),
              pay.metode,
              formatRupiah(tx.biaya_total),
            ];
          }),
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [16, 24, 40],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      7: { halign: 'center', cellWidth: 16 },
      8: { halign: 'center', cellWidth: 16 },
      10: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14, bottom: 16 },
    didDrawPage: (hookData) => {
      const totalPages = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Halaman ${hookData.pageNumber} dari ${totalPages}`,
        pageWidth - 14,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'right' },
      );
    },
  });

  doc.save(buildExportFilename('pdf'));
}

