const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/iuran - (Admin) semua iuran bulan/tahun tertentu
router.get('/', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const { bulan, tahun } = req.query;
    let query = `
      SELECT ib.*, u.nama, u.role, u.nomor_hp,
        COALESCE(ib.kredit, 0) as kredit_tersedia
      FROM iuran_bulanan ib
      JOIN users u ON ib.user_id = u.id
      WHERE u.status = 'aktif'
    `;
    const params = [];
    if (bulan) { query += ' AND ib.bulan = ?'; params.push(bulan); }
    if (tahun) { query += ' AND ib.tahun = ?'; params.push(tahun); }
    query += ' ORDER BY u.nama ASC';
    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/iuran/generate - (Admin) generate tagihan perbulan untuk semua anggota yg aktif
router.post('/generate', auth(['admin']), async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { bulan, tahun } = req.body;

    // cek sumbangan kematian bulan ini
    const [sk] = await conn.query('SELECT * FROM sumbangan_kematian WHERE bulan=? AND tahun=?', [bulan, tahun]);
    const skData = sk[0] || null;

    // ambil semua anggota aktif
    const [anggota] = await conn.query('SELECT id, role FROM users WHERE status = "aktif" AND role NOT IN ("admin")');

    let created = 0;
    for (const a of anggota) {
      // cek apakah sudah ada tagihan bulan ini
      const [existing] = await conn.query('SELECT id FROM iuran_bulanan WHERE user_id=? AND bulan=? AND tahun=?', [a.id, bulan, tahun]);
      if (existing.length) continue;

      const iuranPokok = 6000;
      // hanya role (anggota) yang kena sumbangan kematian
      const sumbanganKematian = (a.role === 'anggota' && skData) ? parseFloat(skData.total_nominal) : 0;
      const totalTagihan = iuranPokok + sumbanganKematian;

      // ambil kredit dari bulan sebelumnya
      let bulanPrev = parseInt(bulan) - 1;
      let tahunPrev = parseInt(tahun);
      if (bulanPrev === 0) { bulanPrev = 12; tahunPrev--; }
      const [prevIuran] = await conn.query('SELECT kredit, sisa_hutang FROM iuran_bulanan WHERE user_id=? AND bulan=? AND tahun=?', [a.id, bulanPrev, tahunPrev]);
      const kreditAwal = prevIuran.length ? parseFloat(prevIuran[0].kredit || 0) : 0;

      await conn.query(
        `INSERT INTO iuran_bulanan (user_id, bulan, tahun, iuran_pokok, sumbangan_kematian_id, total_sumbangan_kematian, total_tagihan, total_bayar, sisa_hutang, kredit, status)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [a.id, bulan, tahun, iuranPokok, skData?.id || null, sumbanganKematian, totalTagihan, 0, totalTagihan, 0, 'belum_bayar']
      );
      created++;
    }

    await conn.commit();
    res.json({ message: `Berhasil generate ${created} tagihan`, bulan, tahun });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    conn.release();
  }
});

// GET /api/iuran/me - (Semua) tagihan untuk semua anggota yang login
router.get('/me', auth(), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ib.*, sk.nama_meninggal_1, sk.nama_meninggal_2, sk.nama_meninggal_3
        FROM iuran_bulanan ib
        LEFT JOIN sumbangan_kematian sk ON ib.sumbangan_kematian_id = sk.id
        WHERE ib.user_id = ?
        ORDER BY ib.tahun DESC, ib.bulan DESC`,
      [req.user.id]
    );
    const totalHutang = rows.reduce((sum, r) => sum + parseFloat(r.sisa_hutang || 0), 0);
    const totalKredit = rows.length ? parseFloat(rows[0].kredit || 0) : 0;
    res.json({ tagihan: rows, totalHutang, totalKredit });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/iuran/user/:userId - (Admin) tagihan per user
router.get('/user/:userId', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ib.*, sk.nama_meninggal_1, sk.nama_meninggal_2, sk.nama_meninggal_3
       FROM iuran_bulanan ib
       LEFT JOIN sumbangan_kematian sk ON ib.sumbangan_kematian_id = sk.id
       WHERE ib.user_id = ?
       ORDER BY ib.tahun DESC, ib.bulan DESC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/iuran/:id/bayar - (Admin) proses pembayaran
router.post('/:id/bayar', auth(['admin']), async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { jumlah_bayar, catatan } = req.body;
    const bayar = parseFloat(jumlah_bayar);

    const [iurans] = await conn.query('SELECT * FROM iuran_bulanan WHERE id = ?', [req.params.id]);
    if (!iurans.length) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });

    const iuran = iurans[0];
    const kreditLama = parseFloat(iuran.kredit || 0);
    const sisaHutang = parseFloat(iuran.sisa_hutang || 0);
    const totalBayarLama = parseFloat(iuran.total_bayar || 0);

    // hitung pembayaran (kredit + bayar baru)
    const totalEfektif = kreditLama + bayar;
    let kreditBaru = 0;
    let sisaHutangBaru = 0;
    let totalBayarBaru = totalBayarLama + bayar;
    let status;

    if (totalEfektif >= parseFloat(iuran.total_tagihan)) {
      // lunas, sisanya jadi kredit
      kreditBaru = totalEfektif - parseFloat(iuran.total_tagihan);
      sisaHutangBaru = 0;
      status = 'lunas';
    } else {
      // masih ada sisa hutang
      sisaHutangBaru = parseFloat(iuran.total_tagihan) - totalEfektif;
      kreditBaru = 0;
      status = 'bayar_sebagian';
    }

    // update iuran
    await conn.query(
      'UPDATE iuran_bulanan SET total_bayar=?, sisa_hutang=?, kredit=?, status=? WHERE id=?',
      [totalBayarBaru, sisaHutangBaru, kreditBaru, status, iuran.id]
    );

    // catat transaksi
    await conn.query(
      'INSERT INTO transaksi_pembayaran (iuran_id, user_id, jumlah_bayar, catatan, diterima_oleh) VALUES (?,?,?,?,?)',
      [iuran.id, iuran.user_id, bayar, catatan || null, req.user.id]
    );

    // jika ada kredit, carry over ke bulan berikutnya jika sudah di generare
    if (kreditBaru > 0) {
      let bulanNext = parseInt(iuran.bulan) + 1;
      let tahunNext = parseInt(iuran.tahun);
      if (bulanNext === 13) { bulanNext = 1; tahunNext++; }
      await conn.query(
        'UPDATE iuran_bulanan SET kredit=? WHERE user_id=? AND bulan=? AND tahun=?',
        [kreditBaru, iuran.user_id, bulanNext, tahunNext]
      );
    }

    await conn.commit();
    res.json({ message: 'Pembayaran berhasil dicatat', status, kreditBaru, sisaHutangBaru });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    conn.release();
  }
});

// GET /api/iuran/dashboard-stats
router.get('/dashboard-stats', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const bulan = req.query.bulan || new Date().getMonth() + 1;
    const tahun = req.query.tahun || new Date().getFullYear();

    const [stats] = await db.query(`
      SELECT
        COUNT(*) as total_tagihan,
        SUM(CASE WHEN status='lunas' THEN 1 ELSE 0 END) as sudah_lunas,
        SUM(CASE WHEN status='bayar_sebagian' THEN 1 ELSE 0 END) as bayar_sebagian,
        SUM(CASE WHEN status='belum_bayar' THEN 1 ELSE 0 END) as belum_bayar,
        SUM(total_tagihan) as total_tagihan_nominal,
        SUM(total_bayar) as total_terkumpul,
        SUM(sisa_hutang) as total_tunggakan
      FROM iuran_bulanan WHERE bulan=? AND tahun=?
    `, [bulan, tahun]);

    res.json(stats[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
