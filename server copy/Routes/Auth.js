import express from 'express';
import bcrypt from 'bcrypt';
import pool from './db.js';

const router = express.Router();

//sign up: checks if email/username is in use, if not, adds info to database USERS
router.post('/signup', async(req, res) => {
  const {email, username, password} = req.body;
  try {
    if (!email || !username || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const userCheck = await pool.query('SELECT * FROM users WHERE email = $1 OR username = $2', [email, username]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Email or username already in use' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query('INSERT INTO users (email, username, password) VALUES ($1, $2, $3)', [email, username, hashedPassword]);

    res.status(201).json({ message: 'User created successfully' });
  } catch(err) {
    console.log(err);
    res.status(500).json({ error: 'Signup Error'})
  }
});

// login: checks password and email/username, if valid, return success
router.post('/login', async(req, res) => {
  const {inputName, inputPassword } = req.body;
  
  try {
    if (!inputName || !inputPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const userCheck = await pool.query('SELECT * FROM users WHERE email = $1 OR username = $2', [inputName, inputName]);
    if (userCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or username' });
    }

    const isMatch = await bcrypt.compare(inputPassword, userCheck.rows[0].password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid password' });
    }
    const { id, username, email } = userCheck.rows[0];
    res.status(200).json({ message: 'Login successful', user: { id, username, email } });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'Login Error' });
  }
});

export default router;
//DONE!