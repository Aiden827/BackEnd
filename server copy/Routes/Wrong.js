import express from 'express';
import pool from './db.js';

const router = express.Router();


//adding questions to UserWrong table
router.post('/addWrong', async (req, res) => {
    const { userId, questionId } = req.body;
    try {
        if (!userId || !questionId) {
            return res.status(400).json({ error: 'Valid user ID and question ID are required' });
        }
        const result = await pool.query('INSERT INTO UserWrong (user_id, question_id) VALUES ($1, $2) RETURNING *', [userId, questionId]);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error adding wrong question:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

//recalling data from UserWrong table for user based on UserId
router.get('/recallWrong/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        if (!userId) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const recalled = await pool.query('SELECT question_id FROM UserWrong WHERE user_id = $1', [userId]);
        res.status(200).json(recalled.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching wrong questions' });
    }
});

export default router;