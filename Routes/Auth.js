import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import authenticateToken from '../middleware/authMiddleware.js';

const router = express.Router();

//sign up: checks if email/username is in use, if not, adds info to database USERS
router.post('/signup', async(req, res) => {
  const {email, inputName, inputPassword} = req.body;
  try {
    if (!email.includes('@') || !email.includes('.')) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const userCheck = await pool.query('SELECT * FROM "Users" WHERE email = $1 OR username = $2', [email, inputName]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Email or username already in use' });
    }
    if (!userCheck.rows[0].email.includes('@') || !userCheck.rows[0].email.includes('.')) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const hashedPassword = await bcrypt.hash(inputPassword, 10);
    await pool.query('INSERT INTO "Users" (email, username, password) VALUES ($1, $2, $3)', [email, inputName, hashedPassword]);

    const userResult = await pool.query('SELECT user_id FROM "Users" WHERE username = $1', [inputName]);
    const user_id = userResult.rows[0].user_id;
    await pool.query('INSERT INTO "UserSettings" (user_id) VALUES ($1)', [user_id]);
    await pool.query('INSERT INTO "Stats" (user_id) VALUES ($1)', [user_id]);

    const token = jwt.sign({id: user_id, username: inputName, email }, process.env.JWT_SECRET, {expiresIn: '7d' });
    res.status(201).json({ message: 'User created successfully', token });
  } catch(err) {
    console.log(err);
    res.status(500).json({ error: 'signup failed' })
  }
});

// login: checks password and email/username, if valid, return success
router.post('/login', async(req, res) => {
  const {inputName, inputPassword } = req.body;
  
  try {
    if (!inputName || !inputPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const userCheck = await pool.query('SELECT * FROM "Users" WHERE email = $1 OR username = $2', [inputName, inputName]);
    if (userCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or username' });
    }

    const isMatch = await bcrypt.compare(inputPassword, userCheck.rows[0].password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid password' });
    }
    const { user_id: id, username, email } = userCheck.rows[0];
    
    const token = jwt.sign({ id, username, email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(200).json({ message: 'Login successful', token, user: { id, username, email } });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'Login Error' });
  }
});

router.get('/recallUser', authenticateToken, async(req, res) => {
  const user_id = req.user.id;
  try {
    const data = await pool.query('SELECT user_id, username, email FROM "Users" WHERE user_id = $1', [user_id]);
    res.status(200).json(data.rows[0]);
  } catch(err) {
    console.log(err);
    res.status(500).json({ error: 'Could not retrieve user data'})
  }
})

export default router;
//DONE!