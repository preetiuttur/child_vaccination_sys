const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Add a new child profile
router.post("/", async (req, res) => {
  try {
    console.log("📥 Incoming child data:", req.body);

    const {
      name,
      dob,
      gender,
      guardian,
      contact,
      id_proof
    } = req.body;

    const parent_id = 1; // TEMP — Replace with token-based logic later

    if (!name || !dob || !gender || !guardian || !contact || !id_proof) {
      return res.status(400).json({ error: "All fields are required." });
    }

    const [result] = await pool.query(
      `INSERT INTO children (name, dob, gender, guardian, contact, id_proof, parent_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, dob, gender, guardian, contact, id_proof, parent_id]
    );

    console.log("✅ Child added successfully:", result.insertId);
    res.json({ message: "Child added", id: result.insertId });

  } catch (err) {
    console.error("❌ DB error while adding child:", err);
    res.status(500).json({
      error: "Failed to add child",
      details: err.message
    });
  }
});


// Get all children of a parent
router.get('/parent/:id', async (req, res) => {
  const { id } = req.params;
  console.log("📥 Fetching children for parent ID:", id);

  try {
    const [children] = await pool.query(
      'SELECT * FROM children WHERE parent_id = ?',
      [id]
    );

    console.log("✅ Children result:", children);
    res.json(children);
  } catch (err) {
    console.error("❌ DB error in children route:", err);
    res.status(500).json({
      error: 'Failed to fetch children',
      details: err.message
    });
  }
});

module.exports = router;
