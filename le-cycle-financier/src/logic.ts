import type { ArusItem, DataBiasa, JenisTransaksi, Kelompok, TransaksiBiasa, TransaksiBisnis } from './types'
import { labelHari, sum } from './utils'

/* ================= MODE BIASA ================= */

/** Saldo tiap sumber = saldo awal + pemasukan - pengeluaran +/- pindah saldo. */
export function hitungSaldo(d: DataBiasa): Record<string, number> {
  const s: Record<string, number> = {}
  d.sumber.forEach((x) => (s[x.id] = x.saldoAwal))
  d.transaksi.forEach((t) => {
    s[t.sumberSaldo] = (s[t.sumberSaldo] ?? 0) + (t.jenis === 'pemasukan' ? t.jumlah : -t.jumlah)
  })
  d.pindah.forEach((p) => {
    s[p.dari] = (s[p.dari] ?? 0) - p.jumlah
    s[p.ke] = (s[p.ke] ?? 0) + p.jumlah
  })
  return s
}

export const totalSaldo = (d: DataBiasa, s: Record<string, number>) => sum(d.sumber.map((x) => s[x.id] ?? 0))

export function ringkasBiasa(t: TransaksiBiasa[]) {
  const masuk = sum(t.filter((x) => x.jenis === 'pemasukan').map((x) => x.jumlah))
  const keluar = sum(t.filter((x) => x.jenis === 'pengeluaran').map((x) => x.jumlah))
  return { masuk, keluar, selisih: masuk - keluar }
}

export function grafikBiasa(t: TransaksiBiasa[], hari: string[]): Kelompok[] {
  return hari.map((h) => {
    const r = ringkasBiasa(t.filter((x) => x.tanggal === h))
    return { label: labelHari(h), nilai: [r.masuk, r.keluar] }
  })
}

export function perKategori(t: TransaksiBiasa[], jenis: JenisTransaksi) {
  const m = new Map<string, number>()
  t.filter((x) => x.jenis === jenis).forEach((x) => m.set(x.kategori, (m.get(x.kategori) ?? 0) + x.jumlah))
  return [...m].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah)
}
export interface SaranNama {
  nama: string
  kategori: string
  sumberSaldo: string
  jumlahPakai: number
}

/**
 * Nama transaksi yang pernah dipakai, diurutkan dari yang paling sering.
 * Kategori dan sumber saldo diambil dari pemakaian terbaru (daftar transaksi: terbaru di depan).
 */
export function namaSering(t: TransaksiBiasa[], jenis: JenisTransaksi): SaranNama[] {
  const m = new Map<string, SaranNama>()
  for (const x of t) {
    if (x.jenis !== jenis || !x.nama.trim()) continue
    const kunci = x.nama.trim().toLowerCase()
    const ada = m.get(kunci)
    if (ada) ada.jumlahPakai++
    else m.set(kunci, { nama: x.nama.trim(), kategori: x.kategori, sumberSaldo: x.sumberSaldo, jumlahPakai: 1 })
  }
  return [...m.values()].sort((a, b) => b.jumlahPakai - a.jumlahPakai)
}

/* ================= MODE BISNIS ================= */

export const totalHpp = (t: TransaksiBisnis) => (t.hpp ?? 0) * (t.jumlahProduk ?? 0)
export const labaKotor = (t: TransaksiBisnis) => t.jumlah - totalHpp(t)

/**
 * Rumus (PRD 8.4):
 *  Keuntungan bersih = Penjualan - HPP - Biaya operasional   (negatif = kerugian)
 *  Uang masuk        = Modal + Penjualan
 *  Uang keluar       = HPP + Biaya operasional
 *  Saldo kas         = Uang masuk - Uang keluar              (saldo awal kas = 0)
 * Modal TIDAK dihitung sebagai keuntungan.
 */
export function ringkasBisnis(t: TransaksiBisnis[]) {
  const jual = t.filter((x) => x.jenis === 'penjualan')
  const modal = sum(t.filter((x) => x.jenis === 'modal').map((x) => x.jumlah))
  const penjualan = sum(jual.map((x) => x.jumlah))
  const hpp = sum(jual.map(totalHpp))
  const operasional = sum(t.filter((x) => x.jenis === 'pengeluaran').map((x) => x.jumlah))
  const bersih = penjualan - hpp - operasional
  const masuk = modal + penjualan
  const keluar = hpp + operasional
  return {
    modal, penjualan, hpp, operasional, bersih,
    keuntungan: Math.max(bersih, 0),
    kerugian: Math.max(-bersih, 0),
    jumlahTransaksi: jual.length,
    masuk, keluar, arusBersih: masuk - keluar,
  }
}

/** Mengubah transaksi bisnis menjadi daftar uang masuk / uang keluar. */
export function itemArusKas(t: TransaksiBisnis[]): ArusItem[] {
  return t.flatMap((x): ArusItem[] => {
    if (x.jenis === 'penjualan') {
      const out: ArusItem[] = [{ id: x.id + ':jual', tanggal: x.tanggal, nama: x.nama, arah: 'masuk', jumlah: x.jumlah }]
      if (totalHpp(x) > 0) {
        out.push({ id: x.id + ':hpp', tanggal: x.tanggal, nama: `HPP ${x.nama}`, arah: 'keluar', jumlah: totalHpp(x) })
      }
      return out
    }
    return [{ id: x.id, tanggal: x.tanggal, nama: x.nama, arah: x.jenis === 'modal' ? 'masuk' : 'keluar', jumlah: x.jumlah }]
  })
}
