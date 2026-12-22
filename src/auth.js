import jwt from 'jsonwebtoken';
import { pool } from './db.js';

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return res.status(401).json({ error: 'Please log in' });
  }
  next();
}

// Use after requireAuth. Reads the role from the database, so changes apply at once.
export async function requireAdmin(req, res, next) {
  const { rows } = await pool.query('SELECT role FROM users WHERE id = $1', [req.userId]);
  if (rows[0]?.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
}
