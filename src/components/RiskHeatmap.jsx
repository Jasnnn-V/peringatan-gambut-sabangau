'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CloudRain,
  Droplets,
  Filter,
  Flame,
  Info,
  ShieldAlert,
  Thermometer,
} from 'lucide-react';
import { RISK_LEVELS } from '@/lib/peatEngine';

const FILTER_OPTIONS = [
  { id: 'ALL', label: 'Semua Hari' },
  { id: 'Ekstrem', label: 'Ekstrem' },
  { id: 'Tinggi', label: 'Tinggi' },
  { id: 'Sedang', label: 'Sedang' },
  { id: 'Rendah', label: 'Rendah' },
  { id: 'MISSING', label: 'Data Diimputasi' },
];

export default function RiskHeatmap({ pipeline }) {
  const { processed, forecast, summary } = pipeline;
  const [selectedDay, setSelectedDay] = useState(
    processed[processed.length - 1]?.day || 192
  );
  const [activeFilter, setActiveFilter] = useState('ALL');

  const selectedRecord = useMemo(() => {
    return (
      processed.find((r) => r.day === selectedDay) ||
      processed[processed.length - 1]
    );
  }, [processed, selectedDay]);

  // Kelompokkan 192 hari ke dalam blok 4 mingguan (28 hari per periode) agar seperti kalender pengelola
  const periodBlocks = useMemo(() => {
    const blocks = [];
    const blockSize = 28;
    for (let i = 0; i < processed.length; i += blockSize) {
      const slice = processed.slice(i, i + blockSize);
      const startDay = slice[0].day;
      const endDay = slice[slice.length - 1].day;
      const extremeCount = slice.filter((d) => d.risk.level === 'Ekstrem').length;
      const highCount = slice.filter((d) => d.risk.level === 'Tinggi').length;
      blocks.push({
        index: blocks.length + 1,
        title: `Periode ${blocks.length + 1}`,
        rangeLabel: `Hari ${startDay}–${endDay}`,
        days: slice,
        extremeCount,
        highCount,
      });
    }
    return blocks;
  }, [processed]);

  const matchesFilter = (row) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'MISSING') return row.hasMissing;
    return row.risk.level === activeFilter;
  };

  return (
    <section className="space-y-6">
      {/* Header Konsep Utama */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              <Calendar className="h-3.5 w-3.5" />
              Konsep Utama (NIM Digit 5) • Kalender Panas Risiko
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
              Peta Panas Risiko Kebakaran Harian Lahan Gambut (192 Hari)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Setiap kotak merepresentasikan satu hari pengamatan di Sabangau. Klik kotak hari untuk melihat detail sensor, skor risiko, dan tindakan lapangan yang disarankan.
            </p>
          </div>

          {/* Legenda Warna */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            {Object.values(RISK_LEVELS).map((lvl) => (
              <div
                key={lvl.label}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
              >
                <span className={`h-3 w-3 rounded-sm ${lvl.bg}`} />
                <span className="text-slate-700">{lvl.label}</span>
                <span className="text-slate-400">({summary.counts[lvl.label]})</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <span className="h-3 w-3 rounded-sm bg-slate-300 ring-2 ring-indigo-600 ring-offset-1" />
              <span className="text-slate-700">Imputasi</span>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Sorot Kelas:
          </span>
          {FILTER_OPTIONS.map((opt) => {
            const active = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveFilter(opt.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Grid Kalender + Panel Inspeksi Hari */}
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Kalender Heatmap */}
          <div className="xl:col-span-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {periodBlocks.map((block) => (
                <div
                  key={block.index}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{block.title}</p>
                      <p className="text-[11px] text-slate-500">{block.rangeLabel}</p>
                    </div>
                    {(block.extremeCount > 0 || block.highCount > 0) && (
                      <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                        {block.extremeCount} Ekstrem
                      </span>
                    )}
                  </div>

                  {/* Header 7 hari (Mingguan) */}
                  <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-slate-400">
                    <span>H1</span>
                    <span>H2</span>
                    <span>H3</span>
                    <span>H4</span>
                    <span>H5</span>
                    <span>H6</span>
                    <span>H7</span>
                  </div>

                  {/* Sel Hari */}
                  <div className="grid grid-cols-7 gap-1">
                    {block.days.map((row) => {
                      const isSelected = row.day === selectedRecord?.day;
                      const isMatched = matchesFilter(row);
                      return (
                        <button
                          key={row.day}
                          type="button"
                          onClick={() => setSelectedDay(row.day)}
                          title={`Hari ${row.day} | ${row.risk.level} (Skor ${row.risk.totalScore}) | WT: ${row.imputed.waterTable.toFixed(3)} m${row.hasMissing ? ' [Diimputasi]' : ''}`}
                          className={`relative flex h-8 cursor-pointer items-center justify-center rounded-md text-[11px] font-bold text-white transition ${
                            row.risk.meta.bg
                          } ${
                            isSelected
                              ? 'scale-105 ring-2 ring-slate-900 ring-offset-2'
                              : 'hover:scale-105 hover:brightness-110'
                          } ${isMatched ? 'opacity-100' : 'opacity-20'} ${
                            row.hasMissing
                              ? 'outline-2 outline-offset-1 outline-indigo-600'
                              : ''
                          }`}
                        >
                          {row.day}
                          {row.hasMissing && (
                            <span
                              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-indigo-600"
                              aria-label="Data diimputasi"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Strip Proyeksi 4 Langkah ke Depan langsung menyambung dari kalender */}
            <div className="mt-4 rounded-xl border border-dashed border-orange-300 bg-orange-50/70 p-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-orange-900">
                  Proyeksi Risiko 4 Hari ke Depan (h = 4 • Regresi Linier {forecast.windowN} Hari Terakhir)
                </p>
                <span className="text-xs font-medium text-orange-800">
                  Tren Muka Air: {forecast.trendLabel}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {forecast.forecasts.map((f) => (
                  <div
                    key={f.day}
                    className="rounded-lg border border-white/80 bg-white p-2.5 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Hari {f.day} (H+{f.step})
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${f.risk.meta.bg}`}
                      >
                        {f.risk.level}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                      {f.waterTable.toFixed(3)} m
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Skor proyeksi: {f.risk.totalScore}/100
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Panel Detail Hari Terpilih */}
          {selectedRecord && (
            <div className="xl:col-span-4">
              <div
                className={`sticky top-20 rounded-2xl border p-5 shadow-xs ${selectedRecord.risk.meta.border} ${selectedRecord.risk.meta.softBg}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Inspeksi Pengamatan Harian
                    </p>
                    <h3 className="text-2xl font-extrabold text-slate-900">
                      Hari ke-{selectedRecord.day}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${selectedRecord.risk.meta.badge}`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    {selectedRecord.risk.level} ({selectedRecord.risk.totalScore}/100)
                  </span>
                </div>

                {/* Status Imputasi */}
                {selectedRecord.hasMissing ? (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-2.5 text-xs text-indigo-900">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <span>
                      Hari ini memiliki data sensor terputus pada variabel{' '}
                      <strong>{selectedRecord.missingFields.join(', ')}</strong> dan telah diisi otomatis menggunakan metode{' '}
                      <strong>{pipeline.method.name}</strong>.
                    </span>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-600">
                    Status data: <strong>Lengkap (pengamatan asli sensor)</strong>
                  </p>
                )}

                {/* Status Ambang PP 57/2016 */}
                <div className="mt-3 rounded-lg border border-slate-200 bg-white/90 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">
                      Ambang Regulasi PP 57/2016 (-0,40 m)
                    </span>
                    {selectedRecord.risk.isBelowRegulation ? (
                      <span className="inline-flex items-center gap-1 font-bold text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" /> Di Bawah Ambang
                      </span>
                    ) : (
                      <span className="font-bold text-emerald-700">Memenuhi</span>
                    )}
                  </div>
                </div>

                {/* 4 Metrik Sensor */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Droplets className="h-3.5 w-3.5 text-sky-600" /> Muka Air (WT)
                    </div>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {selectedRecord.imputed.waterTable.toFixed(4)} m
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Kontribusi skor: {selectedRecord.risk.wtScore}/50
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Droplets className="h-3.5 w-3.5 text-teal-600" /> Kelembapan (SM)
                    </div>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {selectedRecord.imputed.soilMoisture.toFixed(2)} %
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Kontribusi skor: {selectedRecord.risk.smScore}/30
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Thermometer className="h-3.5 w-3.5 text-rose-600" /> Suhu (Temp)
                    </div>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {selectedRecord.imputed.temperature.toFixed(1)} °C
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Kontribusi skor: {selectedRecord.risk.tempScore}/10
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <CloudRain className="h-3.5 w-3.5 text-blue-600" /> Curah Hujan (Rf)
                    </div>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {selectedRecord.imputed.rainfall.toFixed(4)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Kontribusi skor: {selectedRecord.risk.rfScore}/10
                    </p>
                  </div>
                </div>

                {/* Rekomendasi Tindakan (W5) */}
                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                    Rekomendasi Tindakan Pengelola
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {selectedRecord.risk.meta.action}
                  </p>
                </div>

                {/* Pintasan Loncat ke Hari Celah Sensor */}
                <div className="mt-4 border-t border-slate-200/80 pt-3">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Loncat cepat ke hari data hilang / ekstrem:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[1, 114, 115, 116, 145, 187, 192]
                      .filter((d) => d <= processed.length)
                      .map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedDay(d)}
                          className={`cursor-pointer rounded-md border px-2 py-0.5 text-xs font-semibold transition ${
                            selectedRecord.day === d
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          Hari {d}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
