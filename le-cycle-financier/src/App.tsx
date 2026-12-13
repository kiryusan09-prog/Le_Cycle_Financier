import { useState } from 'react'
import { APP_NAME, KEY_MODE } from './constants'
import ModeBiasa from './modes/Biasa'
import ModeBisnis from './modes/Bisnis'
import type { Mode } from './types'

function PilihMode({ onPilih }: { onPilih: (m: Mode) => void }) {
  return (
    <div className="pilih">
      <h1>{APP_NAME.toUpperCase()}</h1>
      <p>Pilih Mode Penggunaan</p>

      <div className="mode-card">
        <h2>Mode Biasa</h2>
        <p>Kelola keuangan pribadi: Cash, E-Wallet, Rekening, dan Tabungan.</p>
        <button className="btn" onClick={() => onPilih('biasa')}>Masuk</button>
      </div>

      <div className="mode-card" data-mode="bisnis">
        <h2>Mode Bisnis</h2>
        <p>Kelola modal, penjualan, keuntungan, kerugian, dan arus kas.</p>
        <button className="btn" onClick={() => onPilih('bisnis')}>Masuk</button>
      </div>
    </div>
  )
}

/** Mode terakhir yang dipakai (null = belum pernah memilih, tampilkan halaman pilihan). */
function bacaModeTerakhir(): Mode | null {
  try {
    const m = localStorage.getItem(KEY_MODE)
    return m === 'biasa' || m === 'bisnis' ? m : null
  } catch {
    return null
  }
}

export default function App() {
  const [mode, setModeState] = useState<Mode | null>(bacaModeTerakhir)

  const setMode = (m: Mode) => {
    setModeState(m)
    try {
      localStorage.setItem(KEY_MODE, m)
    } catch {
      /* abaikan jika penyimpanan diblokir */
    }
  }

  if (!mode) return <PilihMode onPilih={setMode} />

  const lain: Mode = mode === 'biasa' ? 'bisnis' : 'biasa'
  return (
    <div className="app" data-mode={mode}>
      <header className="topbar">
        <div>
          <small>{APP_NAME}</small>
          <strong>{mode === 'biasa' ? 'Mode Biasa' : 'Mode Bisnis'}</strong>
        </div>
        <button onClick={() => setMode(lain)}>⇄ Mode {lain === 'biasa' ? 'Biasa' : 'Bisnis'}</button>
      </header>
      {mode === 'biasa' ? <ModeBiasa /> : <ModeBisnis />}
    </div>
  )
}
