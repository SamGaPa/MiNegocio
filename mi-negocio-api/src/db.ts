import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import { config } from './config.js';

const certificadoCa = config.DB_SSL_CA_PATH
  ? readFileSync(config.DB_SSL_CA_PATH)
  : undefined;

export const pool = mysql.createPool({
  host: config.DB_HOST,
  port: config.DB_PORT,
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  database: config.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
  decimalNumbers: true,
  // TLS nunca se desactiva. Cuando se proporciona una CA (por ejemplo, la de
  // Aiven o una CA indicada por TiDB), se valida contra ella; de lo contrario
  // se usan las CA de confianza incluidas con Node.js.
  ssl: certificadoCa
    ? { ca: certificadoCa, rejectUnauthorized: true }
    : { rejectUnauthorized: true },
});

export async function comprobarBaseDeDatos(): Promise<void> {
  await pool.query('SELECT 1');
}
