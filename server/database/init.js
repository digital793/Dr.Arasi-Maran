import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { hashPassword } from '../middleware/adminAuth.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function initDatabase() {
  const {
    DB_HOST,
    DB_PORT,
    DB_USER,
    DB_PASSWORD,
    DB_NAME,
    ADMIN_USERNAME,
    ADMIN_PASSWORD
  } = process.env;

  if (!DB_HOST || !DB_USER || !DB_NAME) {
    console.error('Missing DB_HOST, DB_USER, or DB_NAME in .env');
    process.exit(1);
  }

  const schemaPath = resolve(__dirname, 'schema.sql');
  const schemaSql = await readFile(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT || 3306),
    user: DB_USER,
    password: DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.changeUser({ database: DB_NAME });
    await connection.query(schemaSql);

    if (ADMIN_USERNAME && ADMIN_PASSWORD) {
      const hash = hashPassword(ADMIN_PASSWORD);
      await connection.execute(
        `INSERT INTO admin_users (username, display_name, password_hash, role)
         VALUES (?, 'Clinic Administrator', ?, 'super_admin')
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
        [ADMIN_USERNAME.trim(), hash]
      );
      console.log(`Seeded admin user "${ADMIN_USERNAME.trim()}" in MySQL.`);
    }

    console.log(`MySQL schema initialized successfully for database "${DB_NAME}".`);
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('Failed to initialize MySQL schema:', err.message);
  process.exit(1);
});
