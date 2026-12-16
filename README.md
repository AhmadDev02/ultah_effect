# ultah_effect

Website kado ulang tahun 3D interaktif bernuansa biru dengan karakter 3D, kue ulang tahun dengan efek tiup lilin, kotak kado pembuka pesan "Thanks", papan harapan, dan musik Web Audio.

## Fitur Utama

- **Panggung & Karakter 3D Interaktif**: karakter chibi 3D dengan topi pesta biru, dapat diputar dengan seret layar, diklik untuk melambaikan tangan, dan dilengkapi tombol jeda gerak untuk preferensi `prefers-reduced-motion`.
- **Kue & Tiup Lilin**: klik kue atau tombol `Tiup Lilin` untuk memadamkan api lilin disertai efek asap dan konfeti.
- **Kotak Kado & Kartu Ucapan**: buka kado untuk melihat kartu ucapan `Thanks`, atau sesuaikan nama penerima, judul, dan pesan melalui modal `Sesuaikan Ucapan` (tersimpan di parameter URL agar mudah dibagikan).
- **Musik & Harapan**: pemutar melodi ulang tahun berbasis Web Audio API dan papan harapan tersimpan di `localStorage`.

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

Proyek ini sudah menyertakan `vercel.json` untuk Vite (`dist/`). Setelah push ke GitHub, hubungkan repositori `AhmadDev02/ultah_effect` di dashboard Vercel lalu klik **Deploy**.
