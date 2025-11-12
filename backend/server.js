const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Database = require('better-sqlite3');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'cambiala_por_una_muy_secreta';
const dbFile = process.env.DB_FILE || path.join(__dirname, 'loyalty.db');
const DatabaseLib = require('better-sqlite3');
const db = new DatabaseLib(dbFile);

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE,
  password TEXT,
  role TEXT CHECK(role IN ('admin','cashier')) NOT NULL DEFAULT 'cashier'
);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  phone TEXT,
  points INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER,
  date INTEGER,
  amount REAL,
  points INTEGER,
  note TEXT,
  FOREIGN KEY(customer_id) REFERENCES customers(id)
);
`);

const row = db.prepare('SELECT COUNT(*) as c FROM users').get();
if (row.c === 0) {
  const passHash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('admin', passHash, 'admin');
  console.log('Usuario admin creado: usuario=\"admin\" contraseña=\"admin123\" (cámbiala)');
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token inválido' });
    req.user = user;
    next();
  });
}
function authorizeRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'No autorizado' });
    if (req.user.role !== role && req.user.role !== 'admin') return res.status(403).json({ message: 'Acceso denegado' });
    next();
  };
}

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'Usuario y contraseña son requeridos' });
  const user = db.prepare('SELECT id, username, password, role FROM users WHERE username = ?').get(username);
  if (!user) return res.status(401).json({ message: 'Credenciales inválidas' });
  const match = bcrypt.compareSync(password, user.password);
  if (!match) return res.status(401).json({ message: 'Credenciales inválidas' });
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

app.post('/api/auth/register', authenticateToken, authorizeRole('admin'), (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'Faltan campos' });
  const hash = bcrypt.hashSync(password, 10);
  try {
    const info = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hash, role || 'cashier');
    res.json({ id: info.lastInsertRowid, username, role: role || 'cashier' });
  } catch (err) {
    res.status(400).json({ message: 'Usuario ya existe' });
  }
});

app.get('/api/customers', authenticateToken, (req, res) => {
  const rows = db.prepare('SELECT * FROM customers ORDER BY id DESC').all();
  res.json(rows);
});
app.post('/api/customers', authenticateToken, authorizeRole('admin'), (req, res) => {
  const { name, phone } = req.body;
  const info = db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)').run(name, phone);
  res.json({ id: info.lastInsertRowid, name, phone, points: 0 });
});

app.post('/api/purchases', authenticateToken, (req, res) => {
  const { customerId, amount, note, pointsPerCurrency } = req.body;
  if (!customerId || amount == null) return res.status(400).json({ message: 'Campos faltantes' });
  const points = Math.floor(amount / (pointsPerCurrency || 10));
  db.prepare('INSERT INTO history (customer_id, date, amount, points, note) VALUES (?, ?, ?, ?, ?)').run(customerId, Date.now(), amount, points, note || 'Compra');
  db.prepare('UPDATE customers SET points = points + ? WHERE id = ?').run(points, customerId);
  res.json({ ok: true, pointsAdded: points });
});

app.post('/api/redeem', authenticateToken, (req, res) => {
  const { customerId, pointsToRedeem } = req.body;
  if (!customerId || !pointsToRedeem) return res.status(400).json({ message: 'Campos faltantes' });
  const cust = db.prepare('SELECT points FROM customers WHERE id = ?').get(customerId);
  if (!cust) return res.status(404).json({ message: 'Cliente no encontrado' });
  if (cust.points < pointsToRedeem) return res.status(400).json({ message: 'Puntos insuficientes' });
  db.prepare('UPDATE customers SET points = points - ? WHERE id = ?').run(pointsToRedeem, customerId);
  db.prepare('INSERT INTO history (customer_id, date, amount, points, note) VALUES (?, ?, ?, ?, ?)').run(customerId, Date.now(), 0, -pointsToRedeem, `Redención ${pointsToRedeem}`);
  res.json({ ok: true });
});

app.get('/api/customers/:id/history', authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  const rows = db.prepare('SELECT * FROM history WHERE customer_id = ? ORDER BY date DESC').all(id);
  res.json(rows);
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
