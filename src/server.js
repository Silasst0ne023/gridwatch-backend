import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { requireAuth } from './auth.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());

// Never include password_hash in this list
const PUBLIC = 'id, name, email, area, backup_type, role';
const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

app.post('/api/register', async (req, res) => {
  const name = clean(req.body?.name);
  const email = clean(req.body?.email).toLowerCase();
  const area = clean(req.body?.area);
  const password = req.body?.password;
  const backup = req.body?.backup_type || 'none';

  if (!name || !email.includes('@') || !area || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Name, email, area and a password of 8+ characters are required' });
  }

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, area, backup_type)
     VALUES ($1, $2, $3, $4, $5) RETURNING ${PUBLIC}`,
    [name, email, hash, area, backup]
  );
  res.status(201).json({ token: sign(rows[0].id), user: rows[0] });
});

app.post('/api/login', async (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const ok = rows[0] && (await bcrypt.compare(String(req.body?.password ?? ''), rows[0].password_hash));
  if (!ok) return res.status(401).json({ error: 'Wrong email or password' });
  const { password_hash, created_at, ...user } = rows[0];
  res.json({ token: sign(user.id), user });
});

app.get('/api/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query(`SELECT ${PUBLIC} FROM users WHERE id = $1`, [req.userId]);
  if (!rows[0]) return res.status(404).json({ error: 'User not found' });
  res.json(rows[0]);
});

app.put('/api/me', requireAuth, async (req, res) => {
  const name = clean(req.body?.name);
  const area = clean(req.body?.area);
  const backup = req.body?.backup_type;
  if (!name || !area || !backup) {
    return res.status(400).json({ error: 'Name, area and backup type are required' });
  }
  const { rows } = await pool.query(
    `UPDATE users SET name = $1, area = $2, backup_type = $3 WHERE id = $4 RETURNING ${PUBLIC}`,
    [name, area, backup, req.userId]
  );
  if (!rows[0]) return res.status(404).json({ error: 'User not found' });
  res.json(rows[0]);
});

// Express 5 sends errors from async routes here
app.use((err, req, res, next) => {
  if (err.code === '23505') return res.status(409).json({ error: 'That email is already registered' });
  if (err.code === '23514') return res.status(400).json({ error: 'Invalid option' });
  console.error(err);
  res.status(err.status || 500).json({ error: 'Something went wrong' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API on port ${port}`));
