const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/sumbangan-kematian', require('./routes/sumbanganKematian'));
app.use('/api/iuran', require('./routes/iuran'));
app.use('/api/pemberian-sumbangan', require('./routes/pemberianSumbangan'));
app.use('/api/laporan', require('./routes/laporan'));

app.get('/', (req, res) => res.json({ message: 'Yayasan Sosial API v1.0' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
