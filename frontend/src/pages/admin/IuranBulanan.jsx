import { useEffect, useState } from 'react';
import { Receipt, RefreshCw, CreditCard, ChevronDown, ChevronUp } from 'lucide-react';
import { Modal, Alert, PageHeader, Table, Td, EmptyState, Spinner } from '../../components/UI';
import { formatRupiah, namaBulan, statusClass, statusLabel } from '../../utils/format';
import api from '../../utils/api';

const now = new Date();

export default function IuranBulanan() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bulan, setBulan] = useState(now.getMonth() + 1);
  const [tahun, setTahun] = useState(now.getFullYear());
  const [generating, setGenerating] = useState(false);
  const [alert, setAlert] = useState({ type: '', msg: '' });
  const [bayarModal, setBayarModal] = useState({ open: false, data: null });
  const [bayarForm, setBayarForm] = useState({ jumlah_bayar: '', catatan: '' });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const fetch = () => {
    setLoading(true);
    api.get(`/iuran?bulan=${bulan}&tahun=${tahun}`).then(r => setData(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, [bulan, tahun]);

  const handleGenerate = async () => {
    if (!confirm(`Generate tagihan ${namaBulan[bulan]} ${tahun} untuk semua anggota aktif?`)) return;
    setGenerating(true);
    try {
      const r = await api.post('/iuran/generate', { bulan, tahun });
      setAlert({ type: 'success', msg: r.data.message });
      fetch();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Gagal generate' });
    } finally {
      setGenerating(false);
    }
  };

  const openBayar = (row) => {
    setBayarForm({ jumlah_bayar: row.sisa_hutang || '', catatan: '' });
    setBayarModal({ open: true, data: row });
  };

  const handleBayar = async () => {
    setSaving(true);
    try {
      const r = await api.post(`/iuran/${bayarModal.data.id}/bayar`, bayarForm);
      setAlert({ type: 'success', msg: `Pembayaran berhasil. ${r.data.kreditBaru > 0 ? `Kredit: ${formatRupiah(r.data.kreditBaru)}` : ''}` });
      setBayarModal({ open: false, data: null });
      fetch();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Gagal menyimpan' });
    } finally {
      setSaving(false);
    }
  };

  const totalTerkumpul = data.reduce((s, d) => s + parseFloat(d.total_bayar || 0), 0);
  const totalTagihan = data.reduce((s, d) => s + parseFloat(d.total_tagihan || 0), 0);
  const totalTunggakan = data.reduce((s, d) => s + parseFloat(d.sisa_hutang || 0), 0);

  return (
    <div>
      <PageHeader
        title="Iuran Bulanan"
        desc="Kelola pembayaran iuran anggota"
        action={
          <button onClick={handleGenerate} disabled={generating} className="btn-primary flex items-center gap-1.5">
            <RefreshCw size={14} className={generating ? 'animate-spin' : ''} />
            {generating ? 'Generating...' : 'Generate Tagihan'}
          </button>
        }
      />

      {alert.msg && (
        <div className="mb-4">
          <Alert type={alert.type} message={alert.msg} onClose={() => setAlert({ type: '', msg: '' })} />
        </div>
      )}

      {/* Filter */}
      <div className="card p-4 mb-4">
        <div className="flex items-center gap-3">
          <div>
            <label className="label">Bulan</label>
            <select className="input w-36" value={bulan} onChange={e => setBulan(+e.target.value)}>
              {[...Array(12)].map((_, i) => <option key={i+1} value={i+1}>{namaBulan[i+1]}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Tahun</label>
            <input className="input w-24" type="number" value={tahun} onChange={e => setTahun(+e.target.value)} />
          </div>
          <div className="flex-1" />
          {/* Ringkasan */}
          <div className="flex gap-4 text-right">
            <div>
              <p className="text-xs text-gray-400">Terkumpul</p>
              <p className="text-sm font-semibold text-emerald-600">{formatRupiah(totalTerkumpul)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Total Tagihan</p>
              <p className="text-sm font-semibold text-gray-900">{formatRupiah(totalTagihan)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Tunggakan</p>
              <p className="text-sm font-semibold text-red-500">{formatRupiah(totalTunggakan)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <Table
            headers={['Anggota', 'Role', 'Iuran Pokok', 'Sumb. Kematian', 'Total Tagihan', 'Terbayar', 'Sisa/Kredit', 'Status', '']}
            empty={data.length === 0 ? <EmptyState icon={Receipt} title="Belum ada tagihan" desc="Klik Generate Tagihan untuk membuat tagihan bulan ini" /> : null}
          >
            {data.map(d => (
              <>
                <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <Td>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-brand-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-semibold text-brand-600">{d.nama?.[0]?.toUpperCase()}</span>
                      </div>
                      <span className="font-medium text-gray-900">{d.nama}</span>
                    </div>
                  </Td>
                  <Td><span className="text-xs text-gray-500 capitalize">{d.role}</span></Td>
                  <Td>{formatRupiah(d.iuran_pokok)}</Td>
                  <Td>{d.total_sumbangan_kematian > 0 ? formatRupiah(d.total_sumbangan_kematian) : <span className="text-gray-300">-</span>}</Td>
                  <Td><span className="font-semibold">{formatRupiah(d.total_tagihan)}</span></Td>
                  <Td><span className="text-emerald-600 font-medium">{formatRupiah(d.total_bayar)}</span></Td>
                  <Td>
                    {d.sisa_hutang > 0 && <span className="text-red-500 font-medium">-{formatRupiah(d.sisa_hutang)}</span>}
                    {d.kredit > 0 && <span className="text-blue-500 font-medium">+{formatRupiah(d.kredit)}</span>}
                    {d.sisa_hutang === 0 && d.kredit === 0 && <span className="text-gray-300">-</span>}
                  </Td>
                  <Td>
                    <span className={statusClass[d.status]}>{statusLabel[d.status]}</span>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1">
                      {d.status !== 'lunas' && (
                        <button onClick={() => openBayar(d)} className="btn-primary py-1 px-2.5 text-xs flex items-center gap-1">
                          <CreditCard size={12} /> Bayar
                        </button>
                      )}
                      <button onClick={() => setExpanded(expanded === d.id ? null : d.id)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400">
                        {expanded === d.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </Td>
                </tr>
                {/* Expanded detail */}
                {expanded === d.id && (
                  <tr key={`exp-${d.id}`} className="bg-gray-50/80">
                    <td colSpan={9} className="px-4 py-3">
                      <div className="text-xs text-gray-600 space-y-1">
                        <p className="font-semibold text-gray-700 mb-2">Detail Tagihan</p>
                        <div className="grid grid-cols-4 gap-4">
                          <div>
                            <p className="text-gray-400">Iuran Pokok</p>
                            <p className="font-medium">{formatRupiah(d.iuran_pokok)}</p>
                          </div>
                          <div>
                            <p className="text-gray-400">Sumb. Kematian</p>
                            <p className="font-medium">{formatRupiah(d.total_sumbangan_kematian)}</p>
                          </div>
                          <div>
                            <p className="text-gray-400">Total Bayar</p>
                            <p className="font-medium text-emerald-600">{formatRupiah(d.total_bayar)}</p>
                          </div>
                          <div>
                            <p className="text-gray-400">Kredit Tersedia</p>
                            <p className="font-medium text-blue-600">{formatRupiah(d.kredit)}</p>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </Table>
        )}
      </div>

      {/* Modal Bayar */}
      <Modal open={bayarModal.open} onClose={() => setBayarModal({ open: false, data: null })} title="Proses Pembayaran">
        {bayarModal.data && (
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-xl text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">Anggota</span>
                <span className="font-semibold">{bayarModal.data.nama}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Periode</span>
                <span className="font-semibold">{namaBulan[bulan]} {tahun}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Tagihan</span>
                <span className="font-semibold">{formatRupiah(bayarModal.data.total_tagihan)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Sudah Dibayar</span>
                <span className="font-semibold text-emerald-600">{formatRupiah(bayarModal.data.total_bayar)}</span>
              </div>
              {bayarModal.data.kredit > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Kredit Tersedia</span>
                  <span className="font-semibold text-blue-600">{formatRupiah(bayarModal.data.kredit)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-200 pt-1.5">
                <span className="text-gray-700 font-medium">Sisa Hutang</span>
                <span className="font-bold text-red-500">{formatRupiah(bayarModal.data.sisa_hutang)}</span>
              </div>
            </div>
            <div>
              <label className="label">Jumlah Bayar (Rp)</label>
              <input
                className="input"
                type="number"
                value={bayarForm.jumlah_bayar}
                onChange={e => setBayarForm(f => ({ ...f, jumlah_bayar: e.target.value }))}
                placeholder="Masukkan jumlah pembayaran"
              />
              <p className="text-xs text-gray-400 mt-1">Lebih bayar akan otomatis masuk ke kredit bulan berikutnya</p>
            </div>
            <div>
              <label className="label">Catatan (opsional)</label>
              <input className="input" value={bayarForm.catatan} onChange={e => setBayarForm(f => ({ ...f, catatan: e.target.value }))} />
            </div>
          </div>
        )}
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100">
          <button className="btn-secondary" onClick={() => setBayarModal({ open: false, data: null })}>Batal</button>
          <button className="btn-primary" onClick={handleBayar} disabled={saving}>{saving ? 'Menyimpan...' : 'Konfirmasi Bayar'}</button>
        </div>
      </Modal>
    </div>
  );
}
