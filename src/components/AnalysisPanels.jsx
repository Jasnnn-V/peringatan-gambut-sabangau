'use client';

import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Table as TableIcon,
  TrendingDown,
} from 'lucide-react';
import {
  IMPUTATION_METHODS,
  RISK_LEVELS,
  RISK_RULES_TABLE,
  VARIABLES,
  evaluateImputation,
} from '@/lib/peatEngine';

/* ===========================
   PANEL W1 & W2: GRAFIK DERET WAKTU & IMPUTASI
=========================== */
export function ImputationChartPanel({ rawRows, pipeline, onSelectMethod }) {
  const [selectedVar, setSelectedVar] = useState('waterTable');
  const [zoomGap, setZoomGap] = useState(false);

  const varMeta = VARIABLES.find((v) => v.key === selectedVar) || VARIABLES[0];

  // Siapkan data perbandingan semua metode imputasi untuk variabel terpilih
  const chartData = useMemo(() => {
    const rawArr = rawRows.map((r) => r[selectedVar]);
    const linArr = IMPUTATION_METHODS[0].fn(rawArr);
    const knnArr = IMPUTATION_METHODS[1].fn(rawArr);
    const maArr = IMPUTATION_METHODS[2].fn(rawArr);

    const all = rawRows.map((r, i) => {
      const isMissing = rawArr[i] === null;
      return {
        day: r.day,
        asli: rawArr[i],
        linear: Number(linArr[i].toFixed(5)),
        knn: Number(knnArr[i].toFixed(5)),
        ma: Number(maArr[i].toFixed(5)),
        titikHilang: isMissing
          ? Number(
              (pipeline.method.id === 'linear'
                ? linArr[i]
                : pipeline.method.id === 'knn'
                  ? knnArr[i]
                  : maArr[i]
              ).toFixed(5)
            )
          : null,
        isMissing,
      };
    });

    if (zoomGap) {
      return all.filter((d) => d.day >= 105 && d.day <= 155);
    }
    return all;
  }, [rawRows, selectedVar, zoomGap, pipeline.method.id]);

  const missingDaysForVar = useMemo(
    () => rawRows.filter((r) => r[selectedVar] === null).map((r) => r.day),
    [rawRows, selectedVar]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">
              <Activity className="h-3.5 w-3.5" /> Fitur W1 & W2 • Deret Waktu & Imputasi
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Perbandingan Data Asli vs Hasil Imputasi Sensor
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Titik merah menandai hari data hilang pada variabel{' '}
              <strong>{varMeta.label}</strong>:{' '}
              {missingDaysForVar.length > 0
                ? `Hari ${missingDaysForVar.join(', ')}`
                : 'Tidak ada data hilang'}
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {VARIABLES.map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => setSelectedVar(v.key)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedVar === v.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {v.shortLabel} ({v.unit})
              </button>
            ))}
            <button
              type="button"
              onClick={() => setZoomGap((z) => !z)}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                zoomGap
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {zoomGap ? 'Tampilkan Semua (1–192)' : 'Zoom Celah (Hari 105–155)'}
            </button>
          </div>
        </div>

        <div className="mt-5 h-[360px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 4, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11 }}
                label={{ value: 'Hari Pengamatan', position: 'insideBottom', offset: -5, fontSize: 11 }}
              />
              <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', borderColor: '#cbd5e1', fontSize: '12px' }}
                labelFormatter={(label) => `Hari ke-${label}`}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />

              {selectedVar === 'waterTable' && (
                <ReferenceLine
                  y={-0.4}
                  stroke="#dc2626"
                  strokeDasharray="6 4"
                  label={{
                    value: 'Ambang Kritis PP 57/2016 (-0,40 m)',
                    position: 'insideTopRight',
                    fill: '#dc2626',
                    fontSize: 11,
                  }}
                />
              )}

              <Line
                type="monotone"
                dataKey="linear"
                name="Imputasi Linier"
                stroke="#6366f1"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="knn"
                name="Imputasi k-NN (k=4)"
                stroke="#f59e0b"
                strokeWidth={1.8}
                strokeDasharray="2 3"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="asli"
                name="Data Asli Sensor"
                stroke="#0f172a"
                strokeWidth={2.2}
                dot={false}
                connectNulls={false}
              />
              <Scatter
                dataKey="titikHilang"
                name={`Titik Diimputasi (${pipeline.method.shortName})`}
                fill="#dc2626"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Ringkasan Nilai Hasil Imputasi pada Hari Hilang */}
        {missingDaysForVar.length > 0 && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Detail Nilai Imputasi pada Hari Kosong ({varMeta.label})
            </h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4">Hari</th>
                    <th className="py-2 pr-4">Data Asli</th>
                    <th className="py-2 pr-4">Interpolasi Linier</th>
                    <th className="py-2 pr-4">k-NN (k=4)</th>
                    <th className="py-2 pr-4">Moving Avg (w=5)</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData
                    .filter((d) => d.isMissing)
                    .map((d) => (
                      <tr key={d.day} className="border-b border-slate-200/60">
                        <td className="py-2 pr-4 font-bold text-slate-900">Hari {d.day}</td>
                        <td className="py-2 pr-4 font-semibold text-red-600">Kosong (NaN)</td>
                        <td className="py-2 pr-4 font-mono">{d.linear.toFixed(4)} {varMeta.unit}</td>
                        <td className="py-2 pr-4 font-mono">{d.knn.toFixed(4)} {varMeta.unit}</td>
                        <td className="py-2 pr-4 font-mono">{d.ma.toFixed(4)} {varMeta.unit}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pilihan Metode Aktif */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {IMPUTATION_METHODS.map((m) => {
            const active = pipeline.method.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMethod(m.id)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{m.name}</span>
                  {active && (
                    <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                      Aktif
                    </span>
                  )}
                </div>
                <p className={`mt-1 text-xs ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                  {m.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ===========================
   PANEL W3 & W4: EVALUASI IMPUTASI (RMSE/MAPE) & PROYEKSI h=4
=========================== */
export function EvaluationAndForecastPanel({
  rawRows,
  pipeline,
  forecastWindowN,
  onChangeForecastWindow,
}) {
  const [evalVar, setEvalVar] = useState('waterTable');
  const [seed, setSeed] = useState(42);

  const varMeta = VARIABLES.find((v) => v.key === evalVar) || VARIABLES[0];

  const evalResult = useMemo(() => {
    const rawValues = rawRows.map((r) => r[evalVar]);
    return evaluateImputation(rawValues, seed, 0.1);
  }, [rawRows, evalVar, seed]);

  const bestMethod = evalResult.results.find((r) => r.id === evalResult.bestMethodId);

  // Data grafik proyeksi: 30 hari terakhir + 4 hari proyeksi
  const forecastChartData = useMemo(() => {
    const recent = pipeline.processed.slice(-30).map((r) => ({
      day: r.day,
      observasi: Number(r.imputed.waterTable.toFixed(4)),
      proyeksi: null,
    }));

    const lastObserved = recent[recent.length - 1];
    const projectedPoints = pipeline.forecast.forecasts.map((f) => ({
      day: f.day,
      observasi: null,
      proyeksi: Number(f.waterTable.toFixed(4)),
    }));

    // Sambungkan garis proyeksi dari hari terakhir observasi
    if (lastObserved) {
      recent[recent.length - 1] = {
        ...lastObserved,
        proyeksi: lastObserved.observasi,
      };
    }

    return [...recent, ...projectedPoints];
  }, [pipeline]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* W3: Evaluasi Imputasi */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-900">
              <BarChart3 className="h-3.5 w-3.5" /> Fitur W3 • Evaluasi Imputasi (Masking 10%)
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Uji Akurasi RMSE & MAPE ({varMeta.label})
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Menyembunyikan secara acak <strong>{evalResult.maskCount} titik</strong> (10% dari{' '}
              {evalResult.totalKnown} data diketahui, seed={seed}) lalu membandingkan galat hasil imputasi.
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 7)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Acak Ulang 10%
            </button>
            {seed !== 42 && (
              <button
                type="button"
                onClick={() => setSeed(42)}
                className="cursor-pointer rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Reset Seed 42
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {VARIABLES.map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => setEvalVar(v.key)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold ${
                evalVar === v.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {v.shortLabel}
            </button>
          ))}
        </div>

        {/* Badge Metode Terbaik */}
        {bestMethod && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <strong>Metode Terbaik: {bestMethod.name}</strong> — RMSE terendah sebesar{' '}
              <strong>
                {bestMethod.rmse.toFixed(5)} {varMeta.unit}
              </strong>
              {bestMethod.mape !== null && (
                <>
                  {' '}
                  (MAPE: <strong>{bestMethod.mape.toFixed(2)}%</strong>)
                </>
              )}
              .
            </div>
          </div>
        )}

        {/* Tabel Perbandingan */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Metode Imputasi</th>
                <th className="py-2 pr-3">RMSE ({varMeta.unit})</th>
                <th className="py-2 pr-3">MAPE (%)</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {evalResult.results.map((r) => {
                const isBest = r.id === evalResult.bestMethodId;
                return (
                  <tr
                    key={r.id}
                    className={`border-b border-slate-100 ${isBest ? 'bg-emerald-50/50 font-semibold' : ''}`}
                  >
                    <td className="py-2.5 pr-3 text-slate-900">{r.name}</td>
                    <td className="py-2.5 pr-3 font-mono">{r.rmse.toFixed(5)}</td>
                    <td className="py-2.5 pr-3 font-mono">
                      {r.mape !== null ? `${r.mape.toFixed(2)}%` : 'N/A (nilai 0)'}
                    </td>
                    <td className="py-2.5">
                      {isBest ? (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Terbaik
                        </span>
                      ) : (
                        <span className="text-slate-400">Pembanding</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Grafik Batang RMSE */}
        <div className="mt-4 h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={evalResult.results} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="shortName" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(val) => [`${Number(val).toFixed(5)} ${varMeta.unit}`, 'RMSE']}
                contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
              />
              <Bar dataKey="rmse" name="RMSE" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="mt-2 text-[11px] text-slate-500">
          Hari yang disembunyikan pada uji ini: {evalResult.maskedDays.join(', ')}.
        </p>
      </div>

      {/* W4: Proyeksi Muka Air Tanah h=4 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-900">
              <TrendingDown className="h-3.5 w-3.5" /> Fitur W4 • Proyeksi 4 Langkah (h = 4)
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Proyeksi Muka Air Tanah Hari 193–196
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Metode: <strong>Regresi Linier OLS</strong> dari {forecastWindowN} pengamatan terakhir (slope:{' '}
              <span className="font-mono">{pipeline.forecast.slope.toFixed(5)} m/hari</span>).
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[7, 14, 30].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChangeForecastWindow(n)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  forecastWindowN === n
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                N={n}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecastChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip
                labelFormatter={(l) => `Hari ke-${l}`}
                contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <ReferenceLine y={-0.4} stroke="#dc2626" strokeDasharray="5 4" />
              <Line
                type="monotone"
                dataKey="observasi"
                name="Observasi Terakhir (m)"
                stroke="#0f172a"
                strokeWidth={2.2}
                dot={{ r: 2 }}
              />
              <Line
                type="monotone"
                dataKey="proyeksi"
                name="Proyeksi h=4 (m)"
                stroke="#ea580c"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                dot={{ r: 4, fill: '#ea580c' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Kartu 4 Langkah Proyeksi */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {pipeline.forecast.forecasts.map((f) => (
            <div key={f.day} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                Hari {f.day} (H+{f.step})
              </p>
              <p className="mt-1 font-mono text-sm font-extrabold text-slate-900">
                {f.waterTable.toFixed(4)} m
              </p>
              <span
                className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${f.risk.meta.bg}`}
              >
                {f.risk.level} ({f.risk.totalScore})
              </span>
            </div>
          ))}
        </div>

        {/* Alasan Pemilihan Metode (Wajib W4) */}
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950">
          <strong>Alasan Pemilihan Metode:</strong> Regresi linier pada jendela{' '}
          <em>N = {forecastWindowN} hari terakhir</em> dipilih karena mampu menangkap kecenderungan
          (<em>local trend</em>) penurunan atau kenaikan muka air tanah secara langsung sebagaimana
          dibahas dalam Bab III.H modul Syam&apos;ani (2025), ringan dijalankan di browser, dan mudah
          ditafsirkan oleh pengelola lapangan dibandingkan model kotak-hitam seperti LSTM/GRU untuk
          proyeksi jangka sangat pendek (<em>h = 4</em>).
        </div>
      </div>
    </div>
  );
}

/* ===========================
   PANEL W5: TRANSPARANSI ATURAN KLASIFIKASI RISIKO
=========================== */
export function RiskRulesPanel() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-900">
        <ShieldAlert className="h-3.5 w-3.5" /> Fitur W5 • Aturan Klasifikasi Risiko Transparan
      </span>
      <h2 className="mt-2 text-xl font-bold text-slate-900">
        Skoring Kerentanan Kebakaran Gambut (Skala 0–100)
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Seluruh data muka air tanah di Sabangau pada periode ini berada di bawah ambang regulasi PP
        No. 57 Tahun 2016 (<strong>-0,40 m</strong>). Oleh karena itu, sistem mengombinasikan
        kedalaman muka air tanah terhadap ambang -0,40 m bersama kelembapan tanah, curah hujan, dan
        suhu permukaan agar tingkat kegawatan harian tetap terbedakan menjadi empat kelas operasional.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {RISK_RULES_TABLE.map((rule) => (
          <div
            key={rule.parameter}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">{rule.parameter}</h3>
              <span className="shrink-0 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                Maks {rule.maxPoints} poin
              </span>
            </div>
            <ul className="mt-2.5 space-y-1 text-xs text-slate-700">
              {rule.tiers.map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* 4 Kelas Risiko & Rekomendasi Tindakan */}
      <h3 className="mt-6 text-sm font-bold text-slate-900">
        Ambang Skor 4 Kelas Risiko & Rekomendasi Tindakan
      </h3>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.values(RISK_LEVELS).map((lvl) => (
          <div
            key={lvl.label}
            className={`rounded-xl border p-4 ${lvl.border} ${lvl.softBg}`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-sm font-extrabold ${lvl.text}`}>{lvl.label}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold text-white ${lvl.bg}`}>
                Skor {lvl.range}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">{lvl.action}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===========================
   PANEL W1 (TABEL): TABEL DATA 192 HARI
=========================== */
export function DataTablePanel({ pipeline }) {
  const [filterMode, setFilterMode] = useState('ALL');
  const [searchDay, setSearchDay] = useState('');

  const filtered = useMemo(() => {
    return pipeline.processed.filter((r) => {
      if (searchDay.trim() !== '' && !String(r.day).includes(searchDay.trim())) {
        return false;
      }
      if (filterMode === 'MISSING') return r.hasMissing;
      if (filterMode === 'EXTREME') return r.risk.level === 'Ekstrem';
      if (filterMode === 'HIGH') return r.risk.level === 'Tinggi';
      return true;
    });
  }, [pipeline.processed, filterMode, searchDay]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            <TableIcon className="h-3.5 w-3.5" /> Fitur W1 • Tabel Dataset Lengkap
          </span>
          <h2 className="mt-1.5 text-lg font-bold text-slate-900">
            Data Sensor Harian & Status Risiko ({filtered.length} dari {pipeline.processed.length} hari)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={searchDay}
            onChange={(e) => setSearchDay(e.target.value)}
            placeholder="Cari hari (mis. 114)..."
            className="w-40 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
          />
          {[
            { id: 'ALL', label: 'Semua' },
            { id: 'MISSING', label: 'Data Hilang' },
            { id: 'EXTREME', label: 'Ekstrem' },
            { id: 'HIGH', label: 'Tinggi' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                filterMode === f.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 max-h-[420px] overflow-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-slate-100 text-slate-700">
            <tr>
              <th className="px-3 py-2.5">Hari</th>
              <th className="px-3 py-2.5">Muka Air (m)</th>
              <th className="px-3 py-2.5">Kelembapan (%)</th>
              <th className="px-3 py-2.5">Suhu (°C)</th>
              <th className="px-3 py-2.5">Hujan</th>
              <th className="px-3 py-2.5">Status Data</th>
              <th className="px-3 py-2.5">Skor</th>
              <th className="px-3 py-2.5">Kelas Risiko</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr
                key={r.day}
                className={r.hasMissing ? 'bg-indigo-50/70' : 'hover:bg-slate-50'}
              >
                <td className="px-3 py-2 font-bold text-slate-900">Hari {r.day}</td>
                <td className="px-3 py-2 font-mono">
                  {r.imputed.waterTable.toFixed(4)}
                  {r.raw.waterTable === null && (
                    <span className="ml-1 rounded bg-indigo-200 px-1 text-[10px] font-bold text-indigo-900">
                      IMP
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 font-mono">
                  {r.imputed.soilMoisture.toFixed(2)}
                  {r.raw.soilMoisture === null && (
                    <span className="ml-1 rounded bg-indigo-200 px-1 text-[10px] font-bold text-indigo-900">
                      IMP
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 font-mono">
                  {r.imputed.temperature.toFixed(1)}
                  {r.raw.temperature === null && (
                    <span className="ml-1 rounded bg-indigo-200 px-1 text-[10px] font-bold text-indigo-900">
                      IMP
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 font-mono">
                  {r.imputed.rainfall.toFixed(4)}
                  {r.raw.rainfall === null && (
                    <span className="ml-1 rounded bg-indigo-200 px-1 text-[10px] font-bold text-indigo-900">
                      IMP
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {r.hasMissing ? (
                    <span className="font-semibold text-indigo-700">
                      Diimputasi ({r.missingFields.join(', ')})
                    </span>
                  ) : (
                    <span className="text-slate-500">Asli</span>
                  )}
                </td>
                <td className="px-3 py-2 font-bold">{r.risk.totalScore}</td>
                <td className="px-3 py-2">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${r.risk.meta.bg}`}
                  >
                    {r.risk.level}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ===========================
   PANEL W6: METODOLOGI, KETERBATASAN & SITASI (> 150 KATA)
=========================== */
export function MethodologyPanel() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
        <BookOpen className="h-3.5 w-3.5" /> Fitur W6 • Metodologi, Asumsi & Keterbatasan
      </span>
      <h2 className="mt-2 text-xl font-bold text-slate-900">
        Dokumentasi Keilmuan & Pernyataan Keterbatasan Sistem
      </h2>

      {/* Peringatan Disclaimer */}
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        <div>
          <strong>Pernyataan Penting (Bukan Alat Peringatan Dini Resmi):</strong> Aplikasi web ini
          dibangun sebagai purwarupa akademik untuk Ujian Akhir Semester mata kuliah Sistem Informasi
          Kehutanan di Program Studi Teknologi Rekayasa Perangkat Lunak, Politeknik Pertanian Negeri
          Samarinda. Sistem ini <strong>bukan alat peringatan dini kebakaran resmi</strong> dan
          tidak boleh dijadikan satu-satunya rujukan operasional menggantikan sistem resmi
          instansi berwenang seperti BMKG, KLHK/BRGM, BPBD, maupun Manggala Agni.
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 text-sm leading-relaxed text-slate-700 md:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900">1. Sumber Data & Alur Keilmuan</h3>
          <p>
            Aplikasi mengolah dataset pengamatan harian sensor lahan gambut{' '}
            <strong>Sabangau, Kalimantan Tengah</strong> yang terdiri atas 192 hari observasi
            (<code>sabangau_sample.csv</code>) dengan empat variabel biofisik utama: muka air tanah
            (<em>Water Table</em>, meter), kelembapan tanah (<em>Soil Moisture</em>, %), curah hujan
            (<em>Rainfall</em>), dan suhu permukaan (<em>Temperature</em>, °C). Pada data asli
            terdapat kekosongan sensor alami pada Hari 114–116 (WT, SM, Rf) dan Hari 145 (Temp).
          </p>
          <p>
            Alur pemrosesan mengadaptasi tiga tahap keilmuan paket R <strong>peatfr</strong>{' '}
            (Mahdiyasa et al., 2025; Taufik et al., 2022) dan konsep pengolahan deret waktu pada
            modul <strong>Syam&apos;ani (2025)</strong>: (1) pembersihan serta imputasi celah data
            menggunakan Interpolasi Linier, k-NN berbasis jarak waktu (<em>k = 4</em>), dan Rata-rata
            Bergerak (<em>w = 5</em>); (2) validasi akurasi imputasi dengan metode <em>random masking</em>{' '}
            10% menggunakan metrik RMSE dan MAPE (Bab III.D &amp; III.H); serta (3) proyeksi
            kecenderungan linier muka air tanah untuk <em>h = 4</em> langkah ke depan dan pemetaan risiko ke
            dalam tampilan utama <strong>Kalender Panas Risiko</strong>.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900">2. Asumsi & Keterbatasan</h3>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Penyederhanaan Model Peramalan &amp; Indeks:</strong> Proyeksi menggunakan
              regresi linier lokal dari <em>N</em> hari terakhir dan indeks risiko 0–100 berbasis
              aturan transparan, bukan model penuh ARIMA/LSTM/GRU maupun kalkulasi PFVI lengkap pada
              ekosistem <code>peatfr-web</code>.
            </li>
            <li>
              <strong>Penyesuaian Ambang Lahan Basah:</strong> Seluruh observasi muka air tanah pada
              sampel Sabangau sudah berada di bawah ambang kritis PP No. 57 Tahun 2016 (-0,40 m).
              Sesuai catatan penyesuaian kelas untuk lahan basah (Syam&apos;ani, 2025, Bab III.D),
              klasifikasi menggabungkan tingkat defisit muka air dengan kelembapan tanah, hujan, dan
              suhu agar variasi risiko harian dapat diidentifikasi pengelola.
            </li>
            <li>
              <strong>Ketiadaan Tanggal Absolut &amp; Faktor Eksternal:</strong> Dataset hanya
              mencantumkan indeks hari ke-1 sampai ke-192 tanpa tanggal kalender absolut, serta belum
              memasukkan faktor kecepatan angin, ketebalan gambut, sumber api antropogenik, maupun
              data spasial sekat kanal.
            </li>
          </ul>
        </div>
      </div>

      {/* Daftar Pustaka */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
        <h3 className="font-bold uppercase tracking-wide text-slate-900">
          Rujukan Keilmuan, Regulasi & Pustaka Teknis
        </h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            Mahdiyasa, A. W., et al. (2025). <em>Peat fire risk modeling framework (peatfr)</em>.
            Ecological Informatics. DOI: 10.1016/j.ecoinf.2025.103532. Repositori:{' '}
            <code>github.com/mellygsIn/peatfr</code>.
          </li>
          <li>
            Taufik, M., et al. (2022). <em>Agricultural and Forest Meteorology</em> — kerangka
            hidrologi dan kerentanan kebakaran lahan gambut tropis.
          </li>
          <li>
            Syam&apos;ani (2025).{' '}
            <em>
              Pemrosesan Citra Penginderaan Jauh Berbasis Python dan Google Earth Engine, Vol. 1:
              Fundamentals
            </em>
            . Banjarmasin: ULM Press (Bab II.E–F, Bab III.D, Bab III.H, Bab III.J).
          </li>
          <li>
            Peraturan Pemerintah Republik Indonesia Nomor 57 Tahun 2016 tentang Perubahan atas PP No.
            71 Tahun 2014 tentang Perlindungan dan Pengelolaan Ekosistem Gambut (ambang muka air
            tanah kritis -0,40 m).
          </li>
          <li>
            Pustaka perangkat lunak sisi klien: Next.js, React, Tailwind CSS, PapaParse, Recharts,
            dan Lucide React (seluruh logika dan antarmuka ditulis mandiri tanpa menyalin kode
            <code>peatfr-web</code> maupun <code>pfrsim</code>).
          </li>
        </ul>
      </div>
    </div>
  );
}
