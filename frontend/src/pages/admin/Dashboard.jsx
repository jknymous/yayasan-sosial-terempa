import { useEffect, useState } from 'react';
import { Users, Receipt, TrendingUp, AlertTriangle, CheckCircle, Clock, Wallet } from 'lucide-react';
import { StatCard, Spinner } from '../../components/UI';
import { formatRupiah, namaBulan } from '../../utils/format';
import api from '../../utils/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const now = new Date();
  const bulan = now.getMonth() + 1;
  const tahun = now.getFullYear();

  useEffect(() => {
    Promise.all([
      api.get(`/iuran/dashboard-stats?bulan=${bulan}&tahun=${tahun}`),
      api.get('/users/stats')
    ]).then(([iuranRes, userRes]) => {
      setStats(iuranRes.data);
      setUserStats(userRes.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner size={28} />
    </div>
  );

  const pctLunas = stats?.total_tagihan ? Math.round((stats.sudah_lunas / stats.total_tagihan) * 100) : 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Ringkasan {namaBulan[bulan]} {tahun}
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Anggota Aktif"
          value={userStats?.total || 0}
          icon={Users}
          color="blue"
          sub={`+${userStats?.newThisMonth || 0} bulan ini`}
        />
        <StatCard
          label="Sudah Lunas"
          value={`${stats?.sudah_lunas || 0} org`}
          icon={CheckCircle}
          color="green"
          sub={`${pctLunas}% dari total`}
        />
        <StatCard
          label="Belum Bayar"
          value={`${stats?.belum_bayar || 0} org`}
          icon={Clock}
          color="amber"
        />
        <StatCard
          label="Total Tunggakan"
          value={formatRupiah(stats?.total_tunggakan)}
          icon={AlertTriangle}
          color="red"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <StatCard
          label="Total Terkumpul Bulan Ini"
          value={formatRupiah(stats?.total_terkumpul)}
          icon={Wallet}
          color="green"
        />
        <StatCard
          label="Total Tagihan Bulan Ini"
          value={formatRupiah(stats?.total_tagihan_nominal)}
          icon={Receipt}
          color="purple"
          sub={`${stats?.bayar_sebagian || 0} bayar sebagian`}
        />
      </div>

      {/* Progress pembayaran */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          Progress Pembayaran — {namaBulan[bulan]} {tahun}
        </h3>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Lunas</span>
              <span>{stats?.sudah_lunas || 0} / {stats?.total_tagihan || 0}</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all"
                style={{ width: `${pctLunas}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Bayar Sebagian</span>
              <span>{stats?.bayar_sebagian || 0}</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 rounded-full transition-all"
                style={{ width: `${stats?.total_tagihan ? Math.round((stats.bayar_sebagian / stats.total_tagihan) * 100) : 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Komposisi anggota */}
        <div className="mt-5 pt-4 border-t border-gray-100">
          <p className="text-xs font-medium text-gray-500 mb-3">Komposisi Anggota</p>
          <div className="flex flex-wrap gap-2">
            {userStats?.byRole?.map(r => (
              <div key={r.role} className="flex items-center gap-1.5 bg-gray-50 rounded-lg px-2.5 py-1.5">
                <span className="text-xs text-gray-500 capitalize">{r.role}</span>
                <span className="text-xs font-semibold text-gray-900">{r.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
