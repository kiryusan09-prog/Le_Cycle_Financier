import { useState } from 'react'
import { APP_NAME } from './constants'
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

export default function App() {
  const [mode, setMode] = useState<Mode | null>(null)

  if (!mode) return <PilihMode onPilih={setMode} />

  const lain: Mode = mode === 'biasa' ? 'bisnis' : 'biasa'
  return (
    <div data-mode={mode}>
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