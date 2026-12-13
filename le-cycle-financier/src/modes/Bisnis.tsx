import { useState } from 'react'
import { BarChart, Chips, Kosong, Stat } from '../components/ui'
import { KEY_BISNIS, LABEL_BISNIS, ikonKategori } from '../constants'
import { itemArusKas, labaKotor, ringkasBisnis, totalHpp } from '../logic'
import { useLocalStorage } from '../storage'
import type { ArusItem, DataBisnis, JenisBisnis, Kelompok, TransaksiBisnis } from '../types'
import {
  dalamRentang, formatTanggal, hariDalam, hariTerakhir, labelHari, LAPORAN_OPSI, newId, PERIODE_OPSI, rentangLaporan,
  rentangPeriode, rupiah, sum, todayStr, urutTanggal, type JenisLaporan, type Periode,
} from '../utils'
import { susunLaporan } from '../laporan/data'
import { simpanFile } from '../laporan/simpan'
import { FormBisnis } from './FormBisnis'

const DATA_AWAL: DataBisnis = { namaBisnis: 'Bisnis Saya', transaksi: [] }

type Tab = 'beranda' | 'penjualan' | 'modal' | 'arus' | 'laporan' | 'semua'
interface Aksi {
  ubah: (t: TransaksiBisnis) => void
  hapus: (id: string) => void
}

const SERI_JUAL = [{ nama: 'Penjualan', warna: '#8aa7ff' }]
const SERI_ARUS = [{ nama: 'Uang masuk', warna: '#7ee2a8' }, { nama: 'Uang keluar', warna: '#ff8fa3' }]
const SERI_LABA = [{ nama: 'Keuntungan', warna: '#7ee2a8' }, { nama: 'Pengeluaran', warna: '#ff8fa3' }]

/* ---------- Satu baris transaksi bisnis ---------- */
function Baris({ t, aksi }: { t: TransaksiBisnis; aksi?: Aksi }) {
  const masuk = t.jenis !== 'pengeluaran'
  const detail =
    t.jenis === 'penjualan'
      ? `${t.jumlahProduk} × ${rupiah(t.hargaJual ?? 0)} • HPP ${rupiah(totalHpp(t))} • Untung ${rupiah(labaKotor(t))}`
      : t.jenis === 'modal'
        ? t.tipeModal === 'tambahan' ? 'Tambahan modal' : 'Modal awal'
        : t.kategori
    return (
    <li className="row">
      <span className="avatar">{ikonKategori(t.kategori)}</span>
      <div className="row-main">
        <strong>{t.nama}</strong>
        <small><span className="tag">{LABEL_BISNIS[t.jenis]}</span>{formatTanggal(t.tanggal)}</small>
        <small>{detail}</small>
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

/* ---------- BIS-10, 13, 14, 15: daftar transaksi + cari/filter ---------- */
function Daftar({ transaksi, jenisOpsi, aksi }: { transaksi: TransaksiBisnis[]; jenisOpsi: JenisBisnis[]; aksi: Aksi }) {
  const [cari, setCari] = useState('')
  const [fJenis, setFJenis] = useState<'semua' | JenisBisnis>('semua')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')

  const q = cari.trim().toLowerCase()
  const dasar = transaksi.filter((t) => jenisOpsi.includes(t.jenis))
  const hasil = urutTanggal(
    dasar.filter(
      (t) =>
        (fJenis === 'semua' || t.jenis === fJenis) &&
        (!q || [t.nama, t.kategori, t.keterangan].some((s) => s.toLowerCase().includes(q))) &&
        (!dari || t.tanggal >= dari) &&
        (!sampai || t.tanggal <= sampai),
    ),
  )
  const opsiJenis: ['semua' | JenisBisnis, string][] = [
    ['semua', 'Semua'],
    ...jenisOpsi.map((j): ['semua' | JenisBisnis, string] => [j, LABEL_BISNIS[j]]),
  ]
  const tunggal = jenisOpsi.length === 1 ? jenisOpsi[0] : fJenis !== 'semua' ? fJenis : null

  return (
    <>
      <input className="input" style={{ marginBottom: 10 }} placeholder="Cari nama, kategori, keterangan…" value={cari} onChange={(e) => setCari(e.target.value)} />
      {jenisOpsi.length > 1 && <Chips opsi={opsiJenis} nilai={fJenis} onChange={setFJenis} />}
      <div className="grid2">
        <input className="input" type="date" aria-label="Dari tanggal" value={dari} onChange={(e) => setDari(e.target.value)} />
        <input className="input" type="date" aria-label="Sampai tanggal" value={sampai} onChange={(e) => setSampai(e.target.value)} />
      </div>
      <section className="card">
        <div className="summary">
          <span>{hasil.length} transaksi</span>
          {tunggal && <b>Total {LABEL_BISNIS[tunggal]}: {rupiah(sum(hasil.map((t) => t.jumlah)))}</b>}
        </div>
        {hasil.length === 0 ? (
          <Kosong teks={dasar.length === 0 ? 'Belum ada transaksi.' : 'Tidak ada transaksi yang cocok dengan filter.'} />
        ) : (
          <ul className="list">{hasil.map((t) => <Baris key={t.id} t={t} aksi={aksi} />)}</ul>
        )}
      </section>
    </>
  )
}

/* ---------- BIS-01: Dashboard bisnis ---------- */
function Beranda({ data, setNama, tambah, lihatSemua, hapusSemua }: {
  data: DataBisnis
  setNama: (n: string) => void
  tambah: (j: JenisBisnis) => void
  lihatSemua: () => void
  hapusSemua: () => void
}) {
  const r = ringkasBisnis(data.transaksi)
  const hariIni = data.transaksi.filter((t) => t.jenis === 'penjualan' && t.tanggal === todayStr()).length
  const grafik: Kelompok[] = hariTerakhir(7).map((h) => ({
    label: labelHari(h),
    nilai: [ringkasBisnis(data.transaksi.filter((t) => t.tanggal === h)).penjualan],
  }))
  const terbaru = urutTanggal(data.transaksi).slice(0, 5)

  return (
    <>
      <input className="nama-bisnis" value={data.namaBisnis} onChange={(e) => setNama(e.target.value)} aria-label="Nama bisnis" placeholder="Nama bisnis" />
      <div className="grid2">
        <Stat label="Total modal" nilai={rupiah(r.modal)} />
        <Stat label="Total penjualan" nilai={rupiah(r.penjualan)} />
        <Stat label="Total keuntungan" nilai={rupiah(r.keuntungan)} tone="plus" />
        <Stat label="Total kerugian" nilai={rupiah(r.kerugian)} tone={r.kerugian > 0 ? 'minus' : undefined} />
        <Stat label="Saldo kas bisnis" nilai={rupiah(r.arusBersih)} tone={r.arusBersih < 0 ? 'minus' : undefined} />
        <Stat label="Transaksi hari ini" nilai={String(hariIni)} />
      </div>

      <div className="grid2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        <button className="btn in" onClick={() => tambah('penjualan')}>+ Jual</button>
        <button className="btn" onClick={() => tambah('modal')}>+ Modal</button>
        <button className="btn out" onClick={() => tambah('pengeluaran')}>+ Biaya</button>
      </div>

      <section className="card">
        <h3>Penjualan 7 Hari Terakhir</h3>
        <BarChart data={grafik} seri={SERI_JUAL} />
      </section>

      <section className="card">
        <h3>Ringkasan Arus Kas</h3>
        <div className="summary"><span>Uang masuk</span><b className="plus">{rupiah(r.masuk)}</b></div>
        <div className="summary"><span>Uang keluar</span><b className="minus">{rupiah(r.keluar)}</b></div>
        <div className="summary"><span>Arus kas bersih</span><b>{rupiah(r.arusBersih)}</b></div>
      </section>

      <section className="card">
        <h3>Transaksi Terbaru</h3>
        {terbaru.length === 0 ? (
          <Kosong teks="Belum ada transaksi. Mulai dengan mencatat modal atau penjualan." />
        ) : (
          <>
            <ul className="list">{terbaru.map((t) => <Baris key={t.id} t={t} />)}</ul>
            <button className="btn light" onClick={lihatSemua}>Lihat semua transaksi</button>
          </>
        )}
      </section>

      <button className="btn danger-outline" onClick={hapusSemua}>Hapus semua data Mode Bisnis</button>
    </>
  )
}

/* ---------- BIS-02, 08: Modal & pengeluaran ---------- */
function ModalBiaya({ transaksi, aksi, tambah }: { transaksi: TransaksiBisnis[]; aksi: Aksi; tambah: (j: JenisBisnis) => void }) {
  const modal = transaksi.filter((t) => t.jenis === 'modal')
  const awal = sum(modal.filter((t) => (t.tipeModal ?? 'awal') === 'awal').map((t) => t.jumlah))
  const tambahan = sum(modal.filter((t) => t.tipeModal === 'tambahan').map((t) => t.jumlah))
  const biaya = sum(transaksi.filter((t) => t.jenis === 'pengeluaran').map((t) => t.jumlah))

  return (
    <>
      <h2 className="page-title">Modal & Pengeluaran</h2>
      <div className="grid2">
        <Stat label="Total modal awal" nilai={rupiah(awal)} />
        <Stat label="Total tambahan modal" nilai={rupiah(tambahan)} />
      </div>
      <div style={{ marginBottom: 12 }}><Stat label="Total biaya operasional" nilai={rupiah(biaya)} tone="minus" /></div>
      <div className="grid2">
        <button className="btn" onClick={() => tambah('modal')}>+ Tambah Modal</button>
        <button className="btn out" onClick={() => tambah('pengeluaran')}>+ Pengeluaran</button>
      </div>
      <Daftar transaksi={transaksi} jenisOpsi={['modal', 'pengeluaran']} aksi={aksi} />
    </>
  )
}

/* Daftar riwayat uang masuk / keluar (dipakai halaman Arus Kas) */
function RiwayatArus({ judul, arah, item }: { judul: string; arah: 'masuk' | 'keluar'; item: ArusItem[] }) {
  const daftar = urutTanggal(item.filter((i) => i.arah === arah))
  return (
    <section className="card">
      <h3>{judul}</h3>
      {daftar.length === 0 ? (
        <Kosong teks="Belum ada data pada periode ini." />
      ) : (
        <ul className="list">
          {daftar.map((i) => (
            <li key={i.id} className="row">
              <div className="row-main"><strong>{i.nama}</strong><small>{formatTanggal(i.tanggal)}</small></div>
              <b className={arah === 'masuk' ? 'plus' : 'minus'}>{rupiah(i.jumlah)}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/* ---------- BIS-09: Arus kas ---------- */
function ArusKas({ transaksi }: { transaksi: TransaksiBisnis[] }) {
  const [p, setP] = useState<Periode>('bulan')
  const semua = itemArusKas(transaksi)
  const r = rentangPeriode(p)
  const item = semua.filter((i) => dalamRentang(i.tanggal, r))
  const total = (arr: typeof semua, arah: 'masuk' | 'keluar') => sum(arr.filter((i) => i.arah === arah).map((i) => i.jumlah))
  const masuk = total(item, 'masuk')
  const keluar = total(item, 'keluar')
  const saldoKas = total(semua, 'masuk') - total(semua, 'keluar')
  const hari = r ? hariDalam(r) : hariTerakhir(30)
  const grafik: Kelompok[] = hari.map((h) => {
    const harian = item.filter((i) => i.tanggal === h)
    return { label: labelHari(h), nilai: [total(harian, 'masuk'), total(harian, 'keluar')] }
  })

  return (
    <>
      <h2 className="page-title">Arus Kas</h2>
      <section className="card hero">
        <small>Saldo kas bisnis (seluruh waktu)</small>
        <h2>{rupiah(saldoKas)}</h2>
      </section>
      <Chips opsi={PERIODE_OPSI} nilai={p} onChange={setP} />
      <div className="grid2">
        <Stat label="Total uang masuk" nilai={rupiah(masuk)} tone="plus" />
        <Stat label="Total uang keluar" nilai={rupiah(keluar)} tone="minus" />
      </div>
      <div style={{ marginBottom: 12 }}><Stat label="Arus kas bersih (periode)" nilai={rupiah(masuk - keluar)} tone={masuk - keluar < 0 ? 'minus' : 'plus'} /></div>
      <section className="card">
        <h3>Grafik Arus Kas {r ? '' : '(30 hari terakhir)'}</h3>
        <BarChart data={grafik} seri={SERI_ARUS} />
      </section>
      <RiwayatArus judul="Riwayat Uang Masuk" arah="masuk" item={item} />
      <RiwayatArus judul="Riwayat Uang Keluar" arah="keluar" item={item} />
    </>
  )
}

/* ---------- BIS-16: Laporan bisnis ---------- */
type FormatLaporan = 'pdf' | 'docx' | 'jpg'

function Laporan({ transaksi, namaBisnis }: { transaksi: TransaksiBisnis[]; namaBisnis: string }) {
  const [jenis, setJenis] = useState<JenisLaporan>('bulanan')
  const [acuan, setAcuan] = useState(todayStr())
    const [sibuk, setSibuk] = useState<FormatLaporan | null>(null)
  const [info, setInfo] = useState<{ teks: string; galat: boolean } | null>(null)
  const r = rentangLaporan(jenis, acuan || todayStr())
  const t = transaksi.filter((x) => dalamRentang(x.tanggal, r))
  const rs = ringkasBisnis(t)

  const harian = hariDalam(r).map((h) => {
    const x = ringkasBisnis(t.filter((y) => y.tanggal === h))
    return { h, ...x, ada: t.some((y) => y.tanggal === h) }
  })
  const grafikJual: Kelompok[] = harian.map((d) => ({ label: labelHari(d.h), nilai: [d.penjualan] }))
  const grafikLaba: Kelompok[] = harian.map((d) => ({ label: labelHari(d.h), nilai: [d.keuntungan, d.hpp + d.operasional] }))
  const label = r[0] === r[1] ? formatTanggal(r[0]) : `${formatTanggal(r[0])} – ${formatTanggal(r[1])}`
  const simpan = async (format: FormatLaporan) => {
    setSibuk(format)
    setInfo(null)
    try {
      const lap = susunLaporan(namaBisnis, jenis, r, transaksi)
      const { buatPdf, buatDocx, buatJpg } = await import('../laporan/ekspor')
      const blob = format === 'pdf' ? await buatPdf(lap) : format === 'docx' ? await buatDocx(lap) : await buatJpg(lap)
      setInfo({ teks: await simpanFile(blob, `${lap.namaFile}.${format}`), galat: false })
    } catch (e) {
      setInfo({ teks: `Gagal menyimpan: ${e instanceof Error ? e.message : String(e)}`, galat: true })
    } finally {
      setSibuk(null)
    }
  }
  return (
    <>
      <h2 className="page-title">Laporan Bisnis</h2>
      <Chips opsi={LAPORAN_OPSI} nilai={jenis} onChange={setJenis} />
      <input className="input" type="date" aria-label="Tanggal acuan" value={acuan} onChange={(e) => setAcuan(e.target.value)} style={{ marginBottom: 6 }} />
      <p className="muted" style={{ marginBottom: 12 }}>Periode: {label}</p>

      <section className="card">
        <div className="summary"><span>Total penjualan</span><b>{rupiah(rs.penjualan)}</b></div>
        <div className="summary"><span>Total modal (terpisah)</span><b>{rupiah(rs.modal)}</b></div>
        <div className="summary"><span>Total HPP</span><b>{rupiah(rs.hpp)}</b></div>
        <div className="summary"><span>Total biaya operasional</span><b>{rupiah(rs.operasional)}</b></div>
        <div className="summary"><span>Total keuntungan</span><b className="plus">{rupiah(rs.keuntungan)}</b></div>
        <div className="summary"><span>Total kerugian</span><b className={rs.kerugian > 0 ? 'minus' : undefined}>{rupiah(rs.kerugian)}</b></div>
        <div className="summary"><span>Jumlah transaksi penjualan</span><b>{rs.jumlahTransaksi}</b></div>
        <small>Keuntungan bersih = penjualan − HPP − biaya operasional. Modal tidak dihitung sebagai keuntungan.</small>
      </section>
      <section className="card">
        <h3>Simpan Laporan</h3>
        <div className="grid3">
          <button className="btn" disabled={sibuk !== null} onClick={() => simpan('pdf')}>{sibuk === 'pdf' ? '…' : '📄 PDF'}</button>
          <button className="btn" disabled={sibuk !== null} onClick={() => simpan('docx')}>{sibuk === 'docx' ? '…' : '📝 DOC'}</button>
          <button className="btn" disabled={sibuk !== null} onClick={() => simpan('jpg')}>{sibuk === 'jpg' ? '…' : '🖼️ JPG'}</button>
        </div>
        {info && <p className={info.galat ? 'info err' : 'info'}>{info.teks}</p>}
      </section>
      <section className="card"><h3>Perkembangan Penjualan</h3><BarChart data={grafikJual} seri={SERI_JUAL} /></section>
      <section className="card"><h3>Keuntungan & Pengeluaran</h3><BarChart data={grafikLaba} seri={SERI_LABA} /></section>

      <section className="card">
        <h3>Rincian Harian</h3>
        {harian.every((d) => !d.ada) ? (
          <Kosong teks="Belum ada transaksi pada periode ini." />
        ) : (
          <table className="tbl">
            <thead><tr><th>Tanggal</th><th>Transaksi</th><th>Penjualan</th><th>Laba/Rugi</th></tr></thead>
            <tbody>
              {harian.filter((d) => d.ada).reverse().map((d) => (
                <tr key={d.h}>
                  <td>{formatTanggal(d.h)}</td>
                  <td>{d.jumlahTransaksi}</td>
                  <td>{rupiah(d.penjualan)}</td>
                  <td className={d.bersih < 0 ? 'minus' : 'plus'}>{rupiah(d.bersih)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}

/* ---------- Komponen utama Mode Bisnis ---------- */
export default function ModeBisnis() {
  const [data, setData] = useLocalStorage<DataBisnis>(KEY_BISNIS, DATA_AWAL)
  const [tab, setTab] = useState<Tab>('beranda')
  const [form, setForm] = useState<{ jenis: JenisBisnis; edit?: TransaksiBisnis } | null>(null)

  const simpan = (t: Omit<TransaksiBisnis, 'id'>, id?: string) => {
    setData((d) => ({
      ...d,
      transaksi: id ? d.transaksi.map((x) => (x.id === id ? { ...t, id } : x)) : [{ ...t, id: newId('business') }, ...d.transaksi],
    }))
    setForm(null)
  }
  const hapus = (id: string) => {
    if (confirm('Hapus transaksi ini?')) setData((d) => ({ ...d, transaksi: d.transaksi.filter((x) => x.id !== id) }))
  }
  const hapusSemua = () => {
    if (confirm('Hapus SEMUA data Mode Bisnis? Tindakan ini tidak dapat dibatalkan.')) {
      setData(DATA_AWAL)
      setTab('beranda')
    }
  }

  const aksi: Aksi = { ubah: (t) => setForm({ jenis: t.jenis, edit: t }), hapus }
  const tambah = (jenis: JenisBisnis) => setForm({ jenis })

  const TABS: [Tab, string, string][] = [
    ['beranda', '🏠', 'Beranda'],
    ['penjualan', '🛒', 'Penjualan'],
    ['modal', '💼', 'Modal'],
    ['arus', '💸', 'Arus Kas'],
    ['laporan', '📊', 'Laporan'],
  ]

  return (
    <>
      <main className="page">
        {tab === 'beranda' && (
          <Beranda data={data} setNama={(n) => setData((d) => ({ ...d, namaBisnis: n }))} tambah={tambah} lihatSemua={() => setTab('semua')} hapusSemua={hapusSemua} />
        )}
        {tab === 'penjualan' && (
          <>
            <h2 className="page-title">Penjualan</h2>
            <Daftar transaksi={data.transaksi} jenisOpsi={['penjualan']} aksi={aksi} />
            <button className="fab" onClick={() => tambah('penjualan')} aria-label="Tambah penjualan">+</button>
          </>
        )}
        {tab === 'modal' && <ModalBiaya transaksi={data.transaksi} aksi={aksi} tambah={tambah} />}
        {tab === 'arus' && <ArusKas transaksi={data.transaksi} />}
        {tab === 'laporan' && <Laporan transaksi={data.transaksi} namaBisnis={data.namaBisnis}/>}
        {tab === 'semua' && (
          <>
            <h2 className="page-title">Semua Transaksi Bisnis</h2>
            <Daftar transaksi={data.transaksi} jenisOpsi={['penjualan', 'modal', 'pengeluaran']} aksi={aksi} />
          </>
        )}
      </main>

      <nav className="tabbar">
        {TABS.map(([id, ikon, label]) => (
          <button key={id} className={tab === id ? 'on' : undefined} onClick={() => setTab(id)}>
            <span>{ikon}</span>{label}
          </button>
        ))}
      </nav>

      {form && (
        <FormBisnis jenis={form.jenis} awal={form.edit} onSimpan={(t) => simpan(t, form.edit?.id)} onTutup={() => setForm(null)} />
      )}
    </>
  )
}