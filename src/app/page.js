'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Download,
  Flame,
  RotateCcw,
  Upload,
} from 'lucide-react';
import RiskHeatmap from '@/components/RiskHeatmap';
import {
  DataTablePanel,
  EvaluationAndForecastPanel,
  ImputationChartPanel,
  MethodologyPanel,
  RiskRulesPanel,
} from '@/components/AnalysisPanels';
import {
  IMPUTATION_METHODS,
  buildExportCSV,
  parseSabangauCSV,
  runPeatPipeline,
} from '@/lib/peatEngine';

const TABS = [
  { id: 'heatmap', label: 'Kalender Panas Risiko' },
  { id: 'charts', label: 'Grafik & Imputasi (W1–W2)' },
  { id: 'eval', label: 'Evaluasi & Proyeksi (W3–W4)' },
  { id: 'rules', label: 'Aturan Risiko (W5)' },
  { id: 'table', label: 'Tabel Data (W1)' },
  { id: 'methodology', label: 'Metodologi (W6)' },
];

export default function HomePage() {
  const [rawRows, setRawRows] = useState([]);
  const [datasetName, setDatasetName] = useState('sabangau_sample.csv (Default)');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [methodId, setMethodId] = useState('linear');
  const [forecastWindowN, setForecastWindowN] = useState(14);
  const [activeTab, setActiveTab] = useState('heatmap');
  const fileInputRef = useRef(null);

  const loadDefaultDataset = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/data/sabangau_sample.csv');
      if (!res.ok) throw new Error('File /data/sabangau_sample.csv tidak ditemukan.');
      const text = await res.text();
      const parsed = parseSabangauCSV(text);
      if (parsed.length === 0) throw new Error('Dataset CSV kosong atau format kolom tidak sesuai.');
      setRawRows(parsed);
      setDatasetName('sabangau_sample.csv (Sabangau, Kalteng)');
    } catch (err) {
      setError(err.message || 'Gagal memuat dataset.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDefaultDataset();
  }, []);

  const pipeline = useMemo(() => {
    if (!rawRows.length) return null;
    return runPeatPipeline(rawRows, methodId, forecastWindowN);
  }, [rawRows, methodId, forecastWindowN]);

  // Fitur Bonus: Unggah CSV sendiri
  const handleUploadCSV = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = parseSabangauCSV(String(ev.target?.result || ''));
        if (parsed.length < 5) {
          setError('File CSV minimal harus memiliki 5 baris dengan kolom day-, Temperature, Water Table, Soil Moisture, Rainfall.');
          return;
        }
        setError('');
        setRawRows(parsed);
        setDatasetName(`${file.name} (Unggahan Pengguna)`);
      } catch {
        setError('Gagal membaca file CSV yang diunggah.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Fitur Bonus: Ekspor hasil imputasi & risiko ke CSV
  const handleExportCSV = () => {
    if (!pipeline) return;
    const csvContent = buildExportCSV(pipeline.processed);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hasil-risiko-gambut-${methodId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Header Utama */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-red-600 text-white shadow-sm">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                Peringatan Dini Kebakaran Gambut Sabangau
              </h1>
              <p className="text-xs text-slate-500">
                Kalender Panas Risiko (Digit 5) • Dataset: <span className="font-medium text-slate-700">{datasetName}</span>
              </p>
            </div>
          </div>

          {/* Kontrol Cepat + Bonus Upload/Export */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-slate-600">Imputasi:</span>
              <select
                value={methodId}
                onChange={(e) => setMethodId(e.target.value)}
                className="cursor-pointer bg-transparent font-bold text-slate-900 focus:outline-none"
              >
                {IMPUTATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.shortName}
                  </option>
                ))}
              </select>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleUploadCSV}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" /> Unggah CSV
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={!pipeline}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> Ekspor CSV
            </button>

            {datasetName.includes('Unggahan') && (
              <button
                type="button"
                onClick={loadDefaultDataset}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Sabangau
              </button>
            )}
          </div>
        </div>

        {/* Navigasi Tab */}
        <div className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6">
          <nav className="flex gap-1 border-t border-slate-100 py-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-7xl space-y-6 px-4 sm:px-6">
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-medium text-slate-600">
            Memuat dataset sensor lahan gambut Sabangau...
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {!loading && pipeline && (
          <>
            {/* Ringkasan KPI Pengelola */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Total Pengamatan</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {pipeline.summary.totalDays} Hari
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {pipeline.summary.missingDayCount} hari memiliki celah sensor
                </p>
              </div>

              <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 shadow-xs">
                <p className="text-xs font-semibold text-red-700">Hari Risiko Ekstrem</p>
                <p className="mt-1 text-2xl font-extrabold text-red-700">
                  {pipeline.summary.counts.Ekstrem} Hari
                </p>
                <p className="mt-0.5 text-[11px] text-red-700/80">
                  + {pipeline.summary.counts.Tinggi} hari kelas Tinggi
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-xs">
                <p className="text-xs font-semibold text-amber-800">Di Bawah Ambang -0,40 m</p>
                <p className="mt-1 text-2xl font-extrabold text-amber-900">
                  {pipeline.summary.belowThresholdPct}%
                </p>
                <p className="mt-0.5 text-[11px] text-amber-800/80">
                  {pipeline.summary.belowThresholdCount}/{pipeline.summary.totalDays} hari (PP 57/2016)
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Rata-rata Muka Air</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {pipeline.summary.avgWT.toFixed(3)} m
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Min {pipeline.summary.minWT.toFixed(3)} m • Maks {pipeline.summary.maxWT.toFixed(3)} m
                </p>
              </div>

              <div className="col-span-2 rounded-2xl border border-orange-200 bg-orange-50/70 p-4 shadow-xs lg:col-span-1">
                <p className="text-xs font-semibold text-orange-800">Proyeksi H+4 (Hari {pipeline.forecast.forecasts[3]?.day})</p>
                <p className="mt-1 text-2xl font-extrabold text-orange-950">
                  {pipeline.forecast.forecasts[3]?.waterTable.toFixed(3)} m
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-orange-800">
                  Status: {pipeline.forecast.forecasts[3]?.risk.level}
                </p>
              </div>
            </section>

            {/* Konten Sesuai Tab Aktif */}
            {activeTab === 'heatmap' && (
              <div className="space-y-6">
                <RiskHeatmap pipeline={pipeline} />
                <EvaluationAndForecastPanel
                  rawRows={rawRows}
                  pipeline={pipeline}
                  forecastWindowN={forecastWindowN}
                  onChangeForecastWindow={setForecastWindowN}
                />
              </div>
            )}

            {activeTab === 'charts' && (
              <ImputationChartPanel
                rawRows={rawRows}
                pipeline={pipeline}
                onSelectMethod={setMethodId}
              />
            )}

            {activeTab === 'eval' && (
              <EvaluationAndForecastPanel
                rawRows={rawRows}
                pipeline={pipeline}
                forecastWindowN={forecastWindowN}
                onChangeForecastWindow={setForecastWindowN}
              />
            )}

            {activeTab === 'rules' && <RiskRulesPanel />}

            {activeTab === 'table' && <DataTablePanel pipeline={pipeline} />}

            {activeTab === 'methodology' && <MethodologyPanel />}
          </>
        )}
      </main>

      <footer className="mx-auto mt-12 max-w-7xl border-t border-slate-200 px-4 pt-6 text-center text-xs text-slate-500 sm:px-6">
        <p className="flex items-center justify-center gap-1.5 font-medium text-slate-700">
          <Calendar className="h-3.5 w-3.5 text-amber-600" />
          UAS Sistem Informasi Kehutanan — Prodi Teknologi Rekayasa Perangkat Lunak, Politani Samarinda
        </p>
        <p className="mt-1">
          Purwarupa akademik berbasis data sensor gambut Sabangau (192 hari) • Bukan alat peringatan dini resmi.
        </p>
      </footer>
    </div>
  );
}
