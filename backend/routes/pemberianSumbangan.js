const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/pemberian-sumbangan
router.get('/', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT ps.*, sk.bulan, sk.tahun, u.nama as created_by_nama
      FROM pemberian_sumbangan ps
      JOIN sumbangan_kematian sk ON ps.sumbangan_kematian_id = sk.id
      LEFT JOIN users u ON ps.created_by = u.id
      ORDER BY ps.tanggal_pemberian DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/pemberian-sumbangan
router.post('/', auth(['admin']), async (req, res) => {
  try {
    const { sumbangan_kematian_id, nama_penerima, nominal_diberikan, tanggal_pemberian, keterangan } = req.body;
    if (!sumbangan_kematian_id || !nama_penerima || !nominal_diberikan || !tanggal_pemberian) {
      return res.status(400).json({ message: 'Semua field wajib diisi' });
    }

    const [result] = await db.query(
      'INSERT INTO pemberian_sumbangan (sumbangan_kematian_id, nama_penerima, nominal_diberikan, tanggal_pemberian, keterangan, created_by) VALUES (?,?,?,?,?,?)',
      [sumbangan_kematian_id, nama_penerima, nominal_diberikan, tanggal_pemberian, keterangan || null, req.user.id]
    );
    res.status(201).json({ message: 'Pemberian sumbangan berhasil dicatat', id: result.insertId });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/pemberian-sumbangan/nama-meninggal - mengambil semua nama orang meninggal dari sumbangan kematian
router.get('/nama-meninggal', auth(['admin']), async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, bulan, tahun, nama_meninggal_1, nominal_1, nama_meninggal_2, nominal_2, nama_meninggal_3, nominal_3
      FROM sumbangan_kematian
      ORDER BY tahun DESC, bulan DESC
    `);

    // memasukkan ke list nama
    const hasil = [];
    for (const r of rows) {
      ['1', '2', '3'].forEach(n => {
        if (r[`nama_meninggal_${n}`]) {
          hasil.push({
            sumbangan_kematian_id: r.id,
            bulan: r.bulan,
            tahun: r.tahun,
            nama: r[`nama_meninggal_${n}`],
            nominal: r[`nominal_${n}`]
          });
        }
      });
    }
    res.json(hasil);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
