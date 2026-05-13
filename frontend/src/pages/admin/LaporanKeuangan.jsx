import { useEffect, useState } from 'react';
import { FileBarChart, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { PageHeader, Spinner, StatCard } from '../../components/UI';
import { formatRupiah, namaBulan } from '../../utils/format';
import api from '../../utils/api';

const now = new Date();

export default function LaporanKeuangan() {
  const [tab, setTab] = useState('bulanan');
  const [bulan, setBulan] = useState(now.getMonth() + 1);
  const [tahun, setTahun] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setData(null);
    try {
      let r;
      if (tab === 'bulanan') r = await api.get(`/laporan/bulanan?bulan=${bulan}&tahun=${tahun}`);
      else if (tab === 'tahunan') r = await api.get(`/laporan/tahunan?tahun=${tahun}`);
      else r = await api.get('/laporan/keseluruhan');
      setData(r.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [tab, bulan, tahun]);

  return (
    <div>
      <PageHeader title="Laporan Keuangan" desc="Rekap pemasukan dan pengeluaran yayasan" />

      {/* Tab */}
      <div className="flex gap-1 mb-4 p-1 bg-gray-100 rounded-xl w-fit">
        {['bulanan', 'tahunan', 'keseluruhan'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Filter */}
      {tab !== 'keseluruhan' && (
        <div className="flex gap-3 mb-4">
          {tab === 'bulanan' && (
            <div>
              <label className="label">Bulan</label>
              <select className="input w-36" value={bulan} onChange={e => setBulan(+e.target.value)}>
                {[...Array(12)].map((_, i) => <option key={i+1} value={i+1}>{namaBulan[i+1]}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="label">Tahun</label>
            <input className="input w-24" type="number" value={tahun} onChange={e => setTahun(+e.target.value)} />
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : data ? (
        <div className="space-y-4">
          {/* Ringkasan */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Pemasukan" value={formatRupiah(data.ringkasan?.total_pemasukan)} icon={TrendingUp} color="green" />
            <StatCard label="Total Pengeluaran" value={formatRupiah(data.ringkasan?.total_pengeluaran)} icon={TrendingDown} color="red" />
            <StatCard label="Saldo Bersih" value={formatRupiah(data.ringkasan?.saldo || data.ringkasan?.saldo_bersih)} icon={Wallet} color="blue" />
            {data.ringkasan?.total_tunggakan !== undefined && (
              <StatCard label="Total Tunggakan" value={formatRupiah(data.ringkasan?.total_tunggakan)} icon={FileBarChart} color="amber" />
            )}
          </div>

          {/* Detail Bulanan */}
          {tab === 'bulanan' && data.detail_iuran && (
            <div className="card">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold">Detail Iuran — {namaBulan[data.bulan]} {data.tahun}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      {['Nama', 'Role', 'Tagihan', 'Terbayar', 'Tunggakan', 'Status'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs font-medium text-gray-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.detail_iuran.map(d => (
                      <tr key={d.id} className="border-b border-gray-50">
                        <td className="py-2.5 px-4 font-medium text-gray-900">{d.nama}</td>
                        <td className="py-2.5 px-4 text-xs text-gray-500 capitalize">{d.role}</td>
                        <td className="py-2.5 px-4">{formatRupiah(d.total_tagihan)}</td>
                        <td className="py-2.5 px-4 text-emerald-600">{formatRupiah(d.total_bayar)}</td>
                        <td className="py-2.5 px-4 text-red-500">{d.sisa_hutang > 0 ? formatRupiah(d.sisa_hutang) : '-'}</td>
                        <td className="py-2.5 px-4">
                          <span className={`badge-${d.status === 'lunas' ? 'lunas' : d.status === 'bayar_sebagian' ? 'sebagian' : 'belum'}`}>
                            {d.status === 'lunas' ? 'Lunas' : d.status === 'bayar_sebagian' ? 'Sebagian' : 'Belum'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Detail Tahunan */}
          {tab === 'tahunan' && (
            <div className="card">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold">Rekapitulasi Per Bulan — {data.tahun}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      {['Bulan', 'Pemasukan', 'Pengeluaran', 'Tunggakan', 'Saldo'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs font-medium text-gray-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...Array(12)].map((_, i) => {
                      const bln = i + 1;
                      const pm = data.pemasukan_per_bulan?.find(p => p.bulan === bln);
                      const pk = data.pengeluaran_per_bulan?.find(p => p.bulan === bln);
                      const pemasukan = parseFloat(pm?.pemasukan || 0);
                      const pengeluaran = parseFloat(pk?.pengeluaran || 0);
                      const tunggakan = parseFloat(pm?.tunggakan || 0);
                      return (
                        <tr key={bln} className="border-b border-gray-50 hover:bg-gray-50/50">
                          <td className="py-2.5 px-4 font-medium">{namaBulan[bln]}</td>
                          <td className="py-2.5 px-4 text-emerald-600">{pemasukan > 0 ? formatRupiah(pemasukan) : '-'}</td>
                          <td className="py-2.5 px-4 text-red-500">{pengeluaran > 0 ? formatRupiah(pengeluaran) : '-'}</td>
                          <td className="py-2.5 px-4 text-amber-600">{tunggakan > 0 ? formatRupiah(tunggakan) : '-'}</td>
                          <td className="py-2.5 px-4 font-semibold">{pemasukan > 0 || pengeluaran > 0 ? formatRupiah(pemasukan - pengeluaran) : '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Keseluruhan per tahun */}
          {tab === 'keseluruhan' && data.per_tahun && (
            <div className="card">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold">Rekapitulasi Per Tahun</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      {['Tahun', 'Pemasukan', 'Pengeluaran', 'Tunggakan', 'Saldo'].map(h => (
                        <th key={h} className="text-left py-3 px-4 text-xs font-medium text-gray-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.per_tahun.map(d => (
                      <tr key={d.tahun} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="py-2.5 px-4 font-semibold">{d.tahun}</td>
                        <td className="py-2.5 px-4 text-emerald-600">{formatRupiah(d.pemasukan)}</td>
                        <td className="py-2.5 px-4 text-red-500">{formatRupiah(d.pengeluaran)}</td>
                        <td className="py-2.5 px-4 text-amber-600">{formatRupiah(d.tunggakan)}</td>
                        <td className="py-2.5 px-4 font-semibold">{formatRupiah(parseFloat(d.pemasukan) - parseFloat(d.pengeluaran))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
