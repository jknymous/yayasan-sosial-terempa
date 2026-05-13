import { useEffect, useState } from 'react';
import { User, Phone, MapPin, Calendar, Shield } from 'lucide-react';
import { PageHeader, Spinner } from '../../components/UI';
import { roleLabel } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
      <Icon size={14} className="text-gray-500" />
    </div>
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-medium text-gray-900 mt-0.5">{value || '-'}</p>
    </div>
  </div>
);

export default function ProfilAnggota() {
  const { user } = useAuth();
  const [profil, setProfil] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/users/${user.id}`).then(r => setProfil(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <div>
      <PageHeader title="Informasi Pribadi" desc="Data diri Anda di yayasan" />

      <div className="max-w-lg">
        {/* Avatar */}
        <div className="card p-6 mb-4">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-16 h-16 bg-brand-100 rounded-2xl flex items-center justify-center">
              <span className="text-2xl font-bold text-brand-600">{profil?.nama?.[0]?.toUpperCase()}</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{profil?.nama}</h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-brand-50 text-brand-600 mt-1">
                {roleLabel[profil?.role] || profil?.role}
              </span>
            </div>
          </div>

          <InfoRow icon={User} label="Username" value={profil?.username} />
          <InfoRow icon={Shield} label="Role" value={roleLabel[profil?.role] || profil?.role} />
          <InfoRow icon={Phone} label="No. HP" value={profil?.nomor_hp} />
          <InfoRow icon={MapPin} label="Alamat" value={profil?.alamat} />
          <InfoRow
            icon={Calendar}
            label="Tanggal Lahir"
            value={profil?.tanggal_lahir ? new Date(profil.tanggal_lahir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : null}
          />
          <InfoRow
            icon={Calendar}
            label="Bergabung Sejak"
            value={profil?.tanggal_bergabung ? new Date(profil.tanggal_bergabung).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : null}
          />
          <InfoRow
            icon={User}
            label="Jenis Kelamin"
            value={profil?.jenis_kelamin === 'L' ? 'Laki-laki' : profil?.jenis_kelamin === 'P' ? 'Perempuan' : null}
          />
        </div>

        <p className="text-xs text-gray-400 text-center">Untuk mengubah data, hubungi administrator yayasan</p>
      </div>
    </div>
  );
}
