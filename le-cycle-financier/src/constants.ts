import type { JenisBisnis, JenisSaldo } from './types'

// Ganti nama aplikasi cukup di satu tempat ini.
export const APP_NAME = 'Le Cycle Financier'

export const KEY_BIASA = 'lcf:biasa'
export const KEY_BISNIS = 'lcf:bisnis'
export const KEY_MODE = 'lcf:mode'

export const KATEGORI_MASUK = ['Uang Saku', 'Gaji', 'Bonus', 'Hadiah', 'Lainnya']
export const KATEGORI_KELUAR = [
  'Makanan', 'Transportasi', 'Belanja', 'Tagihan', 'Hiburan', 'Pendidikan', 'Kesehatan', 'Lainnya',
]
export const KATEGORI_PENJUALAN = ['Produk', 'Jasa']
export const KATEGORI_BIAYA = ['Sewa', 'Listrik & Air', 'Transportasi', 'Pemasaran', 'Perlengkapan', 'Lainnya']

export const LABEL_SALDO: Record<JenisSaldo, string> = {
  cash: 'Cash',
  'e-wallet': 'E-Wallet',
  rekening: 'Rekening Bank',
  tabungan: 'Tabungan',
}

export const LABEL_BISNIS: Record<JenisBisnis, string> = {
  modal: 'Modal',
  penjualan: 'Penjualan',
  pengeluaran: 'Pengeluaran',
}
/* Ikon bulat di daftar transaksi dan sumber saldo */
const IKON_KATEGORI: Record<string, string> = {
  'Uang Saku': '💵', Gaji: '💼', Bonus: '🎁', Hadiah: '🎉', Makanan: '🍜', Transportasi: '🚌',
  Belanja: '🛍️', Tagihan: '🧾', Hiburan: '🎮', Pendidikan: '📚', Kesehatan: '💊', Sewa: '🏠',
  'Listrik & Air': '💡', Pemasaran: '📣', Perlengkapan: '📦', Produk: '🛒', Jasa: '🛠️', Modal: '💼',
}
export const ikonKategori = (k: string) => IKON_KATEGORI[k] ?? '✨'

export const IKON_SALDO: Record<JenisSaldo, string> = {
  cash: '💵', 'e-wallet': '📱', rekening: '🏦', tabungan: '🐷',
}