import './globals.css';

export const metadata = {
  title: 'Kalender Panas Risiko Gambut Sabangau | SI Kehutanan',
  description:
    'Sistem Informasi Peringatan Dini Kebakaran Lahan Gambut Sabangau berbasis Kalender Panas Risiko (Heatmap), imputasi deret waktu, evaluasi RMSE/MAPE, dan proyeksi 4 langkah.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="bg-slate-50 text-slate-900 antialiased selection:bg-amber-200 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
