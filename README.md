[README.md](https://github.com/user-attachments/files/35877674/README.md)
# SolarGuard 4D — Sistem Pendukung Keputusan Pemeliharaan Prediktif Panel Surya

**SolarGuard 4D** adalah aplikasi web *client-side* untuk pemeliharaan prediktif (*predictive maintenance*) panel surya yang mengintegrasikan **XGBoost** untuk klasifikasi kebutuhan tindakan dan **Entropy–TOPSIS** untuk pemeringkatan prioritas perbaikan secara otomatis.

Aplikasi ini dilengkapi visualisasi **4D interaktif berbasis Three.js** (3D + simulasi waktu matahari, bayangan, efek panas/asap, dan aliran energi) serta modul simulasi satu skenario dan pembuat berkas CSV.

\---

## Fitur Utama

* **Dashboard 4D Array Panel Surya (Three.js):**

  * Menampilkan 24 panel prioritas teratas lengkap dengan label peringkat (`#1`–`#24`) dan indikator status.
  * Simulasi pergerakan matahari \& bayangan nyata (`06:00 – 18:00`), efek partikel asap pada panel berstatus *Repair*, aliran energi menuju inverter pusat, serta kamera *fly-to* saat panel diklik.
* **Klasifikasi 4 Kelas Tindakan (XGBoost):**

  * Mengelompokkan kondisi panel ke dalam **Monitor**, **Clean**, **Inspect**, dan **Repair** berdasarkan 10 fitur numerik (`0–1`) dan `inverter\\\_status` (*one-hot encoding*).
  * Mendukung prediksi *out-of-fold 5-fold stratified* untuk 500 skenario dataset referensi (menyaring 279 kandidat non-*Monitor*).
* **Pemeringkatan Prioritas Ganda (Entropy vs. Bobot Pakar):**

  * **Mode Entropy (Otomatis/Objektif):** Menghitung bobot kriteria berdasarkan variasi data kandidat secara objektif.
  * **Mode Bobot Pakar (Manual/Teknis):** Memungkinkan penyesuaian bobot kriteria secara manual (misalnya memprioritaskan `fault\\\_severity` dan `inverter\\\_health`).
* **Transparansi Perhitungan \& Analitik:**

  * Modal **Perhitungan** yang menampilkan tabel bobot ($w\_j$), solusi ideal ($A^+$ dan $A^-$), serta langkah hitung jarak $D^+$, $D^-$, dan skor preferensi $C\_i$ untuk panel yang dipilih.
  * Grafik proporsi status (*Donut Chart*) dan 10 prioritas teratas (*Bar Chart*) menggunakan Chart.js.
* **Simulasi Satu Skenario \& Pembuat CSV Manual:**

  * Pengujian *live* satu panel menggunakan *slider* (`0–1`) lengkap dengan panduan skala sensor nyata.
  * Fitur menambahkan beberapa panel manual ke daftar, lalu mengunduhnya menjadi berkas `.csv` atau langsung menganalisisnya di Dashboard 4D.
* **Dukungan Unggah \& Ekspor CSV:**

  * Auto-deteksi pemisah koma (`,`) maupun titik koma (`;`) dari Microsoft Excel, serta fitur unduh template dan ekspor hasil peringkat ke CSV.

\---

## Teknologi yang Digunakan

* **Frontend:** HTML5, CSS3, JavaScript (ES6+ *Client-Side*)
* **UI Framework:** Bootstrap 5.3 \& Bootstrap Icons
* **Visualisasi 3D/4D:** Three.js \& OrbitControls
* **Visualisasi Grafik:** Chart.js 4.4
* **Metode SPK \& ML:** XGBoost (JSON tree inference), Entropy Weighting, TOPSIS

\---

## Struktur Proyek

```text
solarguard-4d/
├── index.html      # Struktur antarmuka utama \\\& integrasi model\\\_spk.json
├── style.css       # Gaya tampilan, palet warna, tipografi, dan layout responsif
├── app.js          # Engine XGBoost, Entropy-TOPSIS, Three.js 4D, dan Chart.js
└── README.md       # Dokumentasi proyek
```

\---

## Cara Menjalankan

### 1\. Menjalankan Secara Lokal

1. Unduh atau *clone* repository ini:

```bash
   git clone https://github.com/USERNAME/solarguard-4d.git
   ```

2. Pastikan isi `model\\\_spk.json` sudah tertanam pada variabel `const MODEL` di bagian bawah `index.html`.
3. Buka file `index.html` langsung di peramban modern (Chrome, Edge, atau Firefox), atau jalankan menggunakan ekstensi **Live Server** di VS Code.

### 2\. Publikasi via GitHub Pages

1. Buka tab **Settings** → **Pages** pada repository GitHub.
2. Pada bagian **Branch**, pilih `main` dan folder `/ (root)`, lalu klik **Save**.
3. Akses aplikasi melalui tautan GitHub Pages yang muncul.

\---

## Format Berkas CSV (Untuk Unggah Mandiri)

Jika ingin mengunggah dataset sendiri melalui menu **Unggah File CSV**, pastikan berkas memenuhi kriteria berikut:

* Memiliki **12 kolom wajib** (huruf kecil):
`scenario\\\_id`, `irradiance\\\_level`, `module\\\_temperature`, `soiling\\\_index`, `inverter\\\_health`, `fault\\\_severity`, `accessibility\\\_score`, `maintenance\\\_cost`, `weather\\\_risk`, `sensor\\\_quality`, `data\\\_gap\\\_rate`, `inverter\\\_status`.
* Nilai 10 fitur numerik berada pada rentang **`0` hingga `1`**.
* Nilai `inverter\\\_status` hanya berisi: `normal`, `warning`, atau `degraded`.
* Minimal terdapat **2 skenario non-*Monitor*** agar metode TOPSIS dapat menghitung peringkat prioritas.

\---

## Tim Pengembang

Program Studi Teknik Komputer, Fakultas Teknik, Universitas Negeri Makassar:

* Sulfiana
* Ainil Magsurah
* Febrian



