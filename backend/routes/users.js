const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/users - semua anggota
router.get('/', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nama, username, role, nomor_hp, alamat, tanggal_lahir, jenis_kelamin, tanggal_bergabung, status, created_at FROM users ORDER BY nama ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/users/stats - statistik
router.get('/stats', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const [total] = await db.query('SELECT COUNT(*) as total FROM users WHERE status = "aktif"');
    const [byRole] = await db.query('SELECT role, COUNT(*) as total FROM users WHERE status = "aktif" GROUP BY role');
    const [newThisMonth] = await db.query(
      'SELECT COUNT(*) as total FROM users WHERE MONTH(tanggal_bergabung) = MONTH(CURDATE()) AND YEAR(tanggal_bergabung) = YEAR(CURDATE())'
    );
    res.json({ total: total[0].total, byRole, newThisMonth: newThisMonth[0].total });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/users/:id
router.get('/:id', auth(), async (req, res) => {
  try {
    const userId = req.params.id;
    // Anggota hanya bisa lihat data diri sendiri
    if (req.user.role === 'anggota' && req.user.id != userId) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    const [rows] = await db.query(
      'SELECT id, nama, username, role, nomor_hp, alamat, tanggal_lahir, jenis_kelamin, tanggal_bergabung, status FROM users WHERE id = ?',
      [userId]
    );
    if (!rows.length) return res.status(404).json({ message: 'User tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/users - tambah anggota
router.post('/', auth(['admin']), async (req, res) => {
  try {
    const { nama, username, password, role, nomor_hp, alamat, tanggal_lahir, jenis_kelamin } = req.body;
    if (!nama || !username || !password || !role) {
      return res.status(400).json({ message: 'Nama, username, password, dan role wajib diisi' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (nama, username, password, role, nomor_hp, alamat, tanggal_lahir, jenis_kelamin, tanggal_bergabung) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE())',
      [nama, username, hash, role, nomor_hp, alamat, tanggal_lahir || null, jenis_kelamin]
    );
    res.status(201).json({ message: 'Anggota berhasil ditambahkan', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Username sudah digunakan' });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/users/:id - edit anggota
router.put('/:id', auth(['admin']), async (req, res) => {
  try {
    const { nama, role, nomor_hp, alamat, tanggal_lahir, jenis_kelamin, status, password } = req.body;
    let query = 'UPDATE users SET nama=?, role=?, nomor_hp=?, alamat=?, tanggal_lahir=?, jenis_kelamin=?, status=?';
    let params = [nama, role, nomor_hp, alamat, tanggal_lahir || null, jenis_kelamin, status];

    if (password) {
      const hash = await bcrypt.hash(password, 10);
      query += ', password=?';
      params.push(hash);
    }

    query += ' WHERE id=?';
    params.push(req.params.id);

    await db.query(query, params);
    res.json({ message: 'Data anggota berhasil diperbarui' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/users/:id - nonaktifkan anggota
router.delete('/:id', auth(['admin']), async (req, res) => {
  try {
    await db.query('UPDATE users SET status = "nonaktif" WHERE id = ?', [req.params.id]);
    res.json({ message: 'Anggota berhasil dinonaktifkan' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
