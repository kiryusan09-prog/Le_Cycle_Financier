import { useMemo, useState } from 'react'
import { BarChart, Chips, Kosong, Stat } from '../components/ui'
import { KEY_BIASA, LABEL_SALDO } from '../constants'
import { grafikBiasa, hitungSaldo, perKategori, ringkasBiasa, totalSaldo } from '../logic'
import { useLocalStorage } from '../storage'
import type { DataBiasa, JenisSaldo, JenisTransaksi, PindahSaldo, SumberSaldo, TransaksiBiasa } from '../types'
import {
  dalamRentang, formatTanggal, hariDalam, hariTerakhir, newId, PERIODE_OPSI, rentangPeriode, rupiah, sum, urutTanggal,
  type Periode,
} from '../utils'
import { FormPindah, FormSumber, FormTransaksi } from './FormBiasa'

const DATA_AWAL: DataBiasa = {
  namaPengguna: 'Nama Saya',
  sumber: [
    { id: 'wallet-cash', nama: 'Dompet', jenis: 'cash', saldoAwal: 0, keterangan: '' },
    { id: 'wallet-ewallet', nama: 'E-Wallet', jenis: 'e-wallet', saldoAwal: 0, keterangan: '' },
    { id: 'wallet-rekening', nama: 'Rekening Bank', jenis: 'rekening', saldoAwal: 0, keterangan: '' },
    { id: 'wallet-tabungan', nama: 'Tabungan', jenis: 'tabungan', saldoAwal: 0, keterangan: '' },
  ],
  transaksi: [],
  pindah: [],
}

const SERI = [{ nama: 'Pemasukan', warna: '#16a34a' }, { nama: 'Pengeluaran', warna: '#dc2626' }]
const JENIS_FILTER = [['semua', 'Semua'], ['pemasukan', 'Pemasukan'], ['pengeluaran', 'Pengeluaran']] as const

type Tab = 'beranda' | 'transaksi' | 'saldo' | 'statistik'
type FormState =
  | { tipe: 'transaksi'; jenis: JenisTransaksi; edit?: TransaksiBiasa }
  | { tipe: 'pindah' }
  | { tipe: 'sumber'; edit?: SumberSaldo }
  | null

interface Aksi {
  ubah: (t: TransaksiBiasa) => void
  hapus: (id: string) => void
}

/* ---------- Satu baris transaksi ---------- */
function Baris({ t, namaSumber, aksi }: { t: TransaksiBiasa; namaSumber: string; aksi?: Aksi }) {
  const masuk = t.jenis === 'pemasukan'
  return (
    <li className="row">
      <div className="row-main">
        <strong>{t.nama}</strong>
        <small>{t.kategori} • {namaSumber} • {formatTanggal(t.tanggal)}</small>
        {t.keterangan && <small>{t.keterangan}</small>}
      </div>
      <div className="row-side">
        <b className={masuk ? 'plus' : 'minus'}>{masuk ? '+' : '−'}{rupiah(t.jumlah)}</b>
        {aksi && (
          <span className="aksi">
            <button onClick={() => aksi.ubah(t)}>Ubah</button>
            <button className="danger" onClick={() => aksi.hapus(t.id)}>Hapus</button>
          </span>
        )}
      </div>
    </li>
  )
}

/* ---------- MB-01: Dashboard pribadi ---------- */
function Beranda({ data, saldo, namaSumber, setNama, tambah, lihatSemua, hapusSemua }: {
  data: DataBiasa
  saldo: Record<string, number>
  namaSumber: (id: string) => string
  setNama: (n: string) => void
  tambah: (j: JenisTransaksi) => void
  lihatSemua: () => void
  hapusSemua: () => void
}) {
  const perJenis = (j: JenisSaldo) => sum(data.sumber.filter((s) => s.jenis === j).map((s) => saldo[s.id] ?? 0))
  const bulanIni = ringkasBiasa(data.transaksi.filter((t) => dalamRentang(t.tanggal, rentangPeriode('bulan'))))
  const terbaru = urutTanggal(data.transaksi).slice(0, 5)

  return (
    <>
      <input className="nama-bisnis" value={data.namaPengguna} onChange={(e) => setNama(e.target.value)} aria-label="Nama pengguna" placeholder="Nama pengguna" />
      <section className="card hero">
        <small>Total Saldo</small>
        <h2>{rupiah(totalSaldo(data, saldo))}</h2>
      </section>

      <div className="grid2">
        {(Object.keys(LABEL_SALDO) as JenisSaldo[]).map((j) => (
          <Stat key={j} label={`Saldo ${LABEL_SALDO[j]}`} nilai={rupiah(perJenis(j))} tone={perJenis(j) < 0 ? 'minus' : undefined} />
        ))}
      </div>

      <div className="grid2">
        <button className="btn in" onClick={() => tambah('pemasukan')}>+ Pemasukan</button>
        <button className="btn out" onClick={() => tambah('pengeluaran')}>− Pengeluaran</button>
      </div>

      <div className="grid2">
        <Stat label="Pemasukan bulan ini" nilai={rupiah(bulanIni.masuk)} tone="plus" />
        <Stat label="Pengeluaran bulan ini" nilai={rupiah(bulanIni.keluar)} tone="minus" />
      </div>

      <section className="card">
        <h3>Pemasukan & Pengeluaran (7 hari)</h3>
        <BarChart data={grafikBiasa(data.transaksi, hariTerakhir(7))} seri={SERI} />
      </section>

      <section className="card">
        <h3>Transaksi Terbaru</h3>
        {terbaru.length === 0 ? (
          <Kosong teks="Belum ada transaksi. Tekan tombol di atas untuk mencatat." />
        ) : (
          <>
            <ul className="list">{terbaru.map((t) => <Baris key={t.id} t={t} namaSumber={namaSumber(t.sumberSaldo)} />)}</ul>
            <button className="btn light" onClick={lihatSemua}>Lihat semua transaksi</button>
          </>
        )}
      </section>

      <button className="btn danger-outline" onClick={hapusSemua}>Hapus semua data Mode Biasa</button>
    </>
  )
}

/* ---------- MB-08, 12, 13, 14: Daftar transaksi + cari/filter ---------- */
function Transaksi({ data, namaSumber, aksi, tambah }: {
  data: DataBiasa
  namaSumber: (id: string) => string
  aksi: Aksi
  tambah: () => void
}) {
  const [cari, setCari] = useState('')
  const [fJenis, setFJenis] = useState<'semua' | JenisTransaksi>('semua')
  const [fSumber, setFSumber] = useState('')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')

  const q = cari.trim().toLowerCase()
  const hasil = urutTanggal(
    data.transaksi.filter(
      (t) =>
        (!q || [t.nama, t.kategori, t.keterangan].some((s) => s.toLowerCase().includes(q))) &&
        (fJenis === 'semua' || t.jenis === fJenis) &&
        (!fSumber || t.sumberSaldo === fSumber) &&
        (!dari || t.tanggal >= dari) &&
        (!sampai || t.tanggal <= sampai),
    ),
  )
  const r = ringkasBiasa(hasil)

  return (
    <>
      <h2 className="page-title">Transaksi</h2>
      <input className="input" style={{ marginBottom: 10 }} placeholder="Cari nama, kategori, keterangan…" value={cari} onChange={(e) => setCari(e.target.value)} />
      <Chips opsi={JENIS_FILTER} nilai={fJenis} onChange={setFJenis} />
      <div className="grid2">
        <select value={fSumber} onChange={(e) => setFSumber(e.target.value)}>
          <option value="">Semua sumber</option>
          {data.sumber.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
        </select>
        <div />
        <input className="input" type="date" aria-label="Dari tanggal" value={dari} onChange={(e) => setDari(e.target.value)} />
        <input className="input" type="date" aria-label="Sampai tanggal" value={sampai} onChange={(e) => setSampai(e.target.value)} />
      </div>

      <div className="card">
        <div className="summary"><span>Pemasukan</span><b className="plus">{rupiah(r.masuk)}</b></div>
        <div className="summary"><span>Pengeluaran</span><b className="minus">{rupiah(r.keluar)}</b></div>
        {hasil.length === 0 ? (
          <Kosong teks={data.transaksi.length === 0 ? 'Belum ada transaksi. Tekan tombol + untuk menambah.' : 'Tidak ada transaksi yang cocok dengan filter.'} />
        ) : (
          <ul className="list">{hasil.map((t) => <Baris key={t.id} t={t} namaSumber={namaSumber(t.sumberSaldo)} aksi={aksi} />)}</ul>
        )}
      </div>
      <button className="fab" onClick={tambah} aria-label="Tambah transaksi">+</button>
    </>
  )
}

/* ---------- MB-04..07, 10: Saldo & pindah saldo ---------- */
function Saldo({ data, saldo, namaSumber, tambahSumber, ubahSumber, hapusSumber, pindah, hapusPindah }: {
  data: DataBiasa
  saldo: Record<string, number>
  namaSumber: (id: string) => string
  tambahSumber: () => void
  ubahSumber: (s: SumberSaldo) => void
  hapusSumber: (id: string) => void
  pindah: () => void
  hapusPindah: (id: string) => void
}) {
  return (
    <>
      <h2 className="page-title">Saldo</h2>
      <section className="card hero">
        <small>Total Saldo</small>
        <h2>{rupiah(totalSaldo(data, saldo))}</h2>
      </section>
      <div className="grid2">
        <button className="btn light" onClick={tambahSumber}>+ Sumber Saldo</button>
        <button className="btn" onClick={pindah} disabled={data.sumber.length < 2}>⇄ Pindah Saldo</button>
      </div>

      <section className="card">
        {data.sumber.length === 0 ? (
          <Kosong teks="Belum ada sumber saldo. Tambahkan sumber saldo terlebih dulu." />
        ) : (
          <ul className="list">
            {data.sumber.map((s) => (
              <li key={s.id} className="row">
                <div className="row-main">
                  <strong>{s.nama}</strong>
                  <small>{LABEL_SALDO[s.jenis]} • saldo awal {rupiah(s.saldoAwal)}</small>
                </div>
                <div className="row-side">
                  <b className={(saldo[s.id] ?? 0) < 0 ? 'minus' : undefined}>{rupiah(saldo[s.id] ?? 0)}</b>
                  <span className="aksi">
                    <button onClick={() => ubahSumber(s)}>Ubah</button>
                    <button className="danger" onClick={() => hapusSumber(s.id)}>Hapus</button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h3>Riwayat Perpindahan Saldo</h3>
        {data.pindah.length === 0 ? (
          <Kosong teks="Belum ada perpindahan saldo." />
        ) : (
          <ul className="list">
            {urutTanggal(data.pindah).map((p) => (
              <li key={p.id} className="row">
                <div className="row-main">
                  <strong>{namaSumber(p.dari)} → {namaSumber(p.ke)}</strong>
                  <small>{formatTanggal(p.tanggal)}{p.keterangan ? ` • ${p.keterangan}` : ''}</small>
                </div>
                <div className="row-side">
                  <b>{rupiah(p.jumlah)}</b>
                  <span className="aksi"><button className="danger" onClick={() => hapusPindah(p.id)}>Hapus</button></span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

/* ---------- MB-11: Statistik keuangan ---------- */
function Rincian({ judul, item, warna }: { judul: string; item: { nama: string; jumlah: number }[]; warna?: string }) {
  const total = sum(item.map((i) => i.jumlah))
  return (
    <section className="card">
      <h3>{judul}</h3>
      {item.length === 0 ? (
        <Kosong teks="Belum ada data." />
      ) : (
        item.map((i) => (
          <div key={i.nama} className="bar-row">
            <div><span>{i.nama}</span><b>{rupiah(i.jumlah)} ({Math.round((i.jumlah / total) * 100)}%)</b></div>
            <div className="track"><i style={{ width: `${(i.jumlah / total) * 100}%`, background: warna }} /></div>
          </div>
        ))
      )}
    </section>
  )
}

function Statistik({ data }: { data: DataBiasa }) {
  const [p, setP] = useState<Periode>('bulan')
  const r = rentangPeriode(p)
  const t = data.transaksi.filter((x) => dalamRentang(x.tanggal, r))
  const rs = ringkasBiasa(t)
  const hari = r ? hariDalam(r) : hariTerakhir(30)

  return (
    <>
      <h2 className="page-title">Statistik Keuangan</h2>
      <Chips opsi={PERIODE_OPSI} nilai={p} onChange={setP} />
      <div className="grid2">
        <Stat label="Total pemasukan" nilai={rupiah(rs.masuk)} tone="plus" />
        <Stat label="Total pengeluaran" nilai={rupiah(rs.keluar)} tone="minus" />
      </div>
      <div className="grid2">
        <Stat label="Selisih" nilai={rupiah(rs.selisih)} tone={rs.selisih < 0 ? 'minus' : 'plus'} />
        <Stat label="Jumlah transaksi" nilai={String(t.length)} />
      </div>
      <section className="card">
        <h3>Grafik {r ? '' : '(30 hari terakhir)'}</h3>
        <BarChart data={grafikBiasa(t, hari)} seri={SERI} />
      </section>
      <Rincian judul="Pengeluaran per Kategori" item={perKategori(t, 'pengeluaran')} warna="#dc2626" />
      <Rincian judul="Pemasukan per Kategori" item={perKategori(t, 'pemasukan')} warna="#16a34a" />
    </>
  )
}

/* ---------- Komponen utama Mode Biasa ---------- */
export default function ModeBiasa() {
  const [data, setData] = useLocalStorage<DataBiasa>(KEY_BIASA, DATA_AWAL)
  const [tab, setTab] = useState<Tab>('beranda')
  const [form, setForm] = useState<FormState>(null)

  const saldo = useMemo(() => hitungSaldo(data), [data])
  const namaSumber = (id: string) => data.sumber.find((s) => s.id === id)?.nama ?? '(dihapus)'

  const simpanTransaksi = (t: Omit<TransaksiBiasa, 'id'>, id?: string) => {
    setData((d) => ({
      ...d,
      transaksi: id
        ? d.transaksi.map((x) => (x.id === id ? { ...t, id } : x))
        : [{ ...t, id: newId('personal') }, ...d.transaksi],
    }))
    setForm(null)
  }
  const hapusTransaksi = (id: string) => {
    if (confirm('Hapus transaksi ini?')) setData((d) => ({ ...d, transaksi: d.transaksi.filter((x) => x.id !== id) }))
  }

  const simpanPindah = (p: Omit<PindahSaldo, 'id'>) => {
    setData((d) => ({ ...d, pindah: [{ ...p, id: newId('transfer') }, ...d.pindah] }))
    setForm(null)
  }
  const hapusPindah = (id: string) => {
    if (confirm('Hapus catatan perpindahan saldo ini? Saldo akan dihitung ulang.')) {
      setData((d) => ({ ...d, pindah: d.pindah.filter((x) => x.id !== id) }))
    }
  }

  const simpanSumber = (s: Omit<SumberSaldo, 'id'>, id?: string) => {
    setData((d) => ({
      ...d,
      sumber: id ? d.sumber.map((x) => (x.id === id ? { ...s, id } : x)) : [...d.sumber, { ...s, id: newId('wallet') }],
    }))
    setForm(null)
  }
  const hapusSumber = (id: string) => {
    const dipakai = data.transaksi.some((t) => t.sumberSaldo === id) || data.pindah.some((p) => p.dari === id || p.ke === id)
    if (dipakai) return alert('Sumber saldo ini sudah dipakai oleh transaksi, jadi tidak bisa dihapus.')
    if (confirm('Hapus sumber saldo ini?')) setData((d) => ({ ...d, sumber: d.sumber.filter((x) => x.id !== id) }))
  }

  const hapusSemua = () => {
    if (confirm('Hapus SEMUA data Mode Biasa? Tindakan ini tidak dapat dibatalkan.')) {
      setData(DATA_AWAL)
      setTab('beranda')
    }
  }

  const aksi: Aksi = { ubah: (t) => setForm({ tipe: 'transaksi', jenis: t.jenis, edit: t }), hapus: hapusTransaksi }
  const tambah = (jenis: JenisTransaksi) => setForm({ tipe: 'transaksi', jenis })

  const TABS: [Tab, string, string][] = [
    ['beranda', '🏠', 'Beranda'],
    ['transaksi', '🧾', 'Transaksi'],
    ['saldo', '👛', 'Saldo'],
    ['statistik', '📊', 'Statistik'],
  ]

  return (
    <>
      <main className="page">
        {tab === 'beranda' && (
                    <Beranda data={data} saldo={saldo} namaSumber={namaSumber} setNama={(n) => setData((d) => ({ ...d, namaPengguna: n }))} tambah={tambah} lihatSemua={() => setTab('transaksi')} hapusSemua={hapusSemua} />
        )}
        {tab === 'transaksi' && <Transaksi data={data} namaSumber={namaSumber} aksi={aksi} tambah={() => tambah('pengeluaran')} />}
        {tab === 'saldo' && (
          <Saldo
            data={data} saldo={saldo} namaSumber={namaSumber}
            tambahSumber={() => setForm({ tipe: 'sumber' })}
            ubahSumber={(s) => setForm({ tipe: 'sumber', edit: s })}
            hapusSumber={hapusSumber}
            pindah={() => setForm({ tipe: 'pindah' })}
            hapusPindah={hapusPindah}
          />
        )}
        {tab === 'statistik' && <Statistik data={data} />}
      </main>

      <nav className="tabbar">
        {TABS.map(([id, ikon, label]) => (
          <button key={id} className={tab === id ? 'on' : undefined} onClick={() => setTab(id)}>
            <span>{ikon}</span>{label}
          </button>
        ))}
      </nav>

      {form?.tipe === 'transaksi' && (
        <FormTransaksi
          awal={form.edit} jenisAwal={form.jenis} sumber={data.sumber} riwayat={data.transaksi}
          onSimpan={(t) => simpanTransaksi(t, form.edit?.id)} onTutup={() => setForm(null)}
        />
      )}
      {form?.tipe === 'pindah' && (
        <FormPindah sumber={data.sumber} saldo={saldo} onSimpan={simpanPindah} onTutup={() => setForm(null)} />
      )}
      {form?.tipe === 'sumber' && (
        <FormSumber awal={form.edit} onSimpan={(s) => simpanSumber(s, form.edit?.id)} onTutup={() => setForm(null)} />
      )}
    </>
  )
}
