import { useMemo, useState, type FormEvent } from 'react'
import { Chips, Field, InputNominal, Modal } from '../components/ui'
import { KATEGORI_KELUAR, KATEGORI_MASUK, LABEL_SALDO } from '../constants'
import { namaSering, type SaranNama } from '../logic'
import type { JenisSaldo, JenisTransaksi, PindahSaldo, SumberSaldo, TransaksiBiasa } from '../types'
import { rupiah, todayStr } from '../utils'

const JENIS_OPSI = [['pemasukan', 'Pemasukan'], ['pengeluaran', 'Pengeluaran']] as const

/* ---------- Form transaksi (tambah / ubah) ---------- */
export function FormTransaksi({ awal, jenisAwal, sumber, riwayat, onSimpan, onTutup }: {
  awal?: TransaksiBiasa
  jenisAwal: JenisTransaksi
  sumber: SumberSaldo[]
  riwayat: TransaksiBiasa[]
  onSimpan: (t: Omit<TransaksiBiasa, 'id'>) => void
  onTutup: () => void
}) {
  const [jenis, setJenis] = useState<JenisTransaksi>(awal?.jenis ?? jenisAwal)
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [jumlah, setJumlah] = useState(awal ? String(awal.jumlah) : '')
  const [kategori, setKategori] = useState(awal?.kategori ?? '')
  const [sumberId, setSumberId] = useState(awal?.sumberSaldo ?? sumber[0]?.id ?? '')
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? todayStr())
  const [ket, setKet] = useState(awal?.keterangan ?? '')
  const [err, setErr] = useState('')

  const daftar = jenis === 'pemasukan' ? KATEGORI_MASUK : KATEGORI_KELUAR
  const kategoriAktif = daftar.includes(kategori) ? kategori : daftar[0]

  // Nama yang sering dipakai (sesuai jenis), disaring mengikuti teks yang sedang diketik
  const saran = useMemo(() => namaSering(riwayat, jenis), [riwayat, jenis])
  const q = nama.trim().toLowerCase()
  const tampil = saran.filter((x) => {
    const n = x.nama.toLowerCase()
    return !q || (n.includes(q) && n !== q)
  }).slice(0, 8)

  const pilihSaran = (x: SaranNama) => {
    setNama(x.nama)
    setKategori(x.kategori)
    if (sumber.some((s) => s.id === x.sumberSaldo)) setSumberId(x.sumberSaldo)
  }

  const simpan = (e: FormEvent) => {
    e.preventDefault()
    const n = Math.round(Number(jumlah))
    if (!nama.trim()) return setErr('Nama transaksi wajib diisi.')
    if (!jumlah.trim() || !Number.isFinite(n) || n <= 0) return setErr('Nominal harus berupa angka lebih dari 0.')
    if (!sumberId) return setErr('Pilih sumber saldo. Tambahkan dulu di halaman Saldo jika belum ada.')
    if (!tanggal) return setErr('Tanggal wajib diisi.')
    onSimpan({ nama: nama.trim(), jenis, jumlah: n, kategori: kategoriAktif, sumberSaldo: sumberId, tanggal, keterangan: ket.trim() })
  }

  return (
    <Modal judul={awal ? 'Ubah Transaksi' : 'Tambah Transaksi'} onTutup={onTutup}>
      <form onSubmit={simpan} noValidate>
        {err && <p className="error">{err}</p>}
        <Chips opsi={JENIS_OPSI} nilai={jenis} onChange={setJenis} />
        <Field label="Nama transaksi">
          <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="mis. Makan siang" />
        </Field>
        {tampil.length > 0 && (
          <div className="saran">
            <small>Sering dipakai — ketuk untuk memilih</small>
            <div className="chips">
              {tampil.map((x) => (
                <button key={x.nama} type="button" className="chip" onClick={() => pilihSaran(x)}>{x.nama}</button>
              ))}
            </div>
          </div>
        )}
        <InputNominal label="Nominal (Rp)" value={jumlah} onChange={setJumlah} />
        <Field label="Kategori">
          <select value={kategoriAktif} onChange={(e) => setKategori(e.target.value)}>
            {daftar.map((k) => <option key={k}>{k}</option>)}
          </select>
        </Field>
        <Field label="Sumber saldo">
          <select value={sumberId} onChange={(e) => setSumberId(e.target.value)}>
            {sumber.map((s) => <option key={s.id} value={s.id}>{s.nama} ({LABEL_SALDO[s.jenis]})</option>)}
          </select>
        </Field>
        <Field label="Tanggal">
          <input className="input" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label="Keterangan (opsional)">
          <input className="input" value={ket} onChange={(e) => setKet(e.target.value)} />
        </Field>
        <div className="btn-row">
          <button type="button" className="btn light" onClick={onTutup}>Batal</button>
          <button type="submit" className="btn">Simpan</button>
        </div>
      </form>
    </Modal>
  )
}

/* ---------- Form pindah saldo ---------- */
export function FormPindah({ sumber, saldo, onSimpan, onTutup }: {
  sumber: SumberSaldo[]
  saldo: Record<string, number>
  onSimpan: (p: Omit<PindahSaldo, 'id'>) => void
  onTutup: () => void
}) {
  const [dari, setDari] = useState(sumber[0]?.id ?? '')
  const [ke, setKe] = useState(sumber[1]?.id ?? '')
  const [jumlah, setJumlah] = useState('')
  const [tanggal, setTanggal] = useState(todayStr())
  const [ket, setKet] = useState('')
  const [err, setErr] = useState('')

  const simpan = (e: FormEvent) => {
    e.preventDefault()
    const n = Math.round(Number(jumlah))
    const asal = sumber.find((s) => s.id === dari)
    if (!dari || !ke) return setErr('Pilih sumber asal dan tujuan.')
    if (dari === ke) return setErr('Sumber asal dan tujuan tidak boleh sama.')
    if (!jumlah.trim() || !Number.isFinite(n) || n <= 0) return setErr('Nominal harus berupa angka lebih dari 0.')
    if (n > (saldo[dari] ?? 0)) return setErr(`Saldo ${asal?.nama} tidak cukup (tersedia ${rupiah(saldo[dari] ?? 0)}).`)
    if (!tanggal) return setErr('Tanggal wajib diisi.')
    onSimpan({ dari, ke, jumlah: n, tanggal, keterangan: ket.trim() })
  }

  return (
    <Modal judul="Pindah Saldo" onTutup={onTutup}>
      <form onSubmit={simpan} noValidate>
        {err && <p className="error">{err}</p>}
        <Field label="Dari">
          <select value={dari} onChange={(e) => setDari(e.target.value)}>
            {sumber.map((s) => <option key={s.id} value={s.id}>{s.nama} — {rupiah(saldo[s.id] ?? 0)}</option>)}
          </select>
        </Field>
        <Field label="Ke">
          <select value={ke} onChange={(e) => setKe(e.target.value)}>
            {sumber.map((s) => <option key={s.id} value={s.id}>{s.nama} — {rupiah(saldo[s.id] ?? 0)}</option>)}
          </select>
        </Field>
        <InputNominal label="Nominal (Rp)" value={jumlah} onChange={setJumlah} />
        <Field label="Tanggal">
          <input className="input" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label="Keterangan (opsional)">
          <input className="input" value={ket} onChange={(e) => setKet(e.target.value)} />
        </Field>
        <div className="btn-row">
          <button type="button" className="btn light" onClick={onTutup}>Batal</button>
          <button type="submit" className="btn">Pindahkan</button>
        </div>
      </form>
    </Modal>
  )
}

/* ---------- Form sumber saldo (tambah / ubah) ---------- */
export function FormSumber({ awal, onSimpan, onTutup }: {
  awal?: SumberSaldo
  onSimpan: (s: Omit<SumberSaldo, 'id'>) => void
  onTutup: () => void
}) {
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [jenis, setJenis] = useState<JenisSaldo>(awal?.jenis ?? 'e-wallet')
  const [saldoAwal, setSaldoAwal] = useState(awal ? String(awal.saldoAwal) : '')
  const [ket, setKet] = useState(awal?.keterangan ?? '')
  const [err, setErr] = useState('')

  const simpan = (e: FormEvent) => {
    e.preventDefault()
    const n = Math.round(Number(saldoAwal || 0))
    if (!nama.trim()) return setErr('Nama sumber saldo wajib diisi.')
    if (!Number.isFinite(n) || n < 0) return setErr('Saldo awal tidak boleh negatif.')
    onSimpan({ nama: nama.trim(), jenis, saldoAwal: n, keterangan: ket.trim() })
  }

  return (
    <Modal judul={awal ? 'Ubah Sumber Saldo' : 'Tambah Sumber Saldo'} onTutup={onTutup}>
      <form onSubmit={simpan} noValidate>
        {err && <p className="error">{err}</p>}
        <Field label="Nama">
          <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="mis. DANA, Bank BCA" />
        </Field>
        <Field label="Jenis">
          <select value={jenis} onChange={(e) => setJenis(e.target.value as JenisSaldo)}>
            {(Object.keys(LABEL_SALDO) as JenisSaldo[]).map((j) => <option key={j} value={j}>{LABEL_SALDO[j]}</option>)}
          </select>
        </Field>
        <InputNominal label="Saldo awal (Rp)" value={saldoAwal} onChange={setSaldoAwal} />
        <Field label="Keterangan (opsional)">
          <input className="input" value={ket} onChange={(e) => setKet(e.target.value)} />
        </Field>
        <div className="btn-row">
          <button type="button" className="btn light" onClick={onTutup}>Batal</button>
          <button type="submit" className="btn">Simpan</button>
        </div>
      </form>
    </Modal>
  )
}