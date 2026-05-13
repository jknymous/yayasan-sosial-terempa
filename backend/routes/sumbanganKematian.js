const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/sumbangan-kematian
router.get('/', auth(), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT sk.*, u.nama as created_by_nama,
        (SELECT COUNT(*) FROM pemberian_sumbangan ps WHERE ps.sumbangan_kematian_id = sk.id) as jumlah_pemberian
       FROM sumbangan_kematian sk
       LEFT JOIN users u ON sk.created_by = u.id
       ORDER BY sk.tahun DESC, sk.bulan DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/sumbangan-kematian/:bulan/:tahun
router.get('/:bulan/:tahun', auth(), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM sumbangan_kematian WHERE bulan = ? AND tahun = ?',
      [req.params.bulan, req.params.tahun]
    );
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/sumbangan-kematian
router.post('/', auth(['admin']), async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { bulan, tahun, nama_meninggal_1, nominal_1, nama_meninggal_2, nominal_2, nama_meninggal_3, nominal_3 } = req.body;

    const total = (parseFloat(nominal_1) || 0) + (parseFloat(nominal_2) || 0) + (parseFloat(nominal_3) || 0);

    // upsert sumbangan kematian
    const [existing] = await conn.query('SELECT id FROM sumbangan_kematian WHERE bulan = ? AND tahun = ?', [bulan, tahun]);

    let skId;
    if (existing.length) {
      await conn.query(
        'UPDATE sumbangan_kematian SET nama_meninggal_1=?, nominal_1=?, nama_meninggal_2=?, nominal_2=?, nama_meninggal_3=?, nominal_3=?, total_nominal=?, created_by=? WHERE bulan=? AND tahun=?',
        [nama_meninggal_1 || null, nominal_1 || 0, nama_meninggal_2 || null, nominal_2 || 0, nama_meninggal_3 || null, nominal_3 || 0, total, req.user.id, bulan, tahun]
      );
      skId = existing[0].id;
    } else {
      const [result] = await conn.query(
        'INSERT INTO sumbangan_kematian (bulan, tahun, nama_meninggal_1, nominal_1, nama_meninggal_2, nominal_2, nama_meninggal_3, nominal_3, total_nominal, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [bulan, tahun, nama_meninggal_1 || null, nominal_1 || 0, nama_meninggal_2 || null, nominal_2 || 0, nama_meninggal_3 || null, nominal_3 || 0, total, req.user.id]
      );
      skId = result.insertId;
    }

    // update semua iuran bulanan anggota untuk bulan/tahun ini
    // hanya role (anggota) yang kena sumbangan kematian
    const [anggota] = await conn.query('SELECT id FROM users WHERE role = "anggota" AND status = "aktif"');
    for (const a of anggota) {
      await conn.query(
        `UPDATE iuran_bulanan SET sumbangan_kematian_id=?, total_sumbangan_kematian=?, total_tagihan = iuran_pokok + ?
          WHERE user_id=? AND bulan=? AND tahun=?`,
        [skId, total, total, a.id, bulan, tahun]
      );
    }

    await conn.commit();
    res.json({ message: 'Sumbangan kematian berhasil disimpan', id: skId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    conn.release();
  }
});

// GET /api/sumbangan-kematian/:id/status-pemberian
router.get('/:id/status-pemberian', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const [sk] = await db.query('SELECT * FROM sumbangan_kematian WHERE id = ?', [req.params.id]);
    if (!sk.length) return res.status(404).json({ message: 'Data tidak ditemukan' });

    const data = sk[0];
    const orang = [];
    ['1', '2', '3'].forEach(n => {
      if (data[`nama_meninggal_${n}`]) {
        orang.push({ nama: data[`nama_meninggal_${n}`], nominal: data[`nominal_${n}`] });
      }
    });

    const [pemberian] = await db.query(
      'SELECT * FROM pemberian_sumbangan WHERE sumbangan_kematian_id = ?',
      [req.params.id]
    );

    res.json({ sumbangan: data, orang_meninggal: orang, pemberian });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
