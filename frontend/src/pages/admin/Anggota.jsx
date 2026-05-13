import { useEffect, useState } from 'react';
import { Plus, Search, Edit2, UserX, UserCheck, Users } from 'lucide-react';
import { Modal, Alert, PageHeader, Table, Td, EmptyState, Spinner } from '../../components/UI';
import { roleLabel } from '../../utils/format';
import api from '../../utils/api';

const ROLES = ['anggota', 'pengurus', 'orang_tua', 'ketua', 'admin'];

const defaultForm = { nama: '', username: '', password: '', role: 'anggota', nomor_hp: '', alamat: '', tanggal_lahir: '', jenis_kelamin: 'L', status: 'aktif' };

export default function Anggota() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, mode: 'add', data: null });
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: '', msg: '' });

  const fetch = () => {
    setLoading(true);
    api.get('/users').then(r => setData(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const openAdd = () => { setForm(defaultForm); setModal({ open: true, mode: 'add', data: null }); };
  const openEdit = (row) => {
    setForm({ ...row, password: '', status: row.status });
    setModal({ open: true, mode: 'edit', data: row });
  };
  const closeModal = () => setModal(m => ({ ...m, open: false }));

  const handleSave = async () => {
    setSaving(true);
    setAlert({ type: '', msg: '' });
    try {
      if (modal.mode === 'add') {
        await api.post('/users', form);
        setAlert({ type: 'success', msg: 'Anggota berhasil ditambahkan' });
      } else {
        await api.put(`/users/${modal.data.id}`, form);
        setAlert({ type: 'success', msg: 'Data berhasil diperbarui' });
      }
      closeModal();
      fetch();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Terjadi kesalahan' });
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (u) => {
    const act = u.status === 'aktif' ? 'nonaktifkan' : 'aktifkan';
    if (!confirm(`${act} anggota ${u.nama}?`)) return;
    try {
      if (u.status === 'aktif') await api.delete(`/users/${u.id}`);
      else await api.put(`/users/${u.id}`, { ...u, status: 'aktif' });
      fetch();
    } catch {}
  };

  const filtered = data.filter(d =>
    d.nama?.toLowerCase().includes(search.toLowerCase()) ||
    d.username?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Data Anggota"
        desc={`Total ${data.filter(d => d.status === 'aktif').length} anggota aktif`}
        action={
          <button onClick={openAdd} className="btn-primary flex items-center gap-1.5">
            <Plus size={15} /> Tambah Anggota
          </button>
        }
      />

      {alert.msg && (
        <div className="mb-4">
          <Alert type={alert.type} message={alert.msg} onClose={() => setAlert({ type: '', msg: '' })} />
        </div>
      )}

      <div className="card">
        {/* Search */}
        <div className="p-4 border-b border-gray-100">
          <div className="relative max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-8"
              placeholder="Cari nama atau username..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <Table
            headers={['Nama', 'Username', 'Role', 'No. HP', 'Bergabung', 'Status', '']}
            empty={filtered.length === 0 ? <EmptyState icon={Users} title="Tidak ada data" desc="Tambahkan anggota baru" /> : null}
          >
            {filtered.map(u => (
              <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <Td>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-brand-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-semibold text-brand-600">{u.nama[0]?.toUpperCase()}</span>
                    </div>
                    <span className="font-medium text-gray-900">{u.nama}</span>
                  </div>
                </Td>
                <Td><span className="font-mono text-xs text-gray-500">{u.username}</span></Td>
                <Td>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                    {roleLabel[u.role] || u.role}
                  </span>
                </Td>
                <Td>{u.nomor_hp || '-'}</Td>
                <Td>{u.tanggal_bergabung ? new Date(u.tanggal_bergabung).toLocaleDateString('id-ID') : '-'}</Td>
                <Td>
                  <span className={u.status === 'aktif' ? 'badge-lunas' : 'badge-belum'}>
                    {u.status}
                  </span>
                </Td>
                <Td>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(u)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500" title="Edit">
                      <Edit2 size={13} />
                    </button>
                    <button onClick={() => toggleStatus(u)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500" title={u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}>
                      {u.status === 'aktif' ? <UserX size={13} /> : <UserCheck size={13} />}
                    </button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {/* Modal Tambah/Edit */}
      <Modal
        open={modal.open}
        onClose={closeModal}
        title={modal.mode === 'add' ? 'Tambah Anggota Baru' : 'Edit Data Anggota'}
        size="lg"
      >
        {alert.msg && modal.open && (
          <div className="mb-4">
            <Alert type={alert.type} message={alert.msg} onClose={() => setAlert({ type: '', msg: '' })} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Nama Lengkap *</label>
            <input className="input" value={form.nama} onChange={e => setForm(f => ({ ...f, nama: e.target.value }))} />
          </div>
          <div>
            <label className="label">Username *</label>
            <input className="input" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              disabled={modal.mode === 'edit'} />
          </div>
          <div>
            <label className="label">{modal.mode === 'add' ? 'Password *' : 'Password Baru (kosongkan jika tidak ganti)'}</label>
            <input className="input" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          </div>
          <div>
            <label className="label">Role *</label>
            <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
              {ROLES.map(r => <option key={r} value={r}>{roleLabel[r] || r}</option>)}
            </select>
          </div>
          <div>
            <label className="label">No. HP</label>
            <input className="input" value={form.nomor_hp || ''} onChange={e => setForm(f => ({ ...f, nomor_hp: e.target.value }))} />
          </div>
          <div>
            <label className="label">Tanggal Lahir</label>
            <input className="input" type="date" value={form.tanggal_lahir || ''} onChange={e => setForm(f => ({ ...f, tanggal_lahir: e.target.value }))} />
          </div>
          <div>
            <label className="label">Jenis Kelamin</label>
            <select className="input" value={form.jenis_kelamin || 'L'} onChange={e => setForm(f => ({ ...f, jenis_kelamin: e.target.value }))}>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          {modal.mode === 'edit' && (
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          )}
          <div className="col-span-2">
            <label className="label">Alamat</label>
            <textarea className="input" rows={2} value={form.alamat || ''} onChange={e => setForm(f => ({ ...f, alamat: e.target.value }))} />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100">
          <button className="btn-secondary" onClick={closeModal}>Batal</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
