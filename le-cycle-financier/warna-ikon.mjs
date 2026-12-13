import sharp from 'sharp'

const WARNA = '#a891ed' // ganti dengan warna latar pilihan Anda

// 1) latar adaptive icon (Android 8 ke atas)
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: WARNA } })
  .png()
  .toFile('assets/icon-background.png')

// 2) ikon lama (Android 7) dan ikon bulat: logo ditempel di atas warna yang sama
await sharp('assets/icon-background.png')
  .composite([{ input: 'assets/icon-foreground.png' }])
  .png()
  .toFile('assets/icon-only.png')

console.log('Latar ikon diganti ke', WARNA)