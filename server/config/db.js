import mysql from 'mysql2/promise';

let pool = null;

export function isDatabaseConfigured() {
  return Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
}

export function getPool() {
  if (!isDatabaseConfigured()) {
    return null;
  }

  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
      queueLimit: 0,
      timezone: '+05:30'
    });
  }

  return pool;
}

export async function query(sql, params = []) {
  const activePool = getPool();
  if (!activePool) {
    throw new Error('MySQL database is not configured');
  }
  const [rows] = await activePool.execute(sql, params);
  return rows;
}

export async function checkDatabaseHealth() {
  if (!isDatabaseConfigured()) {
    return {
      configured: false,
      connected: false,
      mode: 'memory-fallback'
    };
  }

  try {
    await query('SELECT 1 AS ok');
    return {
      configured: true,
      connected: true,
      mode: 'mysql'
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      mode: 'mysql-error',
      error: error.message
    };
  }
}
