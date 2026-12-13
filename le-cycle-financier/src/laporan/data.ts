import { ringkasBisnis } from '../logic'
import type { Kelompok, TransaksiBisnis } from '../types'
import { dalamRentang, formatTanggal, hariDalam, labelHari, rupiah, todayStr, type JenisLaporan, type Rentang } from '../utils'

export interface BarisHarian {
  tanggal: string
  transaksi: number
  penjualan: number
  pengeluaran: number // HPP + biaya operasional
  labaRugi: number
}

export interface DataLaporan {
  namaBisnis: string
  judul: string
  periode: string
  dibuat: string
  ringkasan: { label: string; nilai: string; warna?: 'plus' | 'minus' }[]
  catatan: string
  harian: BarisHarian[] // hanya hari yang ada transaksinya, urut dari tanggal awal
  grafikJual: Kelompok[]
  grafikLaba: Kelompok[]
  namaFile: string
}

const JUDUL: Record<JenisLaporan, string> = {
  harian: 'Laporan Harian',
  mingguan: 'Laporan Mingguan',
  bulanan: 'Laporan Bulanan',
}

export const SERI_JUAL = [{ nama: 'Penjualan', warna: '#6f8bff' }]
export const SERI_LABA = [{ nama: 'Keuntungan', warna: '#2fb872' }, { nama: 'Pengeluaran', warna: '#f0607c' }]

/** Menyusun semua angka laporan menjadi satu objek yang dipakai oleh PDF, DOC, dan JPG. */
export function susunLaporan(namaBisnis: string, jenis: JenisLaporan, r: Rentang, transaksi: TransaksiBisnis[]): DataLaporan {
  const t = transaksi.filter((x) => dalamRentang(x.tanggal, r))
  const rs = ringkasBisnis(t)

  const hari = hariDalam(r).map((h) => {
    const harian = t.filter((y) => y.tanggal === h)
    return { h, ada: harian.length > 0, x: ringkasBisnis(harian) }
  })

  const nama = namaBisnis.trim() || 'Bisnis Saya'
  const slug = nama.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'Bisnis'

  return {
    namaBisnis: nama,
    judul: JUDUL[jenis],
    periode: r[0] === r[1] ? formatTanggal(r[0]) : `${formatTanggal(r[0])} - ${formatTanggal(r[1])}`,
    dibuat: `Dibuat ${formatTanggal(todayStr())}`,
    ringkasan: [
      { label: 'Total penjualan', nilai: rupiah(rs.penjualan) },
      { label: 'Total modal (terpisah)', nilai: rupiah(rs.modal) },
      { label: 'Total HPP', nilai: rupiah(rs.hpp) },
      { label: 'Total biaya operasional', nilai: rupiah(rs.operasional) },
      { label: 'Total keuntungan', nilai: rupiah(rs.keuntungan), warna: 'plus' },
      { label: 'Total kerugian', nilai: rupiah(rs.kerugian), warna: rs.kerugian > 0 ? 'minus' : undefined },
      { label: 'Jumlah transaksi penjualan', nilai: String(rs.jumlahTransaksi) },
    ],
    catatan: 'Keuntungan bersih = penjualan - HPP - biaya operasional. Modal tidak dihitung sebagai keuntungan.',
    harian: hari
      .filter((d) => d.ada)
      .map((d) => ({
        tanggal: d.h,
        transaksi: d.x.jumlahTransaksi,
        penjualan: d.x.penjualan,
        pengeluaran: d.x.hpp + d.x.operasional,
        labaRugi: d.x.bersih,
      })),
    grafikJual: hari.map((d) => ({ label: labelHari(d.h), nilai: [d.x.penjualan] })),
    grafikLaba: hari.map((d) => ({ label: labelHari(d.h), nilai: [d.x.keuntungan, d.x.hpp + d.x.operasional] })),
    namaFile: `Laporan-${slug}-${jenis}-${r[0]}`,
  }
}