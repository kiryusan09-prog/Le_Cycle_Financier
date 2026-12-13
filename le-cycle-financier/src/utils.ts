export type Rentang = [string, string]
export type Periode = 'hari' | '7hari' | 'bulan' | 'semua'
export type JenisLaporan = 'harian' | 'mingguan' | 'bulanan'

export const PERIODE_OPSI = [
  ['hari', 'Hari ini'],
  ['7hari', '7 Hari'],
  ['bulan', 'Bulan ini'],
  ['semua', 'Semua'],
] as const

export const LAPORAN_OPSI = [
  ['harian', 'Harian'],
  ['mingguan', 'Mingguan'],
  ['bulanan', 'Bulanan'],
] as const

/* Tanggal disimpan sebagai teks YYYY-MM-DD memakai zona waktu perangkat
   (bukan toISOString, supaya tidak mundur sehari di zona WIB). */
const pad = (n: number) => String(n).padStart(2, '0')
export const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayStr = () => toDateStr(new Date())

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

export const formatTanggal = (s: string) =>
  parseDate(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

export const labelHari = (s: string) => `${s.slice(8)}/${s.slice(5, 7)}`

export const rupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n)

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export const urutTanggal = <T extends { tanggal: string }>(xs: T[]) =>
  [...xs].sort((a, b) => b.tanggal.localeCompare(a.tanggal))

export const dalamRentang = (tgl: string, r: Rentang | null) => r === null || (tgl >= r[0] && tgl <= r[1])

export function rentangBulan(s: string): Rentang {
  const d = parseDate(s)
  return [toDateStr(new Date(d.getFullYear(), d.getMonth(), 1)), toDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0))]
}

export function rentangPeriode(p: Periode): Rentang | null {
  const t = todayStr()
  if (p === 'hari') return [t, t]
  if (p === '7hari') return [addDays(t, -6), t]
  if (p === 'bulan') return rentangBulan(t)
  return null // semua
}

export function rentangLaporan(j: JenisLaporan, acuan: string): Rentang {
  if (j === 'harian') return [acuan, acuan]
  if (j === 'mingguan') {
    const hariKe = (parseDate(acuan).getDay() + 6) % 7 // Senin = 0
    const awal = addDays(acuan, -hariKe)
    return [awal, addDays(awal, 6)]
  }
  return rentangBulan(acuan)
}

export function hariDalam([a, b]: Rentang): string[] {
  const out: string[] = []
  for (let d = a; d <= b; d = addDays(d, 1)) out.push(d)
  return out
}

export const hariTerakhir = (n: number) => hariDalam([addDays(todayStr(), -(n - 1)), todayStr()])
/** Ambil angka saja dari teks, buang nol di depan, maksimal 12 digit. */
export const hanyaAngka = (s: string) => s.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12)

/** "1250000" -> "1.250.000" */
export const formatRibuan = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')