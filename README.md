# Sistem Informasi Peringatan Dini Kebakaran Lahan Gambut Sabangau

### Konsep Tampilan (NIM Digit 5): Kalender Panas Risiko (*Risk Heatmap Calendar*)

Proyek Ujian Akhir Semester (UAS) Mata Kuliah **Sistem Informasi Kehutanan**  
**Program Studi Teknologi Rekayasa Perangkat Lunak — Politeknik Pertanian Negeri Samarinda**

| Atribut | Informasi |
| :--- | :--- |
| **Nama Mahasiswa** | Agam Brillian Wicaksono |
| **NIM** | `H243600285` (Digit terakhir `5` → Konsep **Kalender Panas Risiko**) |
| **Program Studi** | Teknologi Rekayasa Perangkat Lunak, Politeknik Pertanian Negeri Samarinda |
| **Aplikasi Live (Vercel)** | https://peringatan-gambut-sabangau.vercel.app |
| **Repositori (GitHub)** | https://github.com/Jasnnn-V/peringatan-gambut-sabangau |
| **Dataset Utama** | `public/data/sabangau_sample.csv` (192 hari pengamatan sensor lahan gambut Sabangau, Kalimantan Tengah) |

---

## 1. Gambaran Konsep & Kelengkapan Fitur

Aplikasi ini adalah sistem informasi web statis sisi klien (*client-side*, tanpa backend, tanpa basis data, dan tanpa login) yang mengolah data sensor harian lahan gambut Sabangau menjadi visualisasi risiko kebakaran yang mudah dipahami pengelola lapangan.

### Konsep Utama: Kalender Panas Risiko (Digit 5)
- Menyajikan seluruh **192 hari pengamatan** dalam blok kalender 4 mingguan (28 hari per periode) berkode warna 4 kelas risiko (**Rendah**, **Sedang**, **Tinggi**, **Ekstrem**).
- Menandai secara visual 4 hari dengan celah sensor yang telah diimputasi (**Hari 114, 115, 116** untuk *Water Table*, *Soil Moisture*, *Rainfall*; dan **Hari 145** untuk *Temperature*).
- Dilengkapi filter kelas risiko interaktif, panel inspeksi pengamatan harian (nilai sensor, kontribusi skor, status kepatuhan ambang PP No. 57/2016, rekomendasi tindakan), dan strip proyeksi 4 hari ke depan (*h* = 4).

### Fitur Wajib UAS (W1–W6) & Fitur Bonus
- **W1 (Data & Grafik):** Parsing `sabangau_sample.csv` (angka desimal bertanda koma via PapaParse), tabel data interaktif 192 hari (pencarian & filter), dan grafik deret waktu dengan penanda titik data hilang.
- **W2 (Imputasi):** Perbandingan langsung 3 metode imputasi pada grafik dan tabel detail hari kosong: **Interpolasi Linier** (wajib), **k-NN berbasis jarak waktu (*k* = 4)**, dan **Rata-rata Bergerak / *Moving Average* (*w* = 5)**.
- **W3 (Evaluasi Imputasi):** Simulasi *random masking* 10% (19 titik pada data diketahui, `seed = 42` deterministik + tombol *Acak Ulang 10%*) dengan metrik **RMSE** dan **MAPE** beserta grafik batang perbandingan.
- **W4 (Proyeksi *h* = 4):** Proyeksi muka air tanah Hari 193–196 menggunakan **Regresi Linier OLS** pada jendela *N* hari terakhir (default *N* = 14, dapat diubah ke *N* = 7 atau *N* = 30) disertai penjelasan pemilihan metode.
- **W5 (Klasifikasi Risiko):** Aturan skoring transparan 0–100 berbasis ambang muka air kritis **-0,40 m** (PP No. 57/2016), kelembapan tanah, curah hujan, dan suhu permukaan beserta rekomendasi tindakan lapangan untuk setiap kelas.
- **W6 (Metodologi & Keterbatasan):** Halaman dokumentasi keilmuan (>150 kata), sitasi baseline `peatfr` dan modul Syam'ani (2025), serta pernyataan tegas bahwa sistem bukan alat peringatan dini resmi.
- **Fitur Bonus:** **Unggah CSV Sendiri** untuk menguji dataset berformat serupa dan **Ekspor CSV** untuk mengunduh hasil imputasi serta klasifikasi risiko seluruh periode.

---

## 2. Ringkasan Satu Halaman (Kriteria Bagian G)

### A. Evaluasi Metode Imputasi Terbaik (Masking Acak 10%, `seed = 42`, 19 Titik)

Pengujian menyembunyikan secara acak 10% titik observasi yang diketahui (19 titik dari 189 data hidrologi dan 191 data suhu), lalu menghitung galat **RMSE** dan **MAPE**:

| Variabel Sensor | Interpolasi Linier (RMSE / MAPE) | k-NN *k* = 4 (RMSE / MAPE) | Moving Avg *w* = 5 (RMSE / MAPE) | Metode Terbaik |
| :--- | :--- | :--- | :--- | :--- |
| **Muka Air Tanah (WT, m)** | **0,02864 m / 2,29%** | 0,02919 m / 2,45% | 0,03180 m / 2,62% | **Interpolasi Linier** |
| **Kelembapan Tanah (SM, %)** | **0,53729% / 0,60%** | 0,59157% / 0,72% | 0,63469% / 0,75% | **Interpolasi Linier** |
| **Suhu Permukaan (Temp, °C)** | 1,14936 °C / 2,63% | 0,95647 °C / 2,32% | **0,90038 °C / 2,21%** | **Moving Avg (*w* = 5)** |

**Kesimpulan Metode Terbaik:** Pada dua variabel utama penentu kerentanan kebakaran gambut (**Muka Air Tanah** dan **Kelembapan Tanah**), **Interpolasi Linier** unggul dengan galat terendah (**RMSE = 0,02864 m; MAPE = 2,29%** untuk WT dan **RMSE = 0,53729%; MAPE = 0,60%** untuk SM). Hal ini mencerminkan dinamika hidrologi gambut yang berubah secara bertahap antarhari, sehingga interpolasi linier ditetapkan sebagai metode bawaan aplikasi.

### B. Aturan Klasifikasi Risiko (Skala 0–100) & Distribusi 192 Hari

Pada dataset Sabangau, **100% hari pengamatan (192/192 hari)** memiliki muka air tanah di bawah ambang regulasi PP No. 57 Tahun 2016 (**-0,40 m**), dengan rata-rata **-0,812 m** (minimum **-1,049 m**, maksimum **-0,434 m**). Agar tingkat kegawatan harian tetap terbedakan bagi pengelola, sistem menerapkan aturan skoring transparan 0–100:

- **Muka Air Tanah / WT (maks 50 poin):** WT ≥ -0,40 m (0); -0,60 ≤ WT < -0,40 m (15); -0,80 ≤ WT < -0,60 m (30); -1,00 ≤ WT < -0,80 m (40); WT < -1,00 m (50).
- **Kelembapan Tanah / SM (maks 30 poin):** SM ≥ 55% (5); 48% ≤ SM < 55% (15); 35% ≤ SM < 48% (22); SM < 35% (30).
- **Curah Hujan / Rf (maks 10 poin):** Rf ≥ 0,01 (0); 0 < Rf < 0,01 (5); Rf = 0 (10).
- **Suhu Permukaan / Temp (maks 10 poin):** Temp < 32,0 °C (0); 32,0 °C ≤ Temp < 34,5 °C (5); Temp ≥ 34,5 °C (10).

**Distribusi 4 Kelas Risiko (192 Hari, Imputasi Linier):**

| Kelas Risiko | Rentang Skor | Jumlah Hari | Persentase | Rekomendasi Tindakan Operasional |
| :--- | :---: | :---: | :---: | :--- |
| **Rendah** | 0–35 | **27 hari** | 14,1% | Pemantauan rutin harian sensor dan penjagaan fungsi normal sekat kanal. |
| **Sedang** | 36–60 | **67 hari** | 34,9% | Tingkatkan patroli berkala, periksa kebocoran sekat kanal, dan siapkan pompa dasar. |
| **Tinggi** | 61–80 | **44 hari** | 22,9% | Aktifkan siaga patroli terpadu harian, pembasahan prioritas (*rewetting*), dan larangan pembakaran. |
| **Ekstrem** | 81–100 | **54 hari** | 28,1% | Tanggap darurat pencegahan: regu pemadam 24 jam, operasional pompa/sumur bor, koordinasi BPBD/Manggala Agni. |

### C. Hasil Proyeksi *h* = 4 (Regresi Linier OLS, *N* = 14 Hari Terakhir)

Dengan jendela *N* = 14 hari terakhir (Hari 179–192), diperoleh kemiringan (*slope*) **-0,00214 m/hari** (tren menurun / semakin kering). Proyeksi muka air tanah dan evaluasi risiko menggunakan kondisi akhir Hari 192 (kelembapan **48,25%**, suhu **34,2 °C**, dan skenario konservatif tanpa hujan `Rf = 0`):

| Langkah Proyeksi | Proyeksi Muka Air Tanah (WT) | Rincian Skor (WT + SM + Rf + Temp) | Kelas Risiko |
| :--- | :---: | :---: | :---: |
| **Hari 193 (H+1)** | **-1,0549 m** | 50 + 15 + 10 + 5 = **80 / 100** | **Tinggi** |
| **Hari 194 (H+2)** | **-1,0570 m** | 50 + 15 + 10 + 5 = **80 / 100** | **Tinggi** |
| **Hari 195 (H+3)** | **-1,0591 m** | 50 + 15 + 10 + 5 = **80 / 100** | **Tinggi** |
| **Hari 196 (H+4)** | **-1,0613 m** | 50 + 15 + 10 + 5 = **80 / 100** | **Tinggi** |

### D. Keterbatasan & Pernyataan Resmi (*Disclaimer*)
1. **Penyederhanaan Model:** Sistem menggunakan regresi linier lokal (*OLS*) dan indeks skoring aturan 0–100, **bukan** model deret waktu/pembelajaran mendalam penuh (ARIMA, LSTM, GRU) maupun formulasi *Peat Fire Vulnerability Index* (PFVI) lengkap pada ekosistem `peatfr-web`.
2. **Keterbatasan Dataset:** Data hanya memuat indeks hari ke-1 sampai ke-192 tanpa tanggal kalender absolut serta belum menyertakan variabel kecepatan angin, ketebalan gambut, tutupan lahan, infrastruktur sekat kanal spasial, maupun aktivitas pembakaran manusia.
3. **Bukan Alat Peringatan Dini Resmi:** Aplikasi ini adalah **purwarupa akademik** untuk keperluan pembelajaran dan Ujian Akhir Semester, sehingga **tidak boleh digunakan sebagai alat peringatan dini resmi** menggantikan BMKG, KLHK/BRGM, BPBD, maupun Manggala Agni.

---

## 3. Cara Menjalankan Secara Lokal

Pastikan **Node.js (v18+)** dan **npm** telah terpasang di komputer Anda:

```bash
git clone https://github.com/Jasnnn-V/peringatan-gambut-sabangau.git
cd peringatan-gambut-sabangau
npm install
npm run dev
```

Setelah server lokal berjalan, buka `http://localhost:3000` di peramban.

---

## 4. Tangkapan Layar Antarmuka

### 1. Kalender Panas Risiko — Tampilan Desktop (Konsep Digit 5)
![Kalender Panas Risiko Desktop](public/screenshots/01-heatmap-desktop.png)

### 2. Grafik Deret Waktu & Perbandingan Metode Imputasi (W1–W2)
![Grafik Deret Waktu dan Imputasi](public/screenshots/02-imputasi-grafik.png)

### 3. Uji Akurasi Masking 10% (RMSE/MAPE) & Proyeksi *h* = 4 (W3–W4)
![Evaluasi Imputasi dan Proyeksi](public/screenshots/03-evaluasi-proyeksi.png)

### 4. Tampilan Responsif Ponsel (Viewport 390×844)
![Tampilan Responsif Mobile](public/screenshots/04-mobile-view.png)

---

## 5. Daftar Sumber, Pustaka & Transparansi

### Rujukan Keilmuan & Regulasi
1. Mahdiyasa, A. W., et al. (2025). *Peat fire risk modeling framework (`peatfr`)*. **Ecological Informatics**, DOI: `10.1016/j.ecoinf.2025.103532`. Repositori sumber: https://github.com/mellygsIn/peatfr.
2. Taufik, M., et al. (2022). Kerangka hidrologi lahan gambut tropis dan kerentanan kebakaran gambut. **Agricultural and Forest Meteorology**.
3. Syam'ani (2025). *Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1: Fundamentals*. Banjarmasin: **ULM Press** (Bab II.E–F, Bab III.D, Bab III.H, dan Bab III.J).
4. **Peraturan Pemerintah Republik Indonesia Nomor 57 Tahun 2016** tentang Perubahan atas Peraturan Pemerintah Nomor 71 Tahun 2014 tentang Perlindungan dan Pengelolaan Ekosistem Gambut (kriteria baku kerusakan ekosistem gambut: muka air tanah melampaui batas -0,40 m di bawah permukaan tanah).

### Pustaka Perangkat Lunak (Client-Side Stack)
- **Next.js 16** & **React 19** — kerangka aplikasi web statis/komponen interaktif.
- **Tailwind CSS 4** — utilitas tata letak dan desain responsif mobile/desktop.
- **PapaParse** — parser file CSV berkoma di sisi browser.
- **Recharts** — visualisasi grafik deret waktu, diagram batang RMSE, dan grafik proyeksi.
- **Lucide React** — kumpulan ikon antarmuka.

### Transparansi Penggunaan Alat Bantu AI
Seluruh arsitektur kode, logika komputasi (`src/lib/peatEngine.js`), serta antarmuka dikembangkan secara mandiri tanpa menyalin kode `peatfr-web` maupun `pfrsim`. Dalam proses perancangan antarmuka, penulisan kode bantuan, penyuntingan dokumentasi, dan pengecekan konsistensi perhitungan numerik, digunakan asisten AI generatif sebagai alat bantu pengembangan dengan verifikasi menyeluruh terhadap keluaran data aktual dataset Sabangau oleh penulis.
