require('dotenv').config();
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(process.env.DB_PATH || './data.db');

// Delete existing db file if present to make setup reproducible
if (fs.existsSync(dbPath)) {
  try {
    fs.unlinkSync(dbPath);
    console.log('🗑️ Cleaned up existing database file.');
  } catch (error) {
    console.log('⚠️ Could not remove database file, proceeding anyway.', error.message);
  }
}

const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  // 1. Doctors table
  db.run(`
    CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      hospital TEXT NOT NULL,
      specialty TEXT NOT NULL,
      photo TEXT
    );
  `);

  // 2. Interactions table
  db.run(`
    CREATE TABLE IF NOT EXISTS interactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doctor_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      products TEXT,
      notes TEXT,
      follow_up_date TEXT,
      priority TEXT,
      FOREIGN KEY (doctor_id) REFERENCES doctors(id)
    );
  `);

  // Seed detailed list of doctors
  const doctors = [
    { name: 'Dr. Ramesh Sharma', hospital: 'Apollo Hospital', specialty: 'Cardiology', photo: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150' },
    { name: 'Dr. Anjali Patel', hospital: 'Fortis Healthcare', specialty: 'Neurology', photo: 'https://images.unsplash.com/photo-1594824813573-246434de83fb?w=150' },
    { name: 'Dr. Rajesh Mehta', hospital: 'AIIMS New Delhi', specialty: 'Oncology', photo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150' },
    { name: 'Dr. Priya Nair', hospital: 'Max Super Speciality', specialty: 'Pediatrics', photo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150' },
    { name: 'Dr. Amit Verma', hospital: 'Medanta Medicine', specialty: 'Endocrinology', photo: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150' },
    { name: 'Dr. Suman Gupta', hospital: 'Fortis Hospital', specialty: 'Dermatology', photo: 'https://images.unsplash.com/photo-1606813904599-0c1b9b5e6c5c?w=150' }
  ];

  const stmtDoc = db.prepare('INSERT INTO doctors (name, hospital, specialty, photo) VALUES (?, ?, ?, ?)');
  doctors.forEach(d => stmtDoc.run(d.name, d.hospital, d.specialty, d.photo));
  stmtDoc.finalize();

  // Seed detailed list of interactions
  const interactions = [
    {
      doctor_id: 1,
      date: '2026-07-10',
      type: 'Visit',
      products: 'Lipitor, Zocor',
      notes: 'Discussed cardiological treatment patterns. The doctor was receptive to trials.',
      follow_up_date: '2026-07-20',
      priority: 'High'
    },
    {
      doctor_id: 2,
      date: '2026-07-12',
      type: 'Video Call',
      products: 'Lyrica',
      notes: 'Follow-up on neural treatments. Shared technical documentation links via email.',
      follow_up_date: '2026-08-01',
      priority: 'Medium'
    },
    {
      doctor_id: 3,
      date: '2026-07-13',
      type: 'Phone Call',
      products: 'Keytruda',
      notes: 'Brief inquiry regarding clinical trial updates and active patient recruitments.',
      follow_up_date: '2026-07-18',
      priority: 'Critical'
    },
    {
      doctor_id: 4,
      date: '2026-07-14',
      type: 'Email',
      products: 'Pediatect',
      notes: 'Information bulletin sent to pediatrician regarding pediatric updates.',
      follow_up_date: '',
      priority: 'Low'
    }
  ];

  const stmtInt = db.prepare(`
    INSERT INTO interactions (doctor_id, date, type, products, notes, follow_up_date, priority)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  interactions.forEach(i => {
    stmtInt.run(i.doctor_id, i.date, i.type, i.products, i.notes, i.follow_up_date, i.priority);
  });
  stmtInt.finalize();
});

db.close(() => console.log('✅ SQLite DB initialized with comprehensive dummy files!'));