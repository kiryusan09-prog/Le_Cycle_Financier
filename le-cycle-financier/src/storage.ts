import { useEffect, useState } from 'react'

/** State React yang otomatis dibaca dari dan disimpan ke Local Storage. */
export function useLocalStorage<T extends object>(key: string, awal: T) {
  const [nilai, setNilai] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? { ...awal, ...(JSON.parse(raw) as T) } : awal
    } catch {
      return awal
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(nilai))
    } catch {
      /* penyimpanan penuh atau diblokir: abaikan agar aplikasi tidak crash */
    }
  }, [key, nilai])

  return [nilai, setNilai] as const
}
