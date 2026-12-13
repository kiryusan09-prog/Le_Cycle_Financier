import { useId, useRef, type ReactNode } from 'react'
import type { Kelompok } from '../types'
import { formatRibuan, hanyaAngka, rupiah } from '../utils'

export const Kosong = ({ teks }: { teks: string }) => <p className="empty">{teks}</p>

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}
/**
 * Kolom nominal rupiah: titik ribuan otomatis dan tombol "000".
 * `value` berisi angka saja (mis. "1250000"), tampilannya "1.250.000".
 */
export function InputNominal({ label, value, onChange }: { label: string; value: string; onChange: (digit: string) => void }) {
  const id = useId()
  const ref = useRef<HTMLInputElement>(null)

  const tambahNol = () => {
    if (value && value !== '0') onChange(hanyaAngka(value + '000'))
    ref.current?.focus()
  }

  return (
    <div className="field">
      <label className="lbl" htmlFor={id}>{label}</label>
      <div className="nominal">
        <span className="rp">Rp</span>
        <input
          id={id} ref={ref} className="input" inputMode="numeric" autoComplete="off" placeholder="0"
          value={formatRibuan(value)} onChange={(e) => onChange(hanyaAngka(e.target.value))}
        />
        {/* onPointerDown dicegah supaya keyboard tidak menutup saat tombol ditekan */}
        <button type="button" className="k000" aria-label="Tambah tiga nol" onPointerDown={(e) => e.preventDefault()} onClick={tambahNol}>
          000
        </button>
      </div>
    </div>
  )
}
export function Stat({ label, nilai, tone }: { label: string; nilai: string; tone?: 'plus' | 'minus' }) {
  return (
    <div className="stat">
      <small>{label}</small>
      <strong className={tone}>{nilai}</strong>
    </div>
  )
}

export function Chips<T extends string>({
  opsi, nilai, onChange,
}: {
  opsi: readonly (readonly [T, string])[]
  nilai: T
  onChange: (v: T) => void
}) {
  return (
    <div className="chips">
      {opsi.map(([v, label]) => (
        <button key={v} type="button" className={v === nilai ? 'chip on' : 'chip'} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function Modal({ judul, onTutup, children }: { judul: string; onTutup: () => void; children: ReactNode }) {
  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-modal="true" aria-label={judul}>
        <div className="sheet-head">
          <h3>{judul}</h3>
          <button type="button" className="icon-btn" onClick={onTutup} aria-label="Tutup">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export interface Seri {
  nama: string
  warna: string
}

/** Grafik batang SVG sederhana (tanpa library, jadi tetap jalan offline). */
export function BarChart({ data, seri }: { data: Kelompok[]; seri: Seri[] }) {
  const maks = Math.max(0, ...data.flatMap((d) => d.nilai))
  if (maks === 0) return <Kosong teks="Belum ada data untuk grafik." />

  const tinggi = 150, atas = 8, bawah = 22, lebarBar = 12, jarak = 3
  const lebarBaris = seri.length * (lebarBar + jarak) - jarak
  const grup = Math.max(lebarBaris + 14, 300 / data.length)
  const area = tinggi - atas - bawah

  return (
    <div className="chart">
      <div className="chart-scroll">
        <svg width={data.length * grup} height={tinggi} role="img" aria-label="Grafik batang">
          {data.map((g, i) => {
            const x0 = i * grup + (grup - lebarBaris) / 2
            return (
              <g key={i}>
                {g.nilai.map((v, j) => {
                  const h = (Math.max(0, v) / maks) * area
                  return (
                    <rect key={j} x={x0 + j * (lebarBar + jarak)} y={atas + area - h} width={lebarBar} height={h} rx={3} fill={seri[j].warna}>
                      <title>{`${seri[j].nama}: ${rupiah(v)}`}</title>
                    </rect>
                  )
                })}
                <text x={i * grup + grup / 2} y={tinggi - 6} textAnchor="middle" fontSize="9" fill="#64748b">
                  {g.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="legend">
        {seri.map((s) => (
          <span key={s.nama}><i style={{ background: s.warna }} />{s.nama}</span>
        ))}
      </div>
    </div>
  )
}
