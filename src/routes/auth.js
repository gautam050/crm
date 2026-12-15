const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeToken(employee) {
  return jwt.sign(
    { id: employee.id, email: employee.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email and password are required' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Invalid email' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();

    const existing = await pool.query('SELECT id FROM employees WHERE email = $1', [cleanEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO employees (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name.trim(), cleanEmail, hash]
    );

    const employee = result.rows[0];
    res.status(201).json({ employee, token: makeToken(employee) });
  } catch (err) {
    console.error('register error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const result = await pool.query('SELECT * FROM employees WHERE email = $1', [
      email.trim().toLowerCase(),
    ]);
    const employee = result.rows[0];

    // same message for both cases so we don't leak which emails exist
    if (!employee || !(await bcrypt.compare(password, employee.password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      employee: { id: employee.id, name: employee.name, email: employee.email },
      token: makeToken(employee),
    });
  } catch (err) {
    console.error('login error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

module.exports = router;
