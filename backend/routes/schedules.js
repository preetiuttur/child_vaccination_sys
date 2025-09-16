const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { sendVaccinationReminder, sendWeeklySummary } = require('../utils/mailer');

// Standard vaccination schedule based on CDC guidelines
const STANDARD_VACCINE_SCHEDULE = [
  { name: 'Hepatitis B (HepB)', min_age_days: 0, description: 'Birth dose' },
  { name: 'Hepatitis B (HepB)', min_age_days: 30, description: 'Second dose' },
  { name: 'Hepatitis B (HepB)', min_age_days: 180, description: 'Third dose' },
  { name: 'Rotavirus (RV)', min_age_days: 60, description: 'First dose' },
  { name: 'Rotavirus (RV)', min_age_days: 120, description: 'Second dose' },
  { name: 'Rotavirus (RV)', min_age_days: 180, description: 'Third dose (if needed)' },
  { name: 'DTaP (Diphtheria, Tetanus, Pertussis)', min_age_days: 60, description: 'First dose' },
  { name: 'DTaP (Diphtheria, Tetanus, Pertussis)', min_age_days: 120, description: 'Second dose' },
  { name: 'DTaP (Diphtheria, Tetanus, Pertussis)', min_age_days: 180, description: 'Third dose' },
  { name: 'DTaP (Diphtheria, Tetanus, Pertussis)', min_age_days: 480, description: 'Fourth dose' },
  { name: 'DTaP (Diphtheria, Tetanus, Pertussis)', min_age_days: 1825, description: 'Fifth dose' },
  { name: 'Hib (Haemophilus influenzae type b)', min_age_days: 60, description: 'First dose' },
  { name: 'Hib (Haemophilus influenzae type b)', min_age_days: 120, description: 'Second dose' },
  { name: 'Hib (Haemophilus influenzae type b)', min_age_days: 180, description: 'Third dose' },
  { name: 'Hib (Haemophilus influenzae type b)', min_age_days: 480, description: 'Fourth dose' },
  { name: 'PCV13 (Pneumococcal)', min_age_days: 60, description: 'First dose' },
  { name: 'PCV13 (Pneumococcal)', min_age_days: 120, description: 'Second dose' },
  { name: 'PCV13 (Pneumococcal)', min_age_days: 180, description: 'Third dose' },
  { name: 'PCV13 (Pneumococcal)', min_age_days: 480, description: 'Fourth dose' },
  { name: 'IPV (Polio)', min_age_days: 60, description: 'First dose' },
  { name: 'IPV (Polio)', min_age_days: 120, description: 'Second dose' },
  { name: 'IPV (Polio)', min_age_days: 180, description: 'Third dose' },
  { name: 'IPV (Polio)', min_age_days: 1825, description: 'Fourth dose' },
  { name: 'MMR (Measles, Mumps, Rubella)', min_age_days: 365, description: 'First dose' },
  { name: 'MMR (Measles, Mumps, Rubella)', min_age_days: 1825, description: 'Second dose' },
  { name: 'Varicella (Chickenpox)', min_age_days: 365, description: 'First dose' },
  { name: 'Varicella (Chickenpox)', min_age_days: 1825, description: 'Second dose' },
  { name: 'Hepatitis A (HepA)', min_age_days: 365, description: 'First dose' },
  { name: 'Hepatitis A (HepA)', min_age_days: 730, description: 'Second dose' },
  { name: 'Meningococcal (MenACWY)', min_age_days: 2555, description: 'First dose' },
  { name: 'Meningococcal (MenACWY)', min_age_days: 3650, description: 'Second dose' },
  { name: 'Tdap (Tetanus, Diphtheria, Pertussis)', min_age_days: 2555, description: 'Booster' },
  { name: 'HPV (Human Papillomavirus)', min_age_days: 2555, description: 'First dose' },
  { name: 'HPV (Human Papillomavirus)', min_age_days: 2920, description: 'Second dose' },
  { name: 'HPV (Human Papillomavirus)', min_age_days: 3650, description: 'Third dose (if needed)' },
  { name: 'Influenza (Flu)', min_age_days: 180, description: 'Annual vaccination' },
  { name: 'COVID-19', min_age_days: 180, description: 'First dose' },
  { name: 'COVID-19', min_age_days: 210, description: 'Second dose' },
  { name: 'COVID-19', min_age_days: 365, description: 'Booster dose' }
];

// Generate schedule for a child
router.post('/:childId', async (req, res) => {
  const { childId } = req.params;

  try {
    // Get child information
    const [[child]] = await pool.query('SELECT * FROM children WHERE id = ?', [childId]);
    if (!child) {
      return res.status(404).json({ error: 'Child not found' });
    }

    // Get parent information for email
    const [[parent]] = await pool.query('SELECT * FROM users WHERE id = ?', [child.parent_id]);
    
    // Clear existing schedules for this child
    await pool.query('DELETE FROM schedules WHERE child_id = ?', [childId]);

    const schedules = [];
    const childDOB = new Date(child.dob);
    const today = new Date();

    // Generate schedules based on standard vaccine schedule
    for (const vaccine of STANDARD_VACCINE_SCHEDULE) {
      const dueDate = new Date(childDOB);
      dueDate.setDate(dueDate.getDate() + vaccine.min_age_days);

      // Only create schedules for vaccines that are due or will be due
      if (dueDate >= today || vaccine.min_age_days === 0) {
        const [result] = await pool.query(
          'INSERT INTO schedules (child_id, vaccine_name, scheduled_date, description, status) VALUES (?, ?, ?, ?, ?)',
          [childId, vaccine.name, dueDate, vaccine.description, 'pending']
        );

        schedules.push({ 
          id: result.insertId, 
          vaccine_name: vaccine.name, 
          scheduled_date: dueDate,
          description: vaccine.description
        });
      }
    }

    // Send welcome email with schedule
    if (parent && parent.email) {
      try {
        await sendWeeklySummary(
          parent.email,
          child.name,
          schedules.filter(s => new Date(s.scheduled_date) > today),
          []
        );
      } catch (emailError) {
        console.error('Error sending welcome email:', emailError);
      }
    }

    res.json({ 
      message: 'Schedule created successfully', 
      schedules,
      totalVaccines: schedules.length
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error generating schedule' });
  }
});

// Get schedule for a child
router.get('/:childId', async (req, res) => {
  const { childId } = req.params;

  try {
    const [result] = await pool.query(`
      SELECT s.id, s.scheduled_date, s.status, s.vaccine_name, s.description
      FROM schedules s
      WHERE s.child_id = ?
      ORDER BY s.scheduled_date ASC
    `, [childId]);

    // Calculate days until due and mark overdue vaccines
    const today = new Date();
    const schedulesWithStatus = result.map(schedule => {
      const scheduledDate = new Date(schedule.scheduled_date);
      const daysUntilDue = Math.ceil((scheduledDate - today) / (1000 * 60 * 60 * 24));
      
      let status = schedule.status;
      if (status === 'pending' && daysUntilDue < 0) {
        status = 'overdue';
      }

      return {
        ...schedule,
        status,
        days_until_due: daysUntilDue,
        is_overdue: daysUntilDue < 0,
        is_due_soon: daysUntilDue >= 0 && daysUntilDue <= 7
      };
    });

    res.json(schedulesWithStatus);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching schedule' });
  }
});

// Mark vaccine as completed
router.patch('/:scheduleId', async (req, res) => {
  const { scheduleId } = req.params;

  try {
    await pool.query(
      'UPDATE schedules SET status = "completed" WHERE id = ?',
      [scheduleId]
    );

    res.json({ message: 'Marked as completed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error updating schedule status' });
  }
});

// Send reminder emails for upcoming/overdue vaccines
router.post('/:childId/reminders', async (req, res) => {
  const { childId } = req.params;

  try {
    // Get child and parent information
    const [[child]] = await pool.query('SELECT * FROM children WHERE id = ?', [childId]);
    const [[parent]] = await pool.query('SELECT * FROM users WHERE id = ?', [child.parent_id]);

    if (!child || !parent) {
      return res.status(404).json({ error: 'Child or parent not found' });
    }

    // Get upcoming and overdue vaccines
    const [schedules] = await pool.query(`
      SELECT * FROM schedules 
      WHERE child_id = ? AND status = 'pending'
      ORDER BY scheduled_date ASC
    `, [childId]);

    const today = new Date();
    const upcomingVaccines = [];
    const overdueVaccines = [];

    schedules.forEach(schedule => {
      const scheduledDate = new Date(schedule.scheduled_date);
      const daysUntilDue = Math.ceil((scheduledDate - today) / (1000 * 60 * 60 * 24));

      if (daysUntilDue < 0) {
        overdueVaccines.push(schedule);
      } else if (daysUntilDue <= 7) {
        upcomingVaccines.push(schedule);
      }
    });

    // Send individual reminders for overdue vaccines
    for (const vaccine of overdueVaccines) {
      const scheduledDate = new Date(vaccine.scheduled_date);
      const daysUntilDue = Math.ceil((scheduledDate - today) / (1000 * 60 * 60 * 24));
      
      await sendVaccinationReminder(
        parent.email,
        child.name,
        vaccine.vaccine_name,
        vaccine.scheduled_date,
        daysUntilDue
      );
    }

    // Send individual reminders for vaccines due within 7 days
    for (const vaccine of upcomingVaccines) {
      const scheduledDate = new Date(vaccine.scheduled_date);
      const daysUntilDue = Math.ceil((scheduledDate - today) / (1000 * 60 * 60 * 24));
      
      await sendVaccinationReminder(
        parent.email,
        child.name,
        vaccine.vaccine_name,
        vaccine.scheduled_date,
        daysUntilDue
      );
    }

    res.json({ 
      message: 'Reminders sent successfully',
      overdueCount: overdueVaccines.length,
      upcomingCount: upcomingVaccines.length
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error sending reminders' });
  }
});

// Get vaccination statistics
router.get('/:childId/stats', async (req, res) => {
  const { childId } = req.params;

  try {
    const [schedules] = await pool.query(`
      SELECT status FROM schedules WHERE child_id = ?
    `, [childId]);

    const total = schedules.length;
    const completed = schedules.filter(s => s.status === 'completed').length;
    const pending = schedules.filter(s => s.status === 'pending').length;
    const overdue = schedules.filter(s => s.status === 'overdue').length;

    res.json({
      total,
      completed,
      pending,
      overdue,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching statistics' });
  }
});

module.exports = router;
