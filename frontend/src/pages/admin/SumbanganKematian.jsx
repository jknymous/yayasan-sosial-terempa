import { useEffect, useState } from 'react';
import { Plus, Heart, Edit2 } from 'lucide-react';
import { Modal, Alert, PageHeader, Table, Td, EmptyState, Spinner } from '../../components/UI';
import { formatRupiah, namaBulan } from '../../utils/format';
import api from '../../utils/api';

const now = new Date();
const defaultForm = {
  bulan: now.getMonth() + 1, tahun: now.getFullYear(),
  nama_meninggal_1: '', nominal_1: '',
  nama_meninggal_2: '', nominal_2: '',
  nama_meninggal_3: '', nominal_3: '',
};

export default function SumbanganKematian() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [jumlahOrang, setJumlahOrang] = useState(1);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: '', msg: '' });

  const fetch = () => {
    setLoading(true);
    api.get('/sumbangan-kematian').then(r => setData(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { fetch(); }, []);

  const openAdd = () => { setForm(defaultForm); setJumlahOrang(1); setModal(true); };
  const openEdit = (row) => {
    let jml = 1;
    if (row.nama_meninggal_2) jml = 2;
    if (row.nama_meninggal_3) jml = 3;
    setForm({
      bulan: row.bulan, tahun: row.tahun,
      nama_meninggal_1: row.nama_meninggal_1 || '', nominal_1: row.nominal_1 || '',
      nama_meninggal_2: row.nama_meninggal_2 || '', nominal_2: row.nominal_2 || '',
      nama_meninggal_3: row.nama_meninggal_3 || '', nominal_3: row.nominal_3 || '',
    });
    setJumlahOrang(jml);
    setModal(true);
  };

  const totalForm = ['1','2','3'].slice(0, jumlahOrang).reduce((s, n) => s + (parseFloat(form[`nominal_${n}`]) || 0), 0);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form };
      if (jumlahOrang < 2) { payload.nama_meninggal_2 = null; payload.nominal_2 = 0; }
      if (jumlahOrang < 3) { payload.nama_meninggal_3 = null; payload.nominal_3 = 0; }
      await api.post('/sumbangan-kematian', payload);
      setAlert({ type: 'success', msg: 'Sumbangan kematian berhasil disimpan' });
      setModal(false);
      fetch();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Terjadi kesalahan' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Sumbangan Kematian"
        desc="Pengaturan iuran kematian per bulan"
        action={
          <button onClick={openAdd} className="btn-primary flex items-center gap-1.5">
            <Plus size={15} /> Tambah
          </button>
        }
      />

      {alert.msg && (
        <div className="mb-4">
          <Alert type={alert.type} message={alert.msg} onClose={() => setAlert({ type: '', msg: '' })} />
        </div>
      )}

      <div className="card">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <Table
            headers={['Bulan/Tahun', 'Nama Meninggal 1', 'Nama Meninggal 2', 'Nama Meninggal 3', 'Total Sumbangan', 'Pemberian', '']}
            empty={data.length === 0 ? <EmptyState icon={Heart} title="Belum ada data" desc="Tambahkan sumbangan kematian" /> : null}
          >
            {data.map(d => (
              <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <Td><span className="font-medium">{namaBulan[d.bulan]} {d.tahun}</span></Td>
                <Td>
                  {d.nama_meninggal_1 ? (
                    <div>
                      <p className="font-medium text-gray-900">{d.nama_meninggal_1}</p>
                      <p className="text-xs text-gray-400">{formatRupiah(d.nominal_1)}</p>
                    </div>
                  ) : '-'}
                </Td>
                <Td>
                  {d.nama_meninggal_2 ? (
                    <div>
                      <p className="font-medium text-gray-900">{d.nama_meninggal_2}</p>
                      <p className="text-xs text-gray-400">{formatRupiah(d.nominal_2)}</p>
                    </div>
                  ) : '-'}
                </Td>
                <Td>
                  {d.nama_meninggal_3 ? (
                    <div>
                      <p className="font-medium text-gray-900">{d.nama_meninggal_3}</p>
                      <p className="text-xs text-gray-400">{formatRupiah(d.nominal_3)}</p>
                    </div>
                  ) : '-'}
                </Td>
                <Td><span className="font-semibold text-gray-900">{formatRupiah(d.total_nominal)}</span></Td>
                <Td>
                  <span className={`badge-${d.jumlah_pemberian > 0 ? 'lunas' : 'belum'}`}>
                    {d.jumlah_pemberian > 0 ? `${d.jumlah_pemberian} pemberian` : 'Belum ada'}
                  </span>
                </Td>
                <Td>
                  <button onClick={() => openEdit(d)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500">
                    <Edit2 size={13} />
                  </button>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {/* Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Input Sumbangan Kematian" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Bulan</label>
              <select className="input" value={form.bulan} onChange={e => setForm(f => ({ ...f, bulan: +e.target.value }))}>
                {[...Array(12)].map((_, i) => (
                  <option key={i+1} value={i+1}>{namaBulan[i+1]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Tahun</label>
              <input className="input" type="number" value={form.tahun} onChange={e => setForm(f => ({ ...f, tahun: +e.target.value }))} />
            </div>
          </div>

          {/* Jumlah orang */}
          <div>
            <label className="label">Jumlah Orang Meninggal</label>
            <div className="flex gap-2">
              {[1, 2, 3].map(n => (
                <button key={n} onClick={() => setJumlahOrang(n)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${jumlahOrang === n ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Orang meninggal fields */}
          {[1, 2, 3].slice(0, jumlahOrang).map(n => (
            <div key={n} className="p-3 bg-gray-50 rounded-xl">
              <p className="text-xs font-semibold text-gray-500 mb-2">Orang Meninggal {n}</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Nama</label>
                  <input className="input" value={form[`nama_meninggal_${n}`]} onChange={e => setForm(f => ({ ...f, [`nama_meninggal_${n}`]: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Nominal (Rp)</label>
                  <input className="input" type="number" value={form[`nominal_${n}`]} onChange={e => setForm(f => ({ ...f, [`nominal_${n}`]: e.target.value }))} />
                </div>
              </div>
            </div>
          ))}

          <div className="p-3 bg-brand-50 rounded-xl flex justify-between items-center">
            <span className="text-sm font-medium text-brand-700">Total Sumbangan per Anggota</span>
            <span className="text-base font-bold text-brand-700">{formatRupiah(totalForm)}</span>
          </div>
          <p className="text-xs text-gray-500">* Sumbangan kematian hanya dikenakan kepada anggota berole "Anggota"</p>
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100">
          <button className="btn-secondary" onClick={() => setModal(false)}>Batal</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </Modal>
    </div>
  );
}
