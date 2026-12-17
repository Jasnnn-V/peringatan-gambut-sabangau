import Papa from 'papaparse';

export const VARIABLES = [
  { key: 'waterTable', label: 'Muka Air Tanah (WT)', shortLabel: 'Muka Air', unit: 'm', csvCol: 'Water Table' },
  { key: 'soilMoisture', label: 'Kelembapan Tanah (SM)', shortLabel: 'Kelembapan', unit: '%', csvCol: 'Soil Moisture' },
  { key: 'temperature', label: 'Suhu Permukaan (Temp)', shortLabel: 'Suhu', unit: '°C', csvCol: 'Temperature' },
  { key: 'rainfall', label: 'Curah Hujan (Rf)', shortLabel: 'Curah Hujan', unit: 'mm/hari*', csvCol: 'Rainfall' },
];

export const RISK_LEVELS = {
  Rendah: {
    label: 'Rendah',
    range: '0 – 35',
    bg: 'bg-emerald-500',
    softBg: 'bg-emerald-50',
    border: 'border-emerald-300',
    text: 'text-emerald-800',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    hex: '#10b981',
    action:
      'Pemantauan rutin harian sensor dan pencatatan kondisi sekat kanal tetap dijaga normal.',
  },
  Sedang: {
    label: 'Sedang',
    range: '36 – 60',
    bg: 'bg-amber-400',
    softBg: 'bg-amber-50',
    border: 'border-amber-300',
    text: 'text-amber-900',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    hex: '#f59e0b',
    action:
      'Tingkatkan patroli lapangan berkala, periksa kebocoran sekat kanal, dan siapkan peralatan pompa dasar.',
  },
  Tinggi: {
    label: 'Tinggi',
    range: '61 – 80',
    bg: 'bg-orange-500',
    softBg: 'bg-orange-50',
    border: 'border-orange-300',
    text: 'text-orange-900',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
    hex: '#f97316',
    action:
      'Aktifkan siaga patroli terpadu harian, lakukan pembasahan gambut (rewetting) prioritas, dan larang segala aktivitas pembakaran.',
  },
  Ekstrem: {
    label: 'Ekstrem',
    range: '81 – 100',
    bg: 'bg-red-600',
    softBg: 'bg-red-50',
    border: 'border-red-300',
    text: 'text-red-900',
    badge: 'bg-red-100 text-red-900 border-red-300',
    hex: '#dc2626',
    action:
      'Status tanggap darurat pencegahan: siagakan regu pemadam 24 jam, operasionalkan pompa air/sumur bor, dan koordinasi intensif dengan BPBD/Manggala Agni.',
  },
};

export const RISK_RULES_TABLE = [
  {
    parameter: 'Muka Air Tanah (WT) — Acuan Ambang PP No. 57/2016 (-0,40 m)',
    maxPoints: 50,
    tiers: [
      'WT ≥ -0,40 m → 0 poin (memenuhi ambang regulasi)',
      '-0,60 m ≤ WT < -0,40 m → 15 poin (melampaui ambang kritis ringan)',
      '-0,80 m ≤ WT < -0,60 m → 30 poin (defisit muka air sedang)',
      '-1,00 m ≤ WT < -0,80 m → 40 poin (defisit muka air dalam)',
      'WT < -1,00 m → 50 poin (sangat kritis > 1 meter)',
    ],
  },
  {
    parameter: 'Kelembapan Tanah (SM)',
    maxPoints: 30,
    tiers: [
      'SM ≥ 55% → 5 poin (relatif lembap)',
      '48% ≤ SM < 55% → 15 poin (mulai mengering)',
      '35% ≤ SM < 48% → 22 poin (kering)',
      'SM < 35% → 30 poin (sangat kering, mudah terbakar)',
    ],
  },
  {
    parameter: 'Curah Hujan Harian (Rf)',
    maxPoints: 10,
    tiers: [
      'Rf ≥ 0,01 → 0 poin (terdapat hujan pembasah)',
      '0 < Rf < 0,01 → 5 poin (hujan sangat tipis)',
      'Rf = 0 → 10 poin (tanpa hujan)',
    ],
  },
  {
    parameter: 'Suhu Permukaan (Temp)',
    maxPoints: 10,
    tiers: [
      'Temp < 32,0 °C → 0 poin',
      '32,0 °C ≤ Temp < 34,5 °C → 5 poin',
      'Temp ≥ 34,5 °C → 10 poin (panas tinggi)',
    ],
  },
];

/**
 * Mengonversi nilai angka CSV bertanda koma (misal "-0,4335") menjadi Number atau null jika kosong.
 */
function parseDecimal(val) {
  if (val === null || val === undefined) return null;
  const cleaned = String(val).trim();
  if (cleaned === '' || cleaned.toLowerCase() === 'na' || cleaned.toLowerCase() === 'nan') {
    return null;
  }
  const num = Number(cleaned.replace(',', '.'));
  return Number.isFinite(num) ? num : null;
}

/**
 * Membaca teks CSV dataset Sabangau dan menghasilkan array objek harian terurut.
 */
export function parseSabangauCSV(csvText) {
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });

  const rows = [];
  for (const row of parsed.data) {
    const dayRaw = row['day-'] ?? row['day'] ?? row['Day'] ?? row['Hari'];
    const day = parseDecimal(dayRaw);
    if (day === null) continue;

    rows.push({
      day: Math.round(day),
      temperature: parseDecimal(row['Temperature']),
      waterTable: parseDecimal(row['Water Table']),
      soilMoisture: parseDecimal(row['Soil Moisture']),
      rainfall: parseDecimal(row['Rainfall']),
    });
  }

  return rows.sort((a, b) => a.day - b.day);
}

/**
 * Metode 1 (Wajib - W2): Interpolasi Linier
 */
export function linearImpute(arr) {
  const res = [...arr];
  const n = res.length;

  for (let i = 0; i < n; i++) {
    if (res[i] === null || Number.isNaN(res[i])) {
      let l = i - 1;
      while (l >= 0 && (res[l] === null || Number.isNaN(res[l]))) l--;
      let r = i + 1;
      while (r < n && (res[r] === null || Number.isNaN(res[r]))) r++;

      if (l >= 0 && r < n) {
        res[i] = res[l] + ((res[r] - res[l]) * (i - l)) / (r - l);
      } else if (l >= 0) {
        res[i] = res[l];
      } else if (r < n) {
        res[i] = res[r];
      } else {
        res[i] = 0;
      }
    }
  }
  return res;
}

/**
 * Metode 2 (Pilihan - W2): k-Nearest Neighbors berbasis jarak waktu (k=4, bobot 1/jarak)
 */
export function knnImpute(arr, k = 4) {
  const known = [];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== null && !Number.isNaN(arr[i])) {
      known.push({ idx: i, val: arr[i] });
    }
  }
  if (known.length === 0) return arr.map(() => 0);

  return arr.map((val, i) => {
    if (val !== null && !Number.isNaN(val)) return val;
    const neighbors = known
      .map((item) => ({ dist: Math.abs(i - item.idx), val: item.val }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, k);

    let weightSum = 0;
    let weightedVal = 0;
    for (const nb of neighbors) {
      const w = 1 / Math.max(nb.dist, 1e-6);
      weightSum += w;
      weightedVal += w * nb.val;
    }
    return weightedVal / weightSum;
  });
}

/**
 * Metode 3 (Tambahan Pembanding - W2): Rata-rata Bergerak (Moving Average, jendela 5 hari)
 */
export function movingAverageImpute(arr, windowSize = 5) {
  const n = arr.length;
  const baseRadius = Math.floor(windowSize / 2);

  return arr.map((val, i) => {
    if (val !== null && !Number.isNaN(val)) return val;
    let radius = baseRadius;
    let vals = [];

    while (vals.length === 0 && radius < n) {
      for (let j = Math.max(0, i - radius); j <= Math.min(n - 1, i + radius); j++) {
        if (j !== i && arr[j] !== null && !Number.isNaN(arr[j])) {
          vals.push(arr[j]);
        }
      }
      radius++;
    }
    if (vals.length === 0) return 0;
    return vals.reduce((acc, v) => acc + v, 0) / vals.length;
  });
}

export const IMPUTATION_METHODS = [
  {
    id: 'linear',
    name: 'Interpolasi Linier',
    shortName: 'Linier',
    fn: linearImpute,
    description:
      'Menghubungkan titik valid sebelum dan sesudah celah dengan garis lurus proporsional terhadap jarak hari.',
  },
  {
    id: 'knn',
    name: 'k-NN Berbasis Waktu (k=4)',
    shortName: 'k-NN (k=4)',
    fn: (arr) => knnImpute(arr, 4),
    description:
      'Mengestimasi nilai hilang dari rata-rata berbobot kebalikan jarak (1/d) terhadap 4 pengamatan terdekat yang diketahui.',
  },
  {
    id: 'ma',
    name: 'Rata-rata Bergerak (w=5)',
    shortName: 'Moving Avg (w=5)',
    fn: (arr) => movingAverageImpute(arr, 5),
    description:
      'Mengisi nilai kosong menggunakan rata-rata titik valid dalam jendela lokal simetris 5 hari di sekitarnya.',
  },
];

/**
 * Generator angka acak deterministik (Mulberry32) agar hasil evaluasi 10% dapat direproduksi di laporan.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Evaluasi Imputasi (W3): Menyembunyikan acak 10% data diketahui, lalu menghitung RMSE & MAPE tiap metode.
 */
export function evaluateImputation(rawValues, seed = 42, maskRatio = 0.1) {
  const knownIndices = [];
  for (let i = 0; i < rawValues.length; i++) {
    if (rawValues[i] !== null && !Number.isNaN(rawValues[i])) {
      knownIndices.push(i);
    }
  }

  const rand = mulberry32(seed);
  const shuffled = [...knownIndices];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const maskCount = Math.max(1, Math.round(knownIndices.length * maskRatio));
  const maskedIndices = shuffled.slice(0, maskCount).sort((a, b) => a - b);

  const maskedSeries = [...rawValues];
  for (const idx of maskedIndices) {
    maskedSeries[idx] = null;
  }

  const results = IMPUTATION_METHODS.map((method) => {
    const imputed = method.fn(maskedSeries);
    let sqErrSum = 0;
    let apeSum = 0;
    let mapeCount = 0;

    for (const idx of maskedIndices) {
      const actual = rawValues[idx];
      const pred = imputed[idx];
      const err = actual - pred;
      sqErrSum += err * err;

      if (Math.abs(actual) > 1e-9) {
        apeSum += Math.abs(err / actual);
        mapeCount++;
      }
    }

    const rmse = Math.sqrt(sqErrSum / maskedIndices.length);
    const mape = mapeCount > 0 ? (apeSum / mapeCount) * 100 : null;

    return {
      id: method.id,
      name: method.name,
      shortName: method.shortName,
      rmse,
      mape,
      sampleCount: maskedIndices.length,
    };
  });

  const sortedByRmse = [...results].sort((a, b) => a.rmse - b.rmse);
  const bestMethodId = sortedByRmse[0]?.id || 'linear';

  return {
    seed,
    maskCount: maskedIndices.length,
    totalKnown: knownIndices.length,
    maskedDays: maskedIndices.map((idx) => idx + 1),
    results,
    bestMethodId,
  };
}

/**
 * Proyeksi Sederhana (W4): Regresi Linier OLS dari N titik terakhir untuk h=4 langkah ke depan.
 */
export function forecastLinearRegression(imputedValues, steps = 4, windowN = 14) {
  const nTotal = imputedValues.length;
  const n = Math.min(windowN, nTotal);
  const startIdx = nTotal - n;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    const x = startIdx + i + 1; // nomor hari 1-based
    const y = imputedValues[startIdx + i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }

  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;

  const forecasts = [];
  for (let h = 1; h <= steps; h++) {
    const day = nTotal + h;
    const predictedWT = intercept + slope * day;
    forecasts.push({
      step: h,
      day,
      waterTable: predictedWT,
    });
  }

  return {
    windowN: n,
    slope,
    intercept,
    trendLabel:
      slope < -0.0005
        ? 'Menurun (semakin kering)'
        : slope > 0.0005
          ? 'Meningkat (membaik/membasah)'
          : 'Relatif stabil',
    forecasts,
  };
}

/**
 * Klasifikasi Risiko 4 Kelas (W5) berbasis ambang PP No. 57/2016 (-0,40 m) + SM + Rf + Temp.
 */
export function classifyPeatRisk({ waterTable, soilMoisture, rainfall, temperature }) {
  let wtScore = 0;
  if (waterTable >= -0.4) wtScore = 0;
  else if (waterTable >= -0.6) wtScore = 15;
  else if (waterTable >= -0.8) wtScore = 30;
  else if (waterTable >= -1.0) wtScore = 40;
  else wtScore = 50;

  let smScore = 5;
  if (soilMoisture >= 55) smScore = 5;
  else if (soilMoisture >= 48) smScore = 15;
  else if (soilMoisture >= 35) smScore = 22;
  else smScore = 30;

  let rfScore = 10;
  if (rainfall >= 0.01) rfScore = 0;
  else if (rainfall > 0) rfScore = 5;
  else rfScore = 10;

  let tempScore = 5;
  if (temperature < 32) tempScore = 0;
  else if (temperature < 34.5) tempScore = 5;
  else tempScore = 10;

  const totalScore = wtScore + smScore + rfScore + tempScore;

  let level = 'Rendah';
  if (totalScore <= 35) level = 'Rendah';
  else if (totalScore <= 60) level = 'Sedang';
  else if (totalScore <= 80) level = 'Tinggi';
  else level = 'Ekstrem';

  return {
    totalScore,
    level,
    wtScore,
    smScore,
    rfScore,
    tempScore,
    isBelowRegulation: waterTable < -0.4,
    meta: RISK_LEVELS[level],
  };
}

/**
 * Menjalankan seluruh pipeline (Imputasi -> Klasifikasi -> Proyeksi -> Ringkasan)
 */
export function runPeatPipeline(rawRows, methodId = 'linear', forecastWindowN = 14) {
  const methodObj =
    IMPUTATION_METHODS.find((m) => m.id === methodId) || IMPUTATION_METHODS[0];

  const rawWT = rawRows.map((r) => r.waterTable);
  const rawSM = rawRows.map((r) => r.soilMoisture);
  const rawRF = rawRows.map((r) => r.rainfall);
  const rawTP = rawRows.map((r) => r.temperature);

  const impWT = methodObj.fn(rawWT);
  const impSM = methodObj.fn(rawSM);
  const impRF = methodObj.fn(rawRF);
  const impTP = methodObj.fn(rawTP);

  const processed = rawRows.map((r, i) => {
    const missingFields = [];
    if (r.waterTable === null) missingFields.push('WT');
    if (r.soilMoisture === null) missingFields.push('SM');
    if (r.rainfall === null) missingFields.push('Rf');
    if (r.temperature === null) missingFields.push('Temp');

    const risk = classifyPeatRisk({
      waterTable: impWT[i],
      soilMoisture: impSM[i],
      rainfall: impRF[i],
      temperature: impTP[i],
    });

    return {
      day: r.day,
      raw: {
        waterTable: r.waterTable,
        soilMoisture: r.soilMoisture,
        rainfall: r.rainfall,
        temperature: r.temperature,
      },
      imputed: {
        waterTable: impWT[i],
        soilMoisture: impSM[i],
        rainfall: impRF[i],
        temperature: impTP[i],
      },
      hasMissing: missingFields.length > 0,
      missingFields,
      risk,
    };
  });

  // Proyeksi h=4 untuk Water Table, lalu klasifikasikan risiko proyeksi dengan kondisi terakhir SM/Rf/Temp
  const forecast = forecastLinearRegression(impWT, 4, forecastWindowN);
  const lastRow = processed[processed.length - 1];
  const forecastWithRisk = forecast.forecasts.map((f) => {
    const risk = classifyPeatRisk({
      waterTable: f.waterTable,
      soilMoisture: lastRow.imputed.soilMoisture,
      rainfall: 0, // skenario konservatif tanpa hujan untuk kewaspadaan dini
      temperature: lastRow.imputed.temperature,
    });
    return { ...f, risk };
  });

  const counts = { Rendah: 0, Sedang: 0, Tinggi: 0, Ekstrem: 0 };
  let belowThresholdCount = 0;
  let missingDayCount = 0;

  for (const row of processed) {
    counts[row.risk.level]++;
    if (row.risk.isBelowRegulation) belowThresholdCount++;
    if (row.hasMissing) missingDayCount++;
  }

  return {
    method: methodObj,
    processed,
    forecast: {
      ...forecast,
      forecasts: forecastWithRisk,
    },
    summary: {
      totalDays: processed.length,
      counts,
      belowThresholdCount,
      belowThresholdPct: ((belowThresholdCount / processed.length) * 100).toFixed(1),
      missingDayCount,
      minWT: Math.min(...impWT),
      maxWT: Math.max(...impWT),
      avgWT: impWT.reduce((a, b) => a + b, 0) / impWT.length,
    },
  };
}

/**
 * Fitur Bonus: Membuat teks CSV hasil imputasi dan klasifikasi risiko siap unduh.
 */
export function buildExportCSV(processedRows) {
  const headers = [
    'day',
    'water_table_imputed_m',
    'soil_moisture_imputed_pct',
    'rainfall_imputed',
    'temperature_imputed_c',
    'status_data',
    'skor_risiko_0_100',
    'kelas_risiko',
    'di_bawah_ambang_min0_4m',
    'rekomendasi_tindakan',
  ];

  const lines = [headers.join(',')];
  for (const r of processedRows) {
    const rowVals = [
      r.day,
      r.imputed.waterTable.toFixed(4),
      r.imputed.soilMoisture.toFixed(2),
      r.imputed.rainfall.toFixed(5),
      r.imputed.temperature.toFixed(2),
      r.hasMissing ? `"Diimputasi (${r.missingFields.join(';')})"` : '"Asli"',
      r.risk.totalScore,
      r.risk.level,
      r.risk.isBelowRegulation ? 'Ya' : 'Tidak',
      `"${r.risk.meta.action}"`,
    ];
    lines.push(rowVals.join(','));
  }
  return lines.join('\n');
}
