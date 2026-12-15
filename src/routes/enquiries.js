const express = require('express');
const { pool } = require('../db');
const authenticate = require('../middleware/auth');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


router.post('/', async (req, res) => {
  try {
    const { name, email, phone, course_interest, message } = req.body;

    if (!name || !email || !course_interest) {
      return res.status(400).json({ message: 'name, email and course_interest are required' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Invalid email' });
    }

    const result = await pool.query(
      `INSERT INTO enquiries (name, email, phone, course_interest, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, course_interest, created_at`,
      [name.trim(), email.trim().toLowerCase(), phone || null, course_interest.trim(), message || null]
    );

    res.status(201).json({ message: 'Enquiry submitted', enquiry: result.rows[0] });
  } catch (err) {
    console.error('create enquiry error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

router.use(authenticate);


router.get('/unclaimed', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM enquiries WHERE claimed_by IS NULL ORDER BY created_at DESC'
    );
    res.json({ count: result.rows.length, enquiries: result.rows });
  } catch (err) {
    console.error('unclaimed error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

router.get('/my', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM enquiries WHERE claimed_by = $1 ORDER BY claimed_at DESC',
      [req.user.id]
    );
    res.json({ count: result.rows.length, enquiries: result.rows });
  } catch (err) {
    console.error('my enquiries error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

router.post('/:id/claim', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: 'Invalid enquiry id' });
    }

    const result = await pool.query(
      `UPDATE enquiries
       SET claimed_by = $1, claimed_at = NOW()
       WHERE id = $2 AND claimed_by IS NULL
       RETURNING *`,
      [req.user.id, id]
    );

    if (result.rows.length > 0) {
      return res.json({ message: 'Enquiry claimed', enquiry: result.rows[0] });
    }

    
    const check = await pool.query('SELECT id FROM enquiries WHERE id = $1', [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Enquiry not found' });
    }
    res.status(409).json({ message: 'Enquiry is already claimed' });
  } catch (err) {
    console.error('claim error:', err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

module.exports = router;
