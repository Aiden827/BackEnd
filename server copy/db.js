import pg from 'pg';
import dotenv from 'dotenv';
import process from 'process';
dotenv.config();

const pool = new Pool({
  connectionString: 'postgresql://postgres:[YOUR-PASSWORD]@db.tsoejzxjorsyocsxcyyz.supabase.co:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

export default pool;
