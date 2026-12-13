import { Capacitor } from '@capacitor/core'

function blobKeBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(String(fr.result).split(',')[1] ?? '')
    fr.onerror = () => reject(new Error('Gagal membaca berkas'))
    fr.readAsDataURL(blob)
  })
}

/**
 * Menyimpan berkas.
 *  - Di aplikasi Android: berkas ditulis ke folder cache lalu menu "Bagikan" Android dibuka,
 *    dari situ pengguna memilih Files / Drive / WhatsApp, dan seterusnya.
 *  - Di browser: berkas langsung diunduh.
 * Mengembalikan pesan untuk ditampilkan ke pengguna.
 */
export async function simpanFile(blob: Blob, namaFile: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')
    const data = await blobKeBase64(blob)
    const { uri } = await Filesystem.writeFile({ path: namaFile, data, directory: Directory.Cache })
    try {
      await Share.share({ title: namaFile, url: uri, dialogTitle: 'Simpan atau bagikan laporan' })
    } catch (e) {
      // pengguna menutup menu bagikan: bukan kesalahan
      if (!/cancel/i.test(e instanceof Error ? e.message : String(e))) throw e
    }
    return `${namaFile} siap. Pilih tujuan penyimpanan di menu yang muncul.`
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = namaFile
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  return `${namaFile} berhasil diunduh.`
}