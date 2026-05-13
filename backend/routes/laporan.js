const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');

// GET /api/laporan/bulanan
router.get('/bulanan', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const { bulan, tahun } = req.query;
    if (!bulan || !tahun) return res.status(400).json({ message: 'Bulan dan tahun wajib diisi' });

    // pemasukan (iuran terkumpul)
    const [pemasukan] = await db.query(`
      SELECT SUM(total_bayar) as total_pemasukan, COUNT(*) as jumlah_transaksi
      FROM iuran_bulanan WHERE bulan=? AND tahun=?
    `, [bulan, tahun]);

    // pengeluaran (pemberian sumbangan)
    const [pengeluaran] = await db.query(`
      SELECT SUM(ps.nominal_diberikan) as total_pengeluaran, COUNT(*) as jumlah_pemberian
      FROM pemberian_sumbangan ps
      JOIN sumbangan_kematian sk ON ps.sumbangan_kematian_id = sk.id
      WHERE sk.bulan=? AND sk.tahun=?
    `, [bulan, tahun]);

    // detail iuran per anggota
    const [detailIuran] = await db.query(`
      SELECT ib.*, u.nama, u.role
      FROM iuran_bulanan ib JOIN users u ON ib.user_id = u.id
      WHERE ib.bulan=? AND ib.tahun=?
      ORDER BY u.nama ASC
    `, [bulan, tahun]);

    // detail sumbangan kematian
    const [sk] = await db.query('SELECT * FROM sumbangan_kematian WHERE bulan=? AND tahun=?', [bulan, tahun]);

    // detail pemberian
    const [detailPemberian] = await db.query(`
      SELECT ps.* FROM pemberian_sumbangan ps
      JOIN sumbangan_kematian sk ON ps.sumbangan_kematian_id = sk.id
      WHERE sk.bulan=? AND sk.tahun=?
    `, [bulan, tahun]);

    const totalPemasukan = parseFloat(pemasukan[0].total_pemasukan || 0);
    const totalPengeluaran = parseFloat(pengeluaran[0].total_pengeluaran || 0);

    res.json({
      bulan, tahun,
      ringkasan: {
        total_pemasukan: totalPemasukan,
        total_pengeluaran: totalPengeluaran,
        saldo: totalPemasukan - totalPengeluaran,
        jumlah_anggota_bayar: pemasukan[0].jumlah_transaksi,
        jumlah_pemberian: pengeluaran[0].jumlah_pemberian
      },
      sumbangan_kematian: sk[0] || null,
      detail_iuran: detailIuran,
      detail_pemberian: detailPemberian
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/laporan/tahunan
router.get('/tahunan', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const { tahun } = req.query;
    if (!tahun) return res.status(400).json({ message: 'Tahun wajib diisi' });

    const [pemasukanPerBulan] = await db.query(`
      SELECT bulan, SUM(total_bayar) as pemasukan, SUM(sisa_hutang) as tunggakan
      FROM iuran_bulanan WHERE tahun=? GROUP BY bulan ORDER BY bulan ASC
    `, [tahun]);

    const [pengeluaranPerBulan] = await db.query(`
      SELECT sk.bulan, SUM(ps.nominal_diberikan) as pengeluaran
      FROM pemberian_sumbangan ps
      JOIN sumbangan_kematian sk ON ps.sumbangan_kematian_id = sk.id
      WHERE sk.tahun=? GROUP BY sk.bulan ORDER BY sk.bulan ASC
    `, [tahun]);

    const [totalTahun] = await db.query(`
      SELECT SUM(total_bayar) as total_pemasukan, SUM(sisa_hutang) as total_tunggakan
      FROM iuran_bulanan WHERE tahun=?
    `, [tahun]);

    const [totalPengeluaranTahun] = await db.query(`
      SELECT SUM(ps.nominal_diberikan) as total_pengeluaran
      FROM pemberian_sumbangan ps
      JOIN sumbangan_kematian sk ON ps.sumbangan_kematian_id = sk.id
      WHERE sk.tahun=?
    `, [tahun]);

    res.json({
      tahun,
      pemasukan_per_bulan: pemasukanPerBulan,
      pengeluaran_per_bulan: pengeluaranPerBulan,
      ringkasan: {
        total_pemasukan: parseFloat(totalTahun[0].total_pemasukan || 0),
        total_pengeluaran: parseFloat(totalPengeluaranTahun[0].total_pengeluaran || 0),
        total_tunggakan: parseFloat(totalTahun[0].total_tunggakan || 0),
        saldo: parseFloat(totalTahun[0].total_pemasukan || 0) - parseFloat(totalPengeluaranTahun[0].total_pengeluaran || 0)
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/laporan/keseluruhan
router.get('/keseluruhan', auth(['admin', 'ketua']), async (req, res) => {
  try {
    const [totalPemasukan] = await db.query('SELECT SUM(total_bayar) as total FROM iuran_bulanan');
    const [totalPengeluaran] = await db.query('SELECT SUM(nominal_diberikan) as total FROM pemberian_sumbangan');
    const [totalTunggakan] = await db.query('SELECT SUM(sisa_hutang) as total FROM iuran_bulanan');
    const [perTahun] = await db.query(`
      SELECT ib.tahun,
        SUM(ib.total_bayar) as pemasukan,
        SUM(ib.sisa_hutang) as tunggakan,
        COALESCE((SELECT SUM(ps.nominal_diberikan) FROM pemberian_sumbangan ps JOIN sumbangan_kematian sk ON ps.sumbangan_kematian_id = sk.id WHERE sk.tahun = ib.tahun), 0) as pengeluaran
      FROM iuran_bulanan ib
      GROUP BY ib.tahun ORDER BY ib.tahun DESC
    `);

    const tp = parseFloat(totalPemasukan[0].total || 0);
    const tpengeluaran = parseFloat(totalPengeluaran[0].total || 0);

    res.json({
      ringkasan: {
        total_pemasukan: tp,
        total_pengeluaran: tpengeluaran,
        total_tunggakan: parseFloat(totalTunggakan[0].total || 0),
        saldo_bersih: tp - tpengeluaran
      },
      per_tahun: perTahun
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
