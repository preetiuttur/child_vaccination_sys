const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Dashboard route
router.get('/', async (req, res) => {
  try {
    const [children] = await db.execute('SELECT COUNT(*) as total FROM children');
    const [dueToday] = await db.execute('SELECT COUNT(*) as count FROM vaccinations WHERE DATE(due_date) = CURDATE()');
    const [givenThisWeek] = await db.execute(`
      SELECT COUNT(*) as count 
      FROM vaccinations 
      WHERE DATE(given_date) BETWEEN DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY) AND CURDATE()
    `);
    const [completed] = await db.execute('SELECT COUNT(*) as count FROM vaccinations WHERE status = "completed"');
    const [totalVaccinations] = await db.execute('SELECT COUNT(*) as count FROM vaccinations');

    const completionRate = totalVaccinations[0].count > 0
      ? Math.round((completed[0].count / totalVaccinations[0].count) * 100)
      : 0;

    res.render('dashboard', {
      totalChildren: children[0].total,
      dueToday: dueToday[0].count,
      givenThisWeek: givenThisWeek[0].count,
      completionRate
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

module.exports = router;
