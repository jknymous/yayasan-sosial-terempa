import { useEffect, useState } from 'react';
import { Receipt, CheckCircle, AlertTriangle, Wallet } from 'lucide-react';
import { StatCard, Spinner } from '../../components/UI';
import { formatRupiah, namaBulan, statusClass, statusLabel } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const now = new Date();

export default function AnggotaDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/iuran/me').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  const bulanIni = data?.tagihan?.find(t => t.bulan === now.getMonth() + 1 && t.tahun === now.getFullYear());

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Halo, {user?.nama} 👋</h1>
        <p className="text-sm text-gray-500 mt-0.5">Ringkasan tagihan iuran Anda</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Hutang"
          value={formatRupiah(data?.totalHutang)}
          icon={AlertTriangle}
          color="red"
        />
        <StatCard
          label="Kredit Tersedia"
          value={formatRupiah(data?.totalKredit)}
          icon={Wallet}
          color="blue"
        />
        <StatCard
          label="Total Bulan Tercatat"
          value={`${data?.tagihan?.length || 0} bln`}
          icon={Receipt}
          color="purple"
        />
        <StatCard
          label="Status Bulan Ini"
          value={bulanIni ? statusLabel[bulanIni.status] : 'Belum Ada'}
          icon={CheckCircle}
          color={bulanIni?.status === 'lunas' ? 'green' : 'amber'}
        />
      </div>

      {/* Tagihan bulan ini */}
      {bulanIni && (
        <div className="card p-5 mb-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Tagihan {namaBulan[bulanIni.bulan]} {bulanIni.tahun}
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-1.5 border-b border-gray-50">
              <span className="text-gray-500">Iuran Pokok</span>
              <span className="font-medium">{formatRupiah(bulanIni.iuran_pokok)}</span>
            </div>
            {bulanIni.total_sumbangan_kematian > 0 && (
              <div className="flex justify-between py-1.5 border-b border-gray-50">
                <span className="text-gray-500">Sumbangan Kematian</span>
                <span className="font-medium">{formatRupiah(bulanIni.total_sumbangan_kematian)}</span>
              </div>
            )}
            <div className="flex justify-between py-1.5 border-b border-gray-50">
              <span className="text-gray-700 font-medium">Total Tagihan</span>
              <span className="font-bold">{formatRupiah(bulanIni.total_tagihan)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-gray-50">
              <span className="text-gray-500">Sudah Dibayar</span>
              <span className="font-medium text-emerald-600">{formatRupiah(bulanIni.total_bayar)}</span>
            </div>
            {bulanIni.sisa_hutang > 0 && (
              <div className="flex justify-between py-1.5">
                <span className="text-red-600 font-medium">Sisa Hutang</span>
                <span className="font-bold text-red-600">{formatRupiah(bulanIni.sisa_hutang)}</span>
              </div>
            )}
            {bulanIni.kredit > 0 && (
              <div className="flex justify-between py-1.5">
                <span className="text-blue-600 font-medium">Kredit</span>
                <span className="font-bold text-blue-600">+{formatRupiah(bulanIni.kredit)}</span>
              </div>
            )}
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100">
            <span className={statusClass[bulanIni.status]}>{statusLabel[bulanIni.status]}</span>
          </div>
        </div>
      )}

      {/* Riwayat singkat 3 bulan terakhir */}
      {data?.tagihan?.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Riwayat 3 Bulan Terakhir</h3>
          <div className="space-y-2">
            {data.tagihan.slice(0, 3).map(t => (
              <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className="text-sm text-gray-700">{namaBulan[t.bulan]} {t.tahun}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{formatRupiah(t.total_tagihan)}</span>
                  <span className={statusClass[t.status]}>{statusLabel[t.status]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
