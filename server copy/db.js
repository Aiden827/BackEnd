import pg from 'pg';
import dotenv from 'dotenv';
import process from 'process';
dotenv.config();

const pool = new pg.Pool({
  host: 'localhost',
  port: 8503,
  database: 'your_db_name',
  user: 'postgres',
  password: process.env.DB_PASSWORD,
});

export default pool;
