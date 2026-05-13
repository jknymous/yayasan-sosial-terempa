const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'yayasan_secret_key_2024';

const auth = (roles = []) => {
  return (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Token tidak ditemukan' });

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      if (roles.length && !roles.includes(decoded.role)) {
        return res.status(403).json({ message: 'Akses ditolak' });
      }
      next();
    } catch {
      res.status(401).json({ message: 'Token tidak valid' });
    }
  };
};

module.exports = auth;
