import { useEffect, useState } from 'react';
import { Plus, Gift } from 'lucide-react';
import { Modal, Alert, PageHeader, Table, Td, EmptyState, Spinner } from '../../components/UI';
import { formatRupiah, namaBulan } from '../../utils/format';
import api from '../../utils/api';

const defaultForm = { sumbangan_kematian_id: '', nama_penerima: '', nominal_diberikan: '', tanggal_pemberian: new Date().toISOString().split('T')[0], keterangan: '' };

export default function PemberianSumbangan() {
  const [data, setData] = useState([]);
  const [namaList, setNamaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: '', msg: '' });

  const fetch = () => {
    setLoading(true);
    Promise.all([
      api.get('/pemberian-sumbangan'),
      api.get('/pemberian-sumbangan/nama-meninggal')
    ]).then(([r1, r2]) => {
      setData(r1.data);
      setNamaList(r2.data);
    }).finally(() => setLoading(false));
  };
  useEffect(() => { fetch(); }, []);

  const handleNamaSelect = (nama) => {
    const found = namaList.find(n => n.nama === nama);
    if (found) {
      setForm(f => ({
        ...f,
        nama_penerima: found.nama,
        sumbangan_kematian_id: found.sumbangan_kematian_id,
        nominal_diberikan: found.nominal
      }));
    } else {
      setForm(f => ({ ...f, nama_penerima: nama }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/pemberian-sumbangan', form);
      setAlert({ type: 'success', msg: 'Pemberian sumbangan berhasil dicatat' });
      setModal(false);
      setForm(defaultForm);
      fetch();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Terjadi kesalahan' });
    } finally {
      setSaving(false);
    }
  };

  const totalKeluar = data.reduce((s, d) => s + parseFloat(d.nominal_diberikan || 0), 0);

  return (
    <div>
      <PageHeader
        title="Pemberian Sumbangan"
        desc={`Total pengeluaran: ${formatRupiah(totalKeluar)}`}
        action={
          <button onClick={() => { setForm(defaultForm); setModal(true); }} className="btn-primary flex items-center gap-1.5">
            <Plus size={15} /> Catat Pemberian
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
            headers={['Nama Penerima', 'Bulan/Tahun', 'Nominal', 'Tanggal Pemberian', 'Keterangan', 'Dicatat Oleh']}
            empty={data.length === 0 ? <EmptyState icon={Gift} title="Belum ada pemberian" desc="Catat pemberian sumbangan kematian" /> : null}
          >
            {data.map(d => (
              <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <Td><span className="font-medium text-gray-900">{d.nama_penerima}</span></Td>
                <Td>{namaBulan[d.bulan]} {d.tahun}</Td>
                <Td><span className="font-semibold text-red-500">- {formatRupiah(d.nominal_diberikan)}</span></Td>
                <Td>{new Date(d.tanggal_pemberian).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</Td>
                <Td>{d.keterangan || <span className="text-gray-300">-</span>}</Td>
                <Td><span className="text-xs text-gray-500">{d.created_by_nama || '-'}</span></Td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {/* Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Catat Pemberian Sumbangan">
        <div className="space-y-4">
          <div>
            <label className="label">Nama Penerima (Orang Meninggal)</label>
            <input
              className="input"
              list="nama-meninggal-list"
              value={form.nama_penerima}
              onChange={e => handleNamaSelect(e.target.value)}
              placeholder="Ketik atau pilih nama..."
            />
            <datalist id="nama-meninggal-list">
              {namaList.map((n, i) => (
                <option key={i} value={n.nama}>{n.nama} — {namaBulan[n.bulan]} {n.tahun}</option>
              ))}
            </datalist>
            <p className="text-xs text-gray-400 mt-1">Nama akan autocomplete dari daftar sumbangan kematian</p>
          </div>
          <div>
            <label className="label">Nominal yang Diberikan (Rp)</label>
            <input
              className="input"
              type="number"
              value={form.nominal_diberikan}
              onChange={e => setForm(f => ({ ...f, nominal_diberikan: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Tanggal Pemberian</label>
            <input className="input" type="date" value={form.tanggal_pemberian} onChange={e => setForm(f => ({ ...f, tanggal_pemberian: e.target.value }))} />
          </div>
          <div>
            <label className="label">Keterangan (opsional)</label>
            <textarea className="input" rows={2} value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))} />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100">
          <button className="btn-secondary" onClick={() => setModal(false)}>Batal</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </Modal>
    </div>
  );
}
