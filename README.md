# Sistem Informasi Peringatan Dini Kebakaran Lahan Gambut Sabangau
### Konsep Tampilan (NIM Digit 5): Kalender Panas Risiko (*Risk Heatmap Calendar*)

Proyek Ujian Akhir Semester (UAS) Mata Kuliah **Sistem Informasi Kehutanan**  
**Program Studi Teknologi Rekayasa Perangkat Lunak — Politeknik Pertanian Negeri Samarinda**

- **Nama:** Agam Brillian Wicaksono
- **NIM:** H243600285 (Digit terakhir: `5` → Konsep **Kalender Panas Risiko**)
- **URL Aplikasi (Vercel):** `[ISI_URL_VERCEL_SETELAH_DEPLOY]`
- **URL Repositori (GitHub):** `[ISI_URL_GITHUB_SETELAH_PUSH]`

---

## 1. Gambaran Konsep & Fitur

Aplikasi web statis sisi klien (*client-side*, tanpa backend/database/login) yang mengubah data sensor harian lahan gambut Sabangau, Kalimantan Tengah (192 hari) menjadi informasi risiko kebakaran bagi pengelola.

### Konsep Utama: Kalender Panas Risiko (Digit 5)
- Menampilkan seluruh 192 hari pengamatan dalam blok kalender 28 harian (4 mingguan) berkode warna 4 kelas risiko (**Rendah**, **Sedang**, **Tinggi**, **Ekstrem**).
- Hari dengan data hilang yang diimputasi ditandai khusus (Hari 114, 115, 116, dan 145).
- Filter kelas risiko interaktif, panel inspeksi harian detail (sensor, kontribusi skor, kepatuhan ambang PP No. 57/2016, rekomendasi tindakan), serta strip proyeksi 4 hari ke depan ($h = 4$).

### Kelengkapan Fitur Wajib (W1–W6) & Fitur Bonus
- **W1 (Data & Grafik):** Memuat `sabangau_sample.csv` (parsing angka berkoma via PapaParse), tabel interaktif 192 hari, dan grafik deret waktu dengan penanda titik data hilang.
- **W2 (Imputasi):** Menyediakan 3 metode imputasi yang dapat dibandingkan langsung: **Interpolasi Linier** (wajib), **k-NN berbasis jarak waktu ($k=4$)**, dan **Rata-rata Bergerak ($w=5$)**.
- **W3 (Evaluasi Imputasi):** Simulasi *random masking* 10% (19 titik pada data diketahui, `seed=42` deterministik + tombol acak ulang) dengan metrik **RMSE** dan **MAPE**.
- **W4 (Proyeksi $h=4$):** Proyeksi muka air tanah Hari 193–196 memakai **Regresi Linier OLS** dari $N$ titik terakhir (default $N=14$, dapat diubah ke $N=7$ atau $N=30$) beserta penjelasan pemilihan metode.
- **W5 (Klasifikasi Risiko):** Aturan skoring transparan 0–100 berbasis ambang muka air kritis `-0,40 m` (PP No. 57/2016), kelembapan tanah, curah hujan, dan suhu permukaan beserta rekomendasi tindakan tiap kelas.
- **W6 (Metodologi & Keterbatasan):** Halaman dokumentasi keilmuan (>150 kata), sitasi baseline/modul, dan pernyataan bahwa aplikasi bukan alat peringatan resmi.
- **Bonus:** Fitur **Unggah CSV Sendiri** dan **Ekspor Hasil Imputasi & Risiko ke CSV**.

---

## 2. Ringkasan Analisis Satu Halaman (Bagian G.3)

### A. Evaluasi Metode Imputasi Terbaik (Masking 10%, Seed = 42)

Pengujian menyembunyikan secara acak 19 titik (10% dari 189 titik diketahui pada variabel hidrologi dan 191 titik pada suhu):

| Variabel | Interpolasi Linier (RMSE / MAPE) | k-NN $k=4$ (RMSE / MAPE) | Moving Avg $w=5$ (RMSE / MAPE) | Metode Terbaik |
| :--- | :--- | :--- | :--- | :--- |
| **Muka Air Tanah (WT, m)** | **0,02864 / 2,29%** | 0,02919 / 2,45% | 0,03180 / 2,62% | **Interpolasi Linier** |
| **Kelembapan Tanah (SM, %)** | **0,53729 / 0,60%** | 0,59157 / 0,72% | 0,63469 / 0,75% | **Interpolasi Linier** |
| **Suhu Permukaan (Temp, °C)** | 1,14936 / 2,63% | 0,95647 / 2,32% | **0,90038 / 2,21%** | **Moving Avg ($w=5$)** |

**Kesimpulan metode terbaik:** Untuk variabel utama penentu risiko kebakaran gambut (**Muka Air Tanah** dan **Kelembapan Tanah**), **Interpolasi Linier** memberikan akurasi terbaik dengan galat terendah (**RMSE = 0,02864 m; MAPE = 2,29%** untuk WT dan **RMSE = 0,53729%; MAPE = 0,60%** untuk SM). Hal ini disebabkan sifat hidrologi muka air tanah gambut yang berubah secara bertahap dan kontinu antarhari.

### B. Aturan Klasifikasi Risiko & Hasil Distribusi (192 Hari)

Seluruh 189 observasi awal muka air tanah Sabangau berada di bawah ambang regulasi **-0,40 m** (rentang `-1,0494 m` hingga `-0,4335 m`). Agar empat kelas risiko tetap terbedakan bagi pengelola, sistem menerapkan skoring transparan 0–100:

- **Muka Air Tanah (maks 50 poin):** $\ge -0,40\text{ m}$ (0), $-0,60\text{ s.d. }<-0,40\text{ m}$ (15), $-0,80\text{ s.d. }<-0,60\text{ m}$ (30), $-1,00\text{ s.d. }<-0,80\text{ m}$ (40), $<-1,00\text{ m}$ (50).
- **Kelembapan Tanah (maks 30 poin):** $\ge 55\%$ (5), $48\text{–}<55\%$ (15), $35\text{–}<48\%$ (22), $<35\%$ (30).
- **Curah Hujan (maks 10 poin):** $\ge 0,01$ (0), $>0\text{–}<0,01$ (5), $=0$ (10).
- **Suhu Permukaan (maks 10 poin):** $<32^\circ\text{C}$ (0), $32\text{–}<34,5^\circ\text{C}$ (5), $\ge 34,5^\circ\text{C}$ (10).

**Kelas Risiko & Distribusi pada Dataset Sabangau (Imputasi Linier):**
- **Rendah (0–35):** 27 hari — pemantauan rutin harian dan jaga fungsi sekat kanal.
- **Sedang (36–60):** 67 hari — tingkatkan patroli berkala, cek sekat kanal, siapkan pompa dasar.
- **Tinggi (61–80):** 44 hari — siaga patroli terpadu harian, pembasahan prioritas (*rewetting*), larangan bakar.
- **Ekstrem (81–100):** 54 hari — tanggap darurat pencegahan, regu pemadam 24 jam, operasional pompa/sumur bor, koordinasi BPBD/Manggala Agni.

**Hasil Proyeksi $h=4$ (Regresi Linier $N=14$ hari terakhir, slope = `-0,00214 m/hari`):**
- Hari 193: `-1,0549 m` (Ekstrem) | Hari 194: `-1,0570 m` (Ekstrem) | Hari 195: `-1,0591 m` (Ekstrem) | Hari 196: `-1,0613 m` (Ekstrem).

### C. Keterbatasan
1. Menggunakan versi sederhana (regresi linier lokal & indeks skoring 0–100), bukan model ARIMA/LSTM/GRU atau PFVI penuh dari `peatfr`.
2. Dataset hanya memuat indeks hari 1–192 tanpa tanggal kalender absolut dan belum mencakup variabel angin, ketebalan gambut, tutupan lahan, atau aktivitas manusia.
3. **Purwarupa akademik — bukan alat peringatan dini kebakaran resmi.**

---

## 3. Cara Menjalankan Secara Lokal

```bash
git clone [ISI_URL_GITHUB_SETELAH_PUSH]
cd peringatan-gambut-sabangau
npm install
npm run dev

## 4. Tangkapan Layar

### Kalender Panas Risiko (Desktop)
![Kalender Panas Risiko](public/screenshots/01-heatmap-desktop.png)

### Grafik Deret Waktu & Perbandingan Imputasi (W1–W2)
![Grafik Imputasi](public/screenshots/02-imputasi-grafik.png)

### Uji Akurasi RMSE/MAPE & Proyeksi h=4 (W3–W4)
![Evaluasi dan Proyeksi](public/screenshots/03-evaluasi-proyeksi.png)

### Tampilan Responsif Ponsel
![Tampilan Mobile](public/screenshots/04-mobile-view.png)
