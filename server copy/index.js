import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import pool from './db.js';

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());


//sign up: checks if email/username is in use, if not, adds info to database USERS
app.post('/api/signup', async(req, res) => {
  const {username, email, password} = req.body;
  try {
    const user = await pool.query('SELECT user_id, username, email, password FROM users WHERE username = $1 OR email = $2', [username, email]);
    if (user.rows[0]) {
      return res.status(400).json({ error: 'Username or email already in use' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query('INSERT INTO users (username, email, password) VALUES ($1, $2, $3)', [username, email, hashedPassword]);
    res.status(201).json({ message: 'User created successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error-sign up' });
  }
});


// login: checks password and email/username, if valid, return success
app.post('/api/users', async(req, res) => {
 const { input, password } = req.body;
 try {
  const user = await pool.query('SELECT username, email, password FROM users WHERE username  = $1 OR email = $1', [input]);
  if (!user.rows[0]) {
    return res.status(400).json({ error: 'Invalid username/email or password' });
  }
  if (await bcrypt.compare(password, user.rows[0].password)) {
    res.json({ message: 'Login successful' });
  } else {
    res.status(400).json({ error: 'Invalid username/email or password' });
  }
 } catch (err) {
  res.status(500).json({ error: 'Internal server error-login' });
 }
});

//Friends: return a list of friends for a user
app.get('/api/friends/:userId', async(req, res) => {
  const { userId } = req.params;
  try {
    const friends = await pool.query('SELECT * FROM Friends WHERE user_id = $1', [userId]);
    res.json(friends.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error-friends' });
  }
});

//add Friends: add a friend to user's friend list (Friends table)
app.post('/api/friends', async(req, res) => {
  const { userId, friendId } = req.body;
  try {
    await pool.query('INSERT INTO Friends (user_id, friend_id, added_at) VALUES ($1, $2, $3)', [userId, friendId, new Date()]);
    res.status(201).json({ message: 'Friend added successfully' });
  } catch(err) {
    res.status(500).json({ error: 'Internal server error-friends+' });
  }
});

//User Goals: recalls the goals of a user from UserSettings
app.get('/api/goals/:userId', async(req, res) => {
  const { userId } = req.params;
  try {
    const goals = await pool.query('SELECT qsDoneGoal, minTdyGoal, daysStreakGoal, lessonsGoal FROM UserSettings WHERE user_id = $1 AND qsDoneGoal IS NOT NULL AND minTdyGoal IS NOT NULL AND daysStreakGoal IS NOT NULL AND lessonsGoal IS NOT NULL', [userId]);
    res.json(goals.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error-goals' });
  }
});

//update goals: update the goals of a user in UserSettings 
app.post('/api/goals', async(req, res) => {
  const { userId, qsDoneGoal, minTdyGoal, daysStreakGoal, lessonsGoal } = req.body;
  try {
    await pool.query('INSERT INTO UserSettings (user_id, qsDoneGoal, minTdyGoal, daysStreakGoal, lessonsGoal) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (user_id) DO UPDATE SET qsDoneGoal = EXCLUDED.qsDoneGoal, minTdyGoal = EXCLUDED.minTdyGoal, daysStreakGoal = EXCLUDED.daysStreakGoal, lessonsGoal = EXCLUDED.lessonsGoal', [userId, qsDoneGoal, minTdyGoal, daysStreakGoal, lessonsGoal]);
    res.status(200).json({ message: 'Goals updated successfully' });
  } catch(err) {
    res.status(500).json({ error: 'Internal server error-goals+' });
  }
});

//User Stats: recalls stats and progress of a user from Stats
app.get('/api/stats/:userId', async(req, res) => {
  const { userId } = req.params;
  try {
    const stats = await pool.query('SELECT qsDone, minTdy, daysStreak, lessons FROM Stats WHERE user_id = $1', [userId]);
    res.status(200).json(stats.rows);
  } catch(err) {
    res.status(500).json({ error: 'Internal server error-stats' });
  }
});

//visual settings: recalls settings of a user on visibility.jsx
app.get('/api/visual-settings/:userId', async(req, res) => {
  const { userId } = req.params;
  try {
    const settings = await pool.query('SELECT showStreak, showQsDone, showLessonOn, showFriends FROM UserSettings WHERE user_id = $1 AND showStreak IS NOT NULL AND showQsDone IS NOT NULL AND showLessonOn IS NOT NULL AND showFriends IS NOT NULL', [userId]);
    res.status(200).json(settings.rows);
  } catch(err) {
    res.status(500).json({ error: 'Internal server error-visual settings' });
  }
});

//update visual settings: vis settings are booleans, so true/false toggles
app.post('/api/visual-settings', async(req, res) => {
  const { userId, showStreak, showQsDone, showLessonOn, showFriends } = req.body;
  try {
    await pool.query('INSERT INTO UserSettings (user_id, showStreak, showQsDone, showLessonOn, showFriends) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (user_id) DO UPDATE SET showStreak = EXCLUDED.showStreak, showQsDone = EXCLUDED.showQsDone, showLessonOn = EXCLUDED.showLessonOn, showFriends = EXCLUDED.showFriends', [userId, showStreak, showQsDone, showLessonOn, showFriends]);
    res.status(200).json({ message: 'Visual settings updated successfully' });
  } catch(err) {
    res.status(500).json({ error: 'Internal server error-visual settings+' });
  }
});
