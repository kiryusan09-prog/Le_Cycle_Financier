export type Mode = 'biasa' | 'bisnis'

/* ---------- Mode Biasa ---------- */
export type JenisSaldo = 'cash' | 'e-wallet' | 'rekening' | 'tabungan'
export type JenisTransaksi = 'pemasukan' | 'pengeluaran'

export interface SumberSaldo {
  id: string
  nama: string
  jenis: JenisSaldo
  saldoAwal: number
  keterangan: string
}

export interface TransaksiBiasa {
  id: string
  nama: string
  jenis: JenisTransaksi
  jumlah: number
  kategori: string
  sumberSaldo: string // berisi id SumberSaldo
  tanggal: string // format YYYY-MM-DD
  keterangan: string
}

export interface PindahSaldo {
  id: string
  dari: string // id SumberSaldo
  ke: string // id SumberSaldo
  jumlah: number
  tanggal: string
  keterangan: string
}

export interface DataBiasa {
  namaPengguna: string
  sumber: SumberSaldo[]
  transaksi: TransaksiBiasa[]
  pindah: PindahSaldo[]
}

/* ---------- Mode Bisnis ---------- */
export type JenisBisnis = 'modal' | 'penjualan' | 'pengeluaran'

export interface TransaksiBisnis {
  id: string
  nama: string
  jenis: JenisBisnis
  jumlah: number // nominal total transaksi
  jumlahProduk?: number // khusus penjualan
  hargaJual?: number // harga jual per produk (khusus penjualan)
  hpp?: number // HPP per produk (khusus penjualan)
  tipeModal?: 'awal' | 'tambahan' // khusus modal
  kategori: string
  tanggal: string
  keterangan: string
}

export interface DataBisnis {
  namaBisnis: string
  transaksi: TransaksiBisnis[]
}

/* ---------- Umum ---------- */
export interface Kelompok {
  label: string
  nilai: number[]
}

export interface ArusItem {
  id: string
  tanggal: string
  nama: string
  arah: 'masuk' | 'keluar'
  jumlah: number
}
