export const formatRupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0);

export const namaBulan = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export const formatBulanTahun = (bulan, tahun) => `${namaBulan[bulan]} ${tahun}`;

export const roleLabel = {
  admin: 'Admin',
  ketua: 'Ketua',
  anggota: 'Anggota',
  pengurus: 'Pengurus',
  orang_tua: 'Orang Tua / Wanita'
};

export const statusLabel = {
  lunas: 'Lunas',
  bayar_sebagian: 'Bayar Sebagian',
  belum_bayar: 'Belum Bayar'
};

export const statusClass = {
  lunas: 'badge-lunas',
  bayar_sebagian: 'badge-sebagian',
  belum_bayar: 'badge-belum'
};
