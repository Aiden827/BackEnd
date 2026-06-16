import express from 'express';
import pool from './db.js';

const router = express.Router();

//Get User stats from database Stats using User_id
router.get('/recallStats', async(req, res) => {
    const { user_id } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const stats = await pool.query('SELECT questionsdone, current_lesson_id, minutestoday, daysstreak FROM stats WHERE user_id = $1', [user_id]);
        res.status(200).json(stats.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching stats' });
    }
});

/* Update user stats in database Stats using User_id. */
router.put('/updateStats', async(req, res) => {
    const { user_id } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        await pool.query('UPDATE Stats SET questionsdone = COALESCE($1, questionsdone), current_lesson_id = COALESCE($2, current_lesson_id), minutestoday = COALESCE($3, minutestoday), daysstreak = COALESCE($4, daysstreak) WHERE user_id = $5', [questionsdone ?? null, current_lesson_id ?? null, minutestoday ?? null, daysstreak ?? null, user_id]  );
        res.status(200).json({ message: 'Stats updated successfully' });
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while updating stats' });
    }
});

//DONE!