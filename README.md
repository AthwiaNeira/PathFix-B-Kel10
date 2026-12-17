# PATHFIX — NusaKirim Fulfillment

Game edukasi perencanaan tata letak fasilitas (*Facility Layout Planning*) berbasis web untuk mata kuliah Logika Pemrograman (Teknik Industri).

Pemain berperan sebagai Junior Facility Planner di **NusaKirim Fulfillment** (studi kasus fiktif dengan data simulasi) yang menyusun tata letak area gudang pada grid `2×3` (Mission 1) dan `3×3` (Mission 2 & 3) untuk meminimalkan beban perpindahan berbobot jarak.

## Anggota Kelompok

- **Anggota 1 (Backend & Database):** Muhammad Fahri Abdillah - 2610312064
- **Anggota 2 (Game Logic & Algoritma OOP):** Andi Chika Almira Aurora - 2610312061
- **Anggota 3 (Frontend EJS, Interaksi & Dokumen):** Athwia Neira Anargya Maulana - 2610312057

## Teknologi

- Node.js & Express.js
- EJS & `express-ejs-layouts` (`views/layout.ejs`)
- Sequelize ORM + SQLite (`Players` & `MissionAttempts`, relasi *One-to-Many*)
- JavaScript OOP (`LayoutEngine`, `Mission`, `ConstrainedMission`)
- Promise / `async/await` (query Sequelize, baca `data/missions.json`, dan ekspor laporan JSON via `fs.promises`)

## Prasyarat

- Node.js (termasuk `npm`) sudah terpasang di komputer.

## Cara Instalasi & Menjalankan

1. Clone repositori ini lalu masuk ke folder proyek:
   ```bash
   git clone https://github.com/m-fahri-abdillah/PathFix-B-Kel10.git
   cd PathFix-B-Kel10
   ```
2. Pasang seluruh paket:
   ```bash
   npm install
   ```
   *(Jika muncul peringatan `allowScripts` pada `sqlite3`, jalankan `npm install-scripts approve sqlite3` lalu `npm rebuild sqlite3`.)*
3. Jalankan server:
   ```bash
   npm start
   ```
4. Buka browser dan akses:
   ```text
   http://localhost:3000
   ```

File database `pathfix.sqlite` dan folder `exports/` akan dibuat otomatis saat aplikasi dijalankan.

## Pengujian Logika (Mission 1–4)

Untuk menguji perhitungan Load-Distance Score, validasi error, dan *constraint* Mission 3 secara mandiri:

```bash
npm test
```

## Struktur Folder

- `config/` — konfigurasi koneksi SQLite & Sequelize
- `data/` — skenario, matriks *material handling load*, *briefing*, dan *hint* Engineer Raka (`missions.json`)
- `exports/` — hasil ekspor laporan evaluasi pemain (`.json`)
- `models/` — model `Player`, `MissionAttempt`, dan relasi (`index.js`)
- `src/` — class OOP (`LayoutEngine.js`, `Mission.js`, `ConstrainedMission.js`)
- `views/` — template EJS (`layout.ejs`, `home.ejs`, `mission.ejs`, `results.ejs`)
- `public/` — aset frontend (CSS, JavaScript *drag-and-drop*, gambar — ditambahkan oleh Orang 3)
- `server.js` — server Express, CRUD `Players`, integrasi logika game, dan ekspor laporan
- `test.js` — skrip pengujian logika Mission 1–4
