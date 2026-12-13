import type { Kelompok } from '../types'
import { formatTanggal, rupiah } from '../utils'
import { SERI_JUAL, SERI_LABA, type DataLaporan } from './data'

type Seri = { nama: string; warna: string }

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
const C = {
  ungu: '#352d62', teks: '#1f1b3a', muted: '#6b6890', garis: '#e6e3f2',
  latar: '#f4f1ff', plus: '#15803d', minus: '#dc2626',
}

function buatCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas tidak tersedia di perangkat ini')
  return { canvas, ctx }
}

/* ---------------------------------------------------------------
   Grafik batang di canvas (dipakai oleh JPG, dan disisipkan ke PDF dan DOC)
   --------------------------------------------------------------- */
function gambarGrafik(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, data: Kelompok[], seri: Seri[]) {
  const atas = 30, bawah = 26
  const area = h - atas - bawah
  const maks = Math.max(0, ...data.flatMap((d) => d.nilai))

  // legenda
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.font = `15px ${FONT}`
  let lx = x
  for (const s of seri) {
    ctx.fillStyle = s.warna
    ctx.fillRect(lx, y + 6, 14, 14)
    ctx.fillStyle = C.muted
    ctx.fillText(s.nama, lx + 20, y + 13)
    lx += 20 + ctx.measureText(s.nama).width + 26
  }

  // garis dasar
  ctx.strokeStyle = C.garis
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x, y + atas + area + 0.5)
  ctx.lineTo(x + w, y + atas + area + 0.5)
  ctx.stroke()

  if (maks === 0) {
    ctx.fillStyle = C.muted
    ctx.textAlign = 'center'
    ctx.fillText('Belum ada data pada periode ini', x + w / 2, y + atas + area / 2)
    return
  }

  const grup = w / data.length
  const barW = Math.min(28, (grup - 6) / seri.length)
  const lebarBaris = barW * seri.length
  const langkah = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor(w / 58))))
  ctx.font = `13px ${FONT}`
  data.forEach((g, i) => {
    const x0 = x + i * grup + (grup - lebarBaris) / 2
    g.nilai.forEach((v, j) => {
      const bh = (Math.max(0, v) / maks) * area
      ctx.fillStyle = seri[j].warna
      ctx.fillRect(x0 + j * barW, y + atas + area - bh, barW - 2, bh)
    })
    if (i % langkah === 0) {
      ctx.fillStyle = C.muted
      ctx.textAlign = 'center'
      ctx.fillText(g.label, x + i * grup + grup / 2, y + h - 10)
    }
  })
}

function grafikPng(data: Kelompok[], seri: Seri[], w = 960, h = 300): string {
  const { canvas, ctx } = buatCanvas(w, h)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  gambarGrafik(ctx, 10, 4, w - 20, h - 8, data, seri)
  return canvas.toDataURL('image/png')
}

const dataUrlKeBytes = (url: string) => Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0))
const rp = (n: number) => rupiah(n)

/* ---------------------------------------------------------------
   JPG
   --------------------------------------------------------------- */
function bungkus(ctx: CanvasRenderingContext2D, teks: string, lebar: number): string[] {
  const baris: string[] = []
  let cur = ''
  for (const kata of teks.split(' ')) {
    const coba = cur ? `${cur} ${kata}` : kata
    if (ctx.measureText(coba).width > lebar && cur) {
      baris.push(cur)
      cur = kata
    } else cur = coba
  }
  if (cur) baris.push(cur)
  return baris
}

export async function buatJpg(d: DataLaporan): Promise<Blob> {
  const W = 1080, P = 48
  // digambar di kanvas tinggi lalu dipotong sesuai isi
  const { canvas: besar, ctx } = buatCanvas(W, 6000)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, 6000)

  // kepala
  ctx.fillStyle = C.ungu
  ctx.fillRect(0, 0, W, 176)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#ffffff'
  ctx.font = `bold 42px ${FONT}`
  ctx.fillText(d.namaBisnis, P, 80)
  ctx.fillStyle = '#d9d4ff'
  ctx.font = `26px ${FONT}`
  ctx.fillText(d.judul, P, 122)
  ctx.font = `22px ${FONT}`
  ctx.fillText(d.periode, P, 156)

  let y = 226
  const judul = (t: string) => {
    ctx.fillStyle = C.teks
    ctx.textAlign = 'left'
    ctx.font = `bold 28px ${FONT}`
    ctx.fillText(t, P, y)
    y += 24
  }

  // ringkasan
  judul('Ringkasan')
  ctx.font = `24px ${FONT}`
  for (const r of d.ringkasan) {
    y += 46
    ctx.fillStyle = C.teks
    ctx.font = `24px ${FONT}`
    ctx.textAlign = 'left'
    ctx.fillText(r.label, P, y)
    ctx.font = `bold 24px ${FONT}`
    ctx.textAlign = 'right'
    ctx.fillStyle = r.warna === 'plus' ? C.plus : r.warna === 'minus' ? C.minus : C.teks
    ctx.fillText(r.nilai, W - P, y)
    ctx.strokeStyle = C.garis
    ctx.beginPath()
    ctx.moveTo(P, y + 14.5)
    ctx.lineTo(W - P, y + 14.5)
    ctx.stroke()
  }
  y += 40
  ctx.font = `italic 19px ${FONT}`
  ctx.fillStyle = C.muted
  ctx.textAlign = 'left'
  for (const baris of bungkus(ctx, d.catatan, W - 2 * P)) {
    ctx.fillText(baris, P, y)
    y += 28
  }

  // grafik
  for (const [teks, data, seri] of [
    ['Perkembangan Penjualan', d.grafikJual, SERI_JUAL],
    ['Keuntungan & Pengeluaran', d.grafikLaba, SERI_LABA],
  ] as const) {
    y += 40
    judul(teks)
    y += 14
    gambarGrafik(ctx, P, y, W - 2 * P, 300, [...data], [...seri])
    y += 300
  }

  // rincian harian
  y += 44
  judul('Rincian Harian')
  y += 16
  const kolom = { tgl: P + 14, trx: 560, jual: 800, laba: W - P - 14 }
  ctx.fillStyle = C.latar
  ctx.fillRect(P, y, W - 2 * P, 52)
  ctx.fillStyle = C.muted
  ctx.font = `bold 20px ${FONT}`
  ctx.textAlign = 'left'
  ctx.fillText('Tanggal', kolom.tgl, y + 34)
  ctx.textAlign = 'right'
  ctx.fillText('Transaksi', kolom.trx, y + 34)
  ctx.fillText('Penjualan', kolom.jual, y + 34)
  ctx.fillText('Laba/Rugi', kolom.laba, y + 34)
  y += 52
  if (d.harian.length === 0) {
    ctx.fillStyle = C.muted
    ctx.textAlign = 'center'
    ctx.font = `22px ${FONT}`
    ctx.fillText('Belum ada transaksi pada periode ini.', W / 2, y + 44)
    y += 70
  }
  for (const b of d.harian) {
    ctx.font = `22px ${FONT}`
    ctx.fillStyle = C.teks
    ctx.textAlign = 'left'
    ctx.fillText(formatTanggal(b.tanggal), kolom.tgl, y + 34)
    ctx.textAlign = 'right'
    ctx.fillText(String(b.transaksi), kolom.trx, y + 34)
    ctx.fillText(rp(b.penjualan), kolom.jual, y + 34)
    ctx.font = `bold 22px ${FONT}`
    ctx.fillStyle = b.labaRugi < 0 ? C.minus : C.plus
    ctx.fillText(rp(b.labaRugi), kolom.laba, y + 34)
    ctx.strokeStyle = C.garis
    ctx.beginPath()
    ctx.moveTo(P, y + 52.5)
    ctx.lineTo(W - P, y + 52.5)
    ctx.stroke()
    y += 52
  }

  // kaki
  y += 50
  ctx.fillStyle = C.muted
  ctx.font = `18px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(`Le Cycle Financier  •  ${d.dibuat}`, W / 2, y)
  y += 40

  const { canvas: hasil, ctx: c2 } = buatCanvas(W, Math.min(y, 6000))
  c2.drawImage(besar, 0, 0)
  const blob = await new Promise<Blob | null>((res) => hasil.toBlob(res, 'image/jpeg', 0.92))
  if (!blob) throw new Error('Gagal membuat gambar JPG')
  return blob
}

/* ---------------------------------------------------------------
   PDF  (jsPDF dimuat hanya saat dibutuhkan)
   --------------------------------------------------------------- */
export async function buatPdf(d: DataLaporan): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const halW = doc.internal.pageSize.getWidth()
  const halH = doc.internal.pageSize.getHeight()
  const L = 40
  const lebar = halW - 2 * L

  doc.setFillColor(53, 45, 98)
  doc.rect(0, 0, halW, 96, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text(d.namaBisnis, L, 42)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.text(d.judul, L, 62)
  doc.text(d.periode, L, 80)

  autoTable(doc, {
    startY: 116,
    margin: { left: L, right: L },
    head: [['Ringkasan', '']],
    body: d.ringkasan.map((r) => [r.label, r.nilai]),
    theme: 'striped',
    headStyles: { fillColor: [53, 45, 98] },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: (h) => {
      if (h.section === 'body' && h.column.index === 1) {
        const w = d.ringkasan[h.row.index].warna
        if (w === 'plus') h.cell.styles.textColor = [21, 128, 61]
        if (w === 'minus') h.cell.styles.textColor = [220, 38, 38]
      }
    },
  })

  // jspdf-autotable menyimpan posisi akhir tabel di doc.lastAutoTable
  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(9)
  doc.setTextColor(107, 104, 144)
  const cat = doc.splitTextToSize(d.catatan, lebar)
  doc.text(cat, L, y)
  y += cat.length * 12 + 18

  const grafikH = (lebar * 300) / 960
  for (const [teks, data, seri] of [
    ['Perkembangan Penjualan', d.grafikJual, SERI_JUAL],
    ['Keuntungan & Pengeluaran', d.grafikLaba, SERI_LABA],
  ] as const) {
    if (y + grafikH + 40 > halH - 40) {
      doc.addPage()
      y = 50
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(31, 27, 58)
    doc.text(teks, L, y)
    doc.addImage(grafikPng([...data], [...seri]), 'PNG', L, y + 8, lebar, grafikH)
    y += grafikH + 36
  }

  if (y + 90 > halH - 40) {
    doc.addPage()
    y = 50
  }
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(31, 27, 58)
  doc.text('Rincian Harian', L, y)
  autoTable(doc, {
    startY: y + 8,
    margin: { left: L, right: L },
    head: [['Tanggal', 'Transaksi', 'Penjualan', 'Laba/Rugi']],
    body: d.harian.length
      ? d.harian.map((b) => [formatTanggal(b.tanggal), String(b.transaksi), rp(b.penjualan), rp(b.labaRugi)])
      : [[{ content: 'Belum ada transaksi pada periode ini.', colSpan: 4, styles: { halign: 'center' as const } }]],
    theme: 'striped',
    headStyles: { fillColor: [53, 45, 98] },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: (h) => {
      if (h.section === 'body' && h.column.index === 3 && d.harian[h.row.index]) {
        h.cell.styles.textColor = d.harian[h.row.index].labaRugi < 0 ? [220, 38, 38] : [21, 128, 61]
      }
    },
  })

  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(107, 104, 144)
    doc.text(`Le Cycle Financier  |  ${d.dibuat}`, L, halH - 20)
    doc.text(`Halaman ${i} dari ${n}`, halW - L, halH - 20, { align: 'right' })
  }
  return doc.output('blob')
}

/* ---------------------------------------------------------------
   DOC  (berkas .docx, bisa dibuka di Word, WPS, dan Google Docs)
   --------------------------------------------------------------- */
export async function buatDocx(d: DataLaporan): Promise<Blob> {
  const {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ImageRun, ShadingType,
  } = await import('docx')

  const sel = (teks: string, o: { tebal?: boolean; kanan?: boolean; warna?: string; isi?: string } = {}) =>
    new TableCell({
      shading: o.isi ? { type: ShadingType.CLEAR, fill: o.isi, color: 'auto' } : undefined,
      margins: { top: 70, bottom: 70, left: 110, right: 110 },
      children: [
        new Paragraph({
          alignment: o.kanan ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [new TextRun({ text: teks, bold: o.tebal, color: o.warna })],
        }),
      ],
    })
  const tabel = (baris: InstanceType<typeof TableCell>[][]) =>
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: baris.map((c) => new TableRow({ children: c })) })
  const warnaTeks = (w?: 'plus' | 'minus') => (w === 'plus' ? '15803D' : w === 'minus' ? 'DC2626' : undefined)
  const judul = (t: string) =>
    new Paragraph({ spacing: { before: 300, after: 120 }, children: [new TextRun({ text: t, bold: true, size: 28 })] })
  const gambar = (url: string) =>
    new Paragraph({
      children: [new ImageRun({ type: 'png', data: dataUrlKeBytes(url), transformation: { width: 600, height: 188 } })],
    })

  const anak = [
    new Paragraph({ children: [new TextRun({ text: d.namaBisnis, bold: true, size: 40, color: '352D62' })] }),
    new Paragraph({ children: [new TextRun({ text: d.judul, size: 28 })] }),
    new Paragraph({ children: [new TextRun({ text: d.periode, size: 22, color: '6B6890' })] }),

    judul('Ringkasan'),
    tabel(
      d.ringkasan.map((r) => [
        sel(r.label),
        sel(r.nilai, { tebal: true, kanan: true, warna: warnaTeks(r.warna) }),
      ]),
    ),
    new Paragraph({ spacing: { before: 100 }, children: [new TextRun({ text: d.catatan, italics: true, size: 18, color: '6B6890' })] }),

    judul('Perkembangan Penjualan'),
    gambar(grafikPng(d.grafikJual, SERI_JUAL)),
    judul('Keuntungan & Pengeluaran'),
    gambar(grafikPng(d.grafikLaba, SERI_LABA)),

    judul('Rincian Harian'),
    tabel([
      ['Tanggal', 'Transaksi', 'Penjualan', 'Laba/Rugi'].map((t, i) => sel(t, { tebal: true, kanan: i > 0, isi: 'F4F1FF' })),
      ...(d.harian.length
        ? d.harian.map((b) => [
            sel(formatTanggal(b.tanggal)),
            sel(String(b.transaksi), { kanan: true }),
            sel(rp(b.penjualan), { kanan: true }),
            sel(rp(b.labaRugi), { kanan: true, tebal: true, warna: b.labaRugi < 0 ? 'DC2626' : '15803D' }),
          ])
        : [[sel('Belum ada transaksi pada periode ini.'), sel(''), sel(''), sel('')]]),
    ]),
    new Paragraph({ spacing: { before: 300 }, children: [new TextRun({ text: `Le Cycle Financier  •  ${d.dibuat}`, size: 18, color: '6B6890' })] }),
  ]

  return Packer.toBlob(new Document({ sections: [{ children: anak }] }))
}