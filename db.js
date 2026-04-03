const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      phone TEXT NOT NULL,
      type TEXT NOT NULL,
      amount NUMERIC NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      raw_text TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS goals (
      id SERIAL PRIMARY KEY,
      phone TEXT NOT NULL,
      name TEXT,
      target NUMERIC NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS users (
      phone TEXT PRIMARY KEY,
      name TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  console.log('Database ready');
}

async function logTransaction(phone, type, amount, category, description, rawText) {
  const res = await pool.query(
    `INSERT INTO transactions (phone, type, amount, category, description, raw_text)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [phone, type, amount, category, description, rawText]
  );
  return res.rows[0];
}

async function getWeeklySummary(phone) {
  const res = await pool.query(`
    SELECT type, category, SUM(amount) as total
    FROM transactions
    WHERE phone = $1
      AND created_at >= date_trunc('week', NOW())
    GROUP BY type, category
    ORDER BY type, total DESC
  `, [phone]);
  return res.rows;
}

async function getAllTimeSaved(phone) {
  const res = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) as total
    FROM transactions
    WHERE phone = $1 AND type = 'save'
  `, [phone]);
  return parseFloat(res.rows[0].total);
}

async function getAllTimeSpent(phone) {
  const res = await pool.query(`
    SELECT COALESCE(SUM(amount), 0) as total
    FROM transactions
    WHERE phone = $1 AND type = 'spend'
  `, [phone]);
  return parseFloat(res.rows[0].total);
}

async function getRecentTransactions(phone, limit = 5) {
  const res = await pool.query(`
    SELECT * FROM transactions
    WHERE phone = $1
    ORDER BY created_at DESC
    LIMIT $2
  `, [phone, limit]);
  return res.rows;
}

async function setGoal(phone, name, target) {
  // Replace existing goals for simplicity
  await pool.query(`DELETE FROM goals WHERE phone = $1`, [phone]);
  const res = await pool.query(
    `INSERT INTO goals (phone, name, target) VALUES ($1,$2,$3) RETURNING *`,
    [phone, name, target]
  );
  return res.rows[0];
}

async function getGoal(phone) {
  const res = await pool.query(
    `SELECT * FROM goals WHERE phone = $1 ORDER BY created_at DESC LIMIT 1`,
    [phone]
  );
  return res.rows[0] || null;
}

async function ensureUser(phone) {
  await pool.query(
    `INSERT INTO users (phone) VALUES ($1) ON CONFLICT (phone) DO NOTHING`,
    [phone]
  );
}

module.exports = {
  initDB, logTransaction, getWeeklySummary,
  getAllTimeSaved, getAllTimeSpent, getRecentTransactions,
  setGoal, getGoal, ensureUser
};
