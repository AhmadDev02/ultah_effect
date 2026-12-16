# ultah_effect

Game petualangan ulang tahun 3D interaktif bernuansa biru ("Ultah Quest 3D · Thanks") yang berjalan langsung di browser dan siap deploy ke Vercel.

## Cara Bermain

- **Gerak**: gunakan `WASD` atau tombol panah pada keyboard, atau D-pad sentuh di layar.
- **Lompat**: tekan `Spasi` atau tombol `Lompat (Spasi)`. Gunakan pijakan lompat kuning untuk meraih bintang di balok tinggi.
- **Interaksi**: dekati Kelinci Biru, Kotak Kado Biru, atau Kue Ulang Tahun Raksasa di plaza utara lalu tekan `E` / `Enter` atau ketuk tombol aksi yang muncul.
- **Putar Kamera**: seret area 3D ke kiri/kanan, atau tekan `Reset Kamera`.

## Misi & Fitur

- Kumpulkan 5 bintang ulang tahun di sekitar pulau biru.
- Buka kotak kado biru untuk membaca pesan utama (`Thanks` atau pesan kustom).
- Tiup lilin kue raksasa di depan monumen 3D `Thanks` untuk memicu efek asap, konfeti, dan fanfare.
- Sesuaikan nama penerima, judul monumen, pesan, dan pengirim lewat tombol **Sesuaikan**, lalu bagikan URL-nya.
- Tulis dan simpan harapan ulang tahun melalui **Papan Harapan** (`localStorage`).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```

## Deploy ke Vercel

Repositori sudah dilengkapi `vercel.json` untuk Vite (`dist/`). Hubungkan `AhmadDev02/ultah_effect` di dashboard Vercel lalu klik **Deploy**.
