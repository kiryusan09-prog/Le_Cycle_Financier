import { useState, type FormEvent } from 'react'
import { Chips, Field, Modal } from '../components/ui'
import { KATEGORI_BIAYA, KATEGORI_PENJUALAN, LABEL_BISNIS } from '../constants'
import type { JenisBisnis, TransaksiBisnis } from '../types'
import { rupiah, todayStr } from '../utils'

const TIPE_MODAL = [['awal', 'Modal Awal'], ['tambahan', 'Tambahan Modal']] as const

/** Satu form untuk tiga jenis: modal, penjualan, pengeluaran. */
export function FormBisnis({ jenis, awal, onSimpan, onTutup }: {
  jenis: JenisBisnis
  awal?: TransaksiBisnis
  onSimpan: (t: Omit<TransaksiBisnis, 'id'>) => void
  onTutup: () => void
}) {
  const daftarKategori = jenis === 'penjualan' ? KATEGORI_PENJUALAN : KATEGORI_BIAYA
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [tipeModal, setTipeModal] = useState<'awal' | 'tambahan'>(awal?.tipeModal ?? 'awal')
  const [jumlah, setJumlah] = useState(awal && jenis !== 'penjualan' ? String(awal.jumlah) : '')
  const [jmlProduk, setJmlProduk] = useState(awal?.jumlahProduk !== undefined ? String(awal.jumlahProduk) : '1')
  const [hargaJual, setHargaJual] = useState(awal?.hargaJual !== undefined ? String(awal.hargaJual) : '')
  const [hpp, setHpp] = useState(awal?.hpp !== undefined ? String(awal.hpp) : '')
  const [kategori, setKategori] = useState(awal?.kategori ?? daftarKategori[0])
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? todayStr())
  const [ket, setKet] = useState(awal?.keterangan ?? '')
  const [err, setErr] = useState('')

  // Pratinjau otomatis untuk penjualan
  const qty = Number(jmlProduk) || 0
  const totalJual = Math.round(qty * (Number(hargaJual) || 0))
  const totalHpp = Math.round(qty * (Number(hpp) || 0))

  const simpan = (e: FormEvent) => {
    e.preventDefault()
    if (!tanggal) return setErr('Tanggal wajib diisi.')
    const dasar = { tanggal, keterangan: ket.trim() }

    if (jenis === 'penjualan') {
      const hj = Number(hargaJual)
      const hp = hpp.trim() === '' ? 0 : Number(hpp)
      if (!nama.trim()) return setErr('Nama produk atau jasa wajib diisi.')
      if (!Number.isFinite(qty) || qty <= 0) return setErr('Jumlah produk harus lebih dari 0.')
      if (!hargaJual.trim() || !Number.isFinite(hj) || hj <= 0) return setErr('Harga jual harus lebih dari 0.')
      if (!Number.isFinite(hp) || hp < 0) return setErr('HPP tidak boleh negatif.')
      return onSimpan({ ...dasar, nama: nama.trim(), jenis, jumlah: totalJual, jumlahProduk: qty, hargaJual: hj, hpp: hp, kategori })
    }

    const n = Math.round(Number(jumlah))
    if (!jumlah.trim() || !Number.isFinite(n) || n <= 0) return setErr('Nominal harus berupa angka lebih dari 0.')

    if (jenis === 'modal') {
      const namaModal = nama.trim() || (tipeModal === 'awal' ? 'Modal Awal' : 'Tambahan Modal')
      return onSimpan({ ...dasar, nama: namaModal, jenis, jumlah: n, tipeModal, kategori: 'Modal' })
    }

    if (!nama.trim()) return setErr('Nama pengeluaran wajib diisi.')
    onSimpan({ ...dasar, nama: nama.trim(), jenis, jumlah: n, kategori })
  }

  return (
    <Modal judul={`${awal ? 'Ubah' : 'Tambah'} ${LABEL_BISNIS[jenis]}`} onTutup={onTutup}>
      <form onSubmit={simpan} noValidate>
        {err && <p className="error">{err}</p>}

        {jenis === 'modal' && <Chips opsi={TIPE_MODAL} nilai={tipeModal} onChange={setTipeModal} />}

        <Field label={jenis === 'penjualan' ? 'Nama produk / jasa' : jenis === 'modal' ? 'Nama (opsional)' : 'Nama pengeluaran'}>
          <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} placeholder={jenis === 'penjualan' ? 'mis. Kopi susu' : jenis === 'pengeluaran' ? 'mis. Beli plastik' : ''} />
        </Field>

        {jenis === 'penjualan' ? (
          <>
            <div className="grid2" style={{ marginBottom: 0 }}>
              <Field label="Jumlah produk">
                <input className="input" type="number" inputMode="decimal" min="0" step="any" value={jmlProduk} onChange={(e) => setJmlProduk(e.target.value)} />
              </Field>
              <Field label="Harga jual / produk (Rp)">
                <input className="input" type="number" inputMode="numeric" min="0" step="1" value={hargaJual} onChange={(e) => setHargaJual(e.target.value)} placeholder="0" />
              </Field>
            </div>
            <Field label="HPP / produk (Rp)">
              <input className="input" type="number" inputMode="numeric" min="0" step="1" value={hpp} onChange={(e) => setHpp(e.target.value)} placeholder="0" />
            </Field>
            <div className="preview">
              <div><span>Total penjualan</span><b>{rupiah(totalJual)}</b></div>
              <div><span>Total HPP</span><b>{rupiah(totalHpp)}</b></div>
              <div><span>Keuntungan kotor</span><b className={totalJual - totalHpp < 0 ? 'minus' : 'plus'}>{rupiah(totalJual - totalHpp)}</b></div>
            </div>
          </>
        ) : (
          <Field label="Nominal (Rp)">
            <input className="input" type="number" inputMode="numeric" min="1" step="1" value={jumlah} onChange={(e) => setJumlah(e.target.value)} placeholder="0" />
          </Field>
        )}

        {jenis !== 'modal' && (
          <Field label="Kategori">
            <select value={kategori} onChange={(e) => setKategori(e.target.value)}>
              {daftarKategori.map((k) => <option key={k}>{k}</option>)}
            </select>
          </Field>
        )}

        <Field label="Tanggal">
          <input className="input" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label="Keterangan (opsional)">
          <input className="input" value={ket} onChange={(e) => setKet(e.target.value)} />
        </Field>

        <div className="btn-row">
          <button type="button" className="btn light" onClick={onTutup}>Batal</button>
          <button type="submit" className="btn">{jenis === 'penjualan' ? 'Simpan Penjualan' : 'Simpan'}</button>
        </div>
      </form>
    </Modal>
  )
}