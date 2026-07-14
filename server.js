require('dotenv').config();
require('./db-setup');
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database(process.env.DB_PATH, (err) => {
  if (err) console.error('Failed to open DB:', err);
  else db.run('PRAGMA foreign_keys = ON');
});

// Helper to run SQL and get rows as Promise
function allAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}
function getAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}
function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

// ---------- Doctors ----------
app.get('/api/doctors', async (req, res) => {
  try {
    const rows = await allAsync('SELECT * FROM doctors');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/doctors/:id', async (req, res) => {
  try {
    const row = await getAsync('SELECT * FROM doctors WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Doctor not found' });
    res.json(row);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/doctors', async (req, res) => {
  const { name, hospital, specialty, photo } = req.body;
  try {
    const info = await runAsync(
      'INSERT INTO doctors (name, hospital, specialty, photo) VALUES (?, ?, ?, ?)',
      [name, hospital, specialty, photo || '']
    );
    const newDoctor = await getAsync('SELECT * FROM doctors WHERE id = ?', [info.lastID]);
    res.status(201).json(newDoctor);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Interactions ----------
app.get('/api/interactions', async (req, res) => {
  const { doctorId, startDate, endDate } = req.query;
  let sql = 'SELECT * FROM interactions';
  const params = [];
  const conditions = [];
  if (doctorId) { conditions.push('doctor_id = ?'); params.push(doctorId); }
  if (startDate) { conditions.push('date >= ?'); params.push(startDate); }
  if (endDate) { conditions.push('date <= ?'); params.push(endDate); }
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
  try {
    const rows = await allAsync(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/interactions', async (req, res) => {
  const {
    doctor_id,
    date,
    type,
    products = '',
    notes = '',
    follow_up_date,
    priority = 'Medium',
  } = req.body;
  try {
    // Validate doctor_id is an integer
    const doctorIdNum = Number(doctor_id);
    if (!Number.isInteger(doctorIdNum)) return res.status(400).json({ error: 'Invalid doctor_id; must be an integer' });

    // Ensure doctor exists
    const doctorExists = await getAsync('SELECT id FROM doctors WHERE id = ?', [doctorIdNum]);
    if (!doctorExists) return res.status(400).json({ error: 'Doctor not found' });

    const info = await runAsync(
      `INSERT INTO interactions (doctor_id, date, type, products, notes, follow_up_date, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [doctorIdNum, date, type, products, notes, follow_up_date, priority]
    );
    const newInteraction = await getAsync('SELECT * FROM interactions WHERE id = ?', [info.lastID]);
    res.status(201).json(newInteraction);
  } catch (e) {
    console.error('Failed to insert interaction:', e);
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/interactions/:id', async (req, res) => {
  try {
    const row = await getAsync('SELECT * FROM interactions WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Interaction not found' });
    res.json(row);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/interactions/:id', async (req, res) => {
  const fields = ['doctor_id', 'date', 'type', 'products', 'notes', 'follow_up_date', 'priority'];
  const updates = [];
  const params = [];
  fields.forEach(f => {
    if (f in req.body) {
      updates.push(`${f} = ?`);
      params.push(req.body[f]);
    }
  });
  if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
  params.push(req.params.id); // id for WHERE
  const sql = `UPDATE interactions SET ${updates.join(', ')} WHERE id = ?`;
  try {
    await runAsync(sql, params);
    const updated = await getAsync('SELECT * FROM interactions WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/interactions/:id', async (req, res) => {
  try {
    const info = await runAsync('DELETE FROM interactions WHERE id = ?', [req.params.id]);
    if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------- Health ----------
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// ---------- Start ----------
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 API listening on http://localhost:${PORT}`));