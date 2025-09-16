const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Add a vaccine
router.post('/', async (req, res) => {
  const { name, min_age_days } = req.body;

  try {
    const [result] = await pool.query(
      'INSERT INTO vaccines (name, min_age_days) VALUES (?, ?)',
      [name, min_age_days]
    );
    res.json({ message: 'Vaccine added', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add vaccine' });
  }
});

// Get all vaccines
router.get('/', async (req, res) => {
  try {
    const [vaccines] = await pool.query('SELECT * FROM vaccines');
    res.json(vaccines);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vaccines' });
  }
});

module.exports = router;
