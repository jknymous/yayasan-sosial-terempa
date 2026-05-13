import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle, Clock } from 'lucide-react';
import { PageHeader, Table, Td, EmptyState, Spinner } from '../../components/UI';
import { formatRupiah, namaBulan } from '../../utils/format';
import api from '../../utils/api';

export default function NamaMeninggal() {
  const [data, setData] = useState([]);
  const [pemberian, setPemberian] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/pemberian-sumbangan/nama-meninggal'),
      api.get('/pemberian-sumbangan')
    ]).then(([r1, r2]) => {
      setData(r1.data);
      setPemberian(r2.data);
    }).finally(() => setLoading(false));
  }, []);

  // Cek apakah nama sudah dapat pemberian
  const sudahDiberi = (nama, skId) =>
    pemberian.some(p => p.nama_penerima === nama && p.sumbangan_kematian_id === skId);

  const belumCount = data.filter(d => !sudahDiberi(d.nama, d.sumbangan_kematian_id)).length;

  return (
    <div>
      <PageHeader
        title="Nama Orang Meninggal"
        desc={`${belumCount} belum menerima sumbangan`}
      />

      <div className="card">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <Table
            headers={['Nama', 'Bulan/Tahun', 'Nominal Sumbangan', 'Status Pemberian']}
            empty={data.length === 0 ? <EmptyState icon={BookOpen} title="Belum ada data" desc="Data dari sumbangan kematian yang diinput" /> : null}
          >
            {data.map((d, i) => {
              const sudah = sudahDiberi(d.nama, d.sumbangan_kematian_id);
              const detailPemberian = pemberian.filter(p => p.nama_penerima === d.nama && p.sumbangan_kematian_id === d.sumbangan_kematian_id);
              return (
                <tr key={i} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <Td>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${sudah ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                      <span className="font-medium text-gray-900">{d.nama}</span>
                    </div>
                  </Td>
                  <Td>{namaBulan[d.bulan]} {d.tahun}</Td>
                  <Td>{formatRupiah(d.nominal)}</Td>
                  <Td>
                    {sudah ? (
                      <div>
                        <span className="badge-lunas flex items-center gap-1 w-fit">
                          <CheckCircle size={11} /> Sudah Diberikan
                        </span>
                        {detailPemberian.map((p, j) => (
                          <p key={j} className="text-xs text-gray-400 mt-1">
                            {formatRupiah(p.nominal_diberikan)} — {new Date(p.tanggal_pemberian).toLocaleDateString('id-ID')}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <span className="badge-sebagian flex items-center gap-1 w-fit">
                        <Clock size={11} /> Belum Diberikan
                      </span>
                    )}
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </div>
    </div>
  );
}
