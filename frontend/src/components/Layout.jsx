import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, HeartHandshake, Receipt, Gift,
  BookOpen, FileBarChart, LogOut, User, ChevronRight, Heart
} from 'lucide-react';

const navAdmin = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/anggota', icon: Users, label: 'Anggota' },
  { to: '/admin/sumbangan-kematian', icon: Heart, label: 'Sumbangan Kematian' },
  { to: '/admin/iuran', icon: Receipt, label: 'Iuran Bulanan' },
  { to: '/admin/pemberian-sumbangan', icon: Gift, label: 'Pemberian Sumbangan' },
  { to: '/admin/nama-meninggal', icon: BookOpen, label: 'Nama Meninggal' },
  { to: '/admin/laporan', icon: FileBarChart, label: 'Laporan Keuangan' },
];

const navAnggota = [
  { to: '/anggota', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/anggota/tagihan', icon: Receipt, label: 'Tagihan Iuran' },
  { to: '/anggota/profil', icon: User, label: 'Informasi Pribadi' },
];

const navKetua = [
  { to: '/ketua', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/ketua/tagihan', icon: Receipt, label: 'Tagihan Iuran' },
  { to: '/ketua/profil', icon: User, label: 'Informasi Pribadi' },
  { to: '/ketua/laporan', icon: FileBarChart, label: 'Laporan Keuangan' },
];

const navMap = { admin: navAdmin, anggota: navAnggota, ketua: navKetua, pengurus: navAnggota, orang_tua: navAnggota };

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const navItems = navMap[user?.role] || navAnggota;

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col flex-shrink-0">
        {/* Logo */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
              <HeartHandshake size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Yayasan Sosial Terempa</p>
              <p className="text-[10px] text-gray-400">Sistem Manajemen Keanggotaan</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${isActive
                  ? 'bg-brand-50 text-brand-600 font-medium'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <Icon size={16} />
              <span className="flex-1">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User info */}
        <div className="p-3 border-t border-gray-100">
          <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50">
            <div className="w-7 h-7 bg-brand-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-brand-600">{user?.nama?.[0]?.toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-800 truncate">{user?.nama}</p>
              <p className="text-[10px] text-gray-400 capitalize">{user?.role}</p>
            </div>
            <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
