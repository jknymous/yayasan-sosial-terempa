import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';

// Admin
import AdminDashboard from './pages/admin/Dashboard';
import Anggota from './pages/admin/Anggota';
import SumbanganKematian from './pages/admin/SumbanganKematian';
import IuranBulanan from './pages/admin/IuranBulanan';
import PemberianSumbangan from './pages/admin/PemberianSumbangan';
import NamaMeninggal from './pages/admin/NamaMeninggal';
import AdminLaporan from './pages/admin/LaporanKeuangan';

// Anggota
import AnggotaDashboard from './pages/anggota/Dashboard';
import TagihanAnggota from './pages/anggota/Tagihan';
import ProfilAnggota from './pages/anggota/Profil';

// Ketua
import KetuaDashboard from './pages/ketua/Dashboard';
import KetuaTagihan from './pages/ketua/Tagihan';
import KetuaProfil from './pages/ketua/Profil';
import KetuaLaporan from './pages/ketua/LaporanKeuangan';

// Protected route wrapper
const Protected = ({ children, roles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    // Redirect ke dashboard sesuai role
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'ketua') return <Navigate to="/ketua" replace />;
    return <Navigate to="/anggota" replace />;
  }
  return <Layout>{children}</Layout>;
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={
        user ? <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'ketua' ? '/ketua' : '/anggota'} replace /> : <Login />
      } />

      {/* Admin routes */}
      <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard /></Protected>} />
      <Route path="/admin/anggota" element={<Protected roles={['admin']}><Anggota /></Protected>} />
      <Route path="/admin/sumbangan-kematian" element={<Protected roles={['admin']}><SumbanganKematian /></Protected>} />
      <Route path="/admin/iuran" element={<Protected roles={['admin']}><IuranBulanan /></Protected>} />
      <Route path="/admin/pemberian-sumbangan" element={<Protected roles={['admin']}><PemberianSumbangan /></Protected>} />
      <Route path="/admin/nama-meninggal" element={<Protected roles={['admin']}><NamaMeninggal /></Protected>} />
      <Route path="/admin/laporan" element={<Protected roles={['admin']}><AdminLaporan /></Protected>} />

      {/* Ketua routes */}
      <Route path="/ketua" element={<Protected roles={['ketua']}><KetuaDashboard /></Protected>} />
      <Route path="/ketua/tagihan" element={<Protected roles={['ketua']}><KetuaTagihan /></Protected>} />
      <Route path="/ketua/profil" element={<Protected roles={['ketua']}><KetuaProfil /></Protected>} />
      <Route path="/ketua/laporan" element={<Protected roles={['ketua']}><KetuaLaporan /></Protected>} />

      {/* Anggota routes (anggota, pengurus, orang_tua) */}
      <Route path="/anggota" element={<Protected roles={['anggota','pengurus','orang_tua']}><AnggotaDashboard /></Protected>} />
      <Route path="/anggota/tagihan" element={<Protected roles={['anggota','pengurus','orang_tua']}><TagihanAnggota /></Protected>} />
      <Route path="/anggota/profil" element={<Protected roles={['anggota','pengurus','orang_tua']}><ProfilAnggota /></Protected>} />

      {/* Fallback */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
