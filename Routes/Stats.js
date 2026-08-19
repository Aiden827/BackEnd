import express from 'express';
import pool from '../db.js';
import authenticateToken from '../middleware/authMiddleware.js';

const router = express.Router();

//Get User stats from database Stats using User_id
router.get('/recallStats', authenticateToken, async(req, res) => {
    const user_id = req.user.id;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const stats = await pool.query('SELECT s.questionsdone, s.current_lesson_id, s.minutestoday, s.daysstreak, l.lessontitle FROM "Stats" s JOIN "Lessons" l ON s.current_lesson_id = l.lesson_id WHERE user_id = $1', [user_id]);
        res.status(200).json(stats.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching stats' });
    }
});

/* Update user stats in database Stats using User_id. */
router.put('/updateStats', authenticateToken, async(req, res) => {
    const { questionsdone, current_lesson_id, minutestoday, daysstreak} = req.body;
    const user_id  = req.user.id;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        await pool.query('UPDATE "Stats" SET questionsdone = COALESCE($1, questionsdone), current_lesson_id = COALESCE($2, current_lesson_id), minutestoday = COALESCE($3, minutestoday), daysstreak = COALESCE($4, daysstreak) WHERE user_id = $5', [questionsdone ?? null, current_lesson_id ?? null, minutestoday ?? null, daysstreak ?? null, user_id]  );
        res.status(200).json({ message: 'Stats updated successfully' });
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while updating stats' });
    }
});

router.post('/completeQuestion', authenticateToken, async (req, res) => {
  const user_id = req.user.id;
  const { secondsSpent } = req.body; // from frontend timing capture

  try {
    const minutesSpent = secondsSpent / 60; // or round, depending on precision you want

    const { rows } = await pool.query(
      `UPDATE "Stats"
        SET 
            minutestoday = CASE
            WHEN currentdate = CURRENT_DATE THEN minutestoday + $1
            ELSE $1
        END,
        currentdate = CURRENT_DATE,
        questionsdone = questionsdone + 1
        WHERE user_id = $2
       RETURNING minutestoday, questionsdone`,
      [minutesSpent, user_id]
    );

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update stats' });
  }
});

export default router;
//DONE!

// routes/completeQuestion.js
