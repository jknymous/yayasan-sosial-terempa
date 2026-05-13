import { useEffect, useState } from 'react';
import { Receipt, AlertTriangle, Wallet, TrendingDown } from 'lucide-react';
import { PageHeader, Table, Td, EmptyState, Spinner, StatCard } from '../../components/UI';
import { formatRupiah, namaBulan, statusClass, statusLabel } from '../../utils/format';
import api from '../../utils/api';

export default function TagihanAnggota() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/iuran/me').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  const totalTagihanAll = data?.tagihan?.reduce((s, t) => s + parseFloat(t.total_tagihan || 0), 0) || 0;
  const totalBayarAll = data?.tagihan?.reduce((s, t) => s + parseFloat(t.total_bayar || 0), 0) || 0;

  return (
    <div>
      <PageHeader title="Tagihan Iuran Bulanan" desc="Riwayat tagihan dan status pembayaran Anda" />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Hutang" value={formatRupiah(data?.totalHutang)} icon={AlertTriangle} color="red" />
        <StatCard label="Kredit" value={formatRupiah(data?.totalKredit)} icon={Wallet} color="blue" sub="Akan dipotong bulan depan" />
        <StatCard label="Total Terbayar" value={formatRupiah(totalBayarAll)} icon={TrendingDown} color="green" />
      </div>

      <div className="card">
        <Table
          headers={['Periode', 'Iuran Pokok', 'Sumb. Kematian', 'Total Tagihan', 'Terbayar', 'Sisa Hutang', 'Kredit', 'Status']}
          empty={!data?.tagihan?.length ? <EmptyState icon={Receipt} title="Belum ada tagihan" desc="Tagihan akan muncul setelah admin generate" /> : null}
        >
          {data?.tagihan?.map(t => (
            <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50/50">
              <Td><span className="font-medium">{namaBulan[t.bulan]} {t.tahun}</span></Td>
              <Td>{formatRupiah(t.iuran_pokok)}</Td>
              <Td>
                {t.total_sumbangan_kematian > 0 ? (
                  <div>
                    <span>{formatRupiah(t.total_sumbangan_kematian)}</span>
                    {t.nama_meninggal_1 && <p className="text-xs text-gray-400 mt-0.5">{t.nama_meninggal_1}{t.nama_meninggal_2 ? `, ${t.nama_meninggal_2}` : ''}</p>}
                  </div>
                ) : <span className="text-gray-300">-</span>}
              </Td>
              <Td><span className="font-semibold">{formatRupiah(t.total_tagihan)}</span></Td>
              <Td><span className="text-emerald-600">{formatRupiah(t.total_bayar)}</span></Td>
              <Td>
                {t.sisa_hutang > 0
                  ? <span className="text-red-500 font-medium">{formatRupiah(t.sisa_hutang)}</span>
                  : <span className="text-gray-300">-</span>}
              </Td>
              <Td>
                {t.kredit > 0
                  ? <span className="text-blue-500 font-medium">+{formatRupiah(t.kredit)}</span>
                  : <span className="text-gray-300">-</span>}
              </Td>
              <Td><span className={statusClass[t.status]}>{statusLabel[t.status]}</span></Td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  );
}
