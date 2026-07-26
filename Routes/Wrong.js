import express from 'express';
import pool from '../db.js';
import authenticateToken from '../middleware/authMiddleware.js';

const router = express.Router();


//adding questions to UserWrong table
router.post('/addWrong', authenticateToken, async (req, res) => {
    const { questionId, topic } = req.body;
    const userId = req.user.id;
    try {
        if (!userId || !questionId) {
            return res.status(400).json({ error: 'Valid user ID and question ID are required' });
        }
        const result = await pool.query('INSERT INTO "UserWrong" (user_id, question_id, topic) VALUES ($1, $2, $3) RETURNING *', [userId, questionId, topic]);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error adding wrong question:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

//recalling data from UserWrong table for user based on UserId
router.get('/recallWrong', authenticateToken, async (req, res) => {
    const userId  = req.user.id;
    try {
        if (!userId) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const recalled = await pool.query('SELECT question_id, topic, weight FROM "UserWrong" WHERE user_id = $1', [userId]);
        res.status(200).json(recalled.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching wrong questions' });
    }
});

router.put('/reduceWrong', authenticateToken, async (req, res) => {
    const { question_id } = req.params.question_id;
    const user_id  = req.user.id;
    try {
        let counter = await pool.query('SELECT counter FROM "UserWrong" WHERE question_id = $1 AND user_id = $2', [question_id, user_id]); 
        if (counter.rows[0].counter <= 0.5) {
            await pool.query('DELETE FROM "UserWrong" WHERE question_id = $1 AND user_id = $2', [question_id, user_id]);
        } else {
            await pool.query('UPDATE "UserWrong" SET counter = counter - 0.5 WHERE question_id = $1 AND user_id = $2', [question_id, user_id]);
        }
        res.status(200).json({ message: 'success'});
    } catch(err) {
        res.status(500).json({ error: 'error appeared when updating UserWrong'})
    }
})

router.put('/increaseWrong', authenticateToken, async (req, res) => {
    const { question_id } = req.body;
    const user_id = req.user.id;
    try {
        let counter = await pool.query('UPDATE "UserWrong" SET counter = counter + 1 WHERE question_id = $1 AND user_id = $2 RETURNING *', [question_id, user_id]);
        res.status(200).json({ message: 'success'});    
    } catch(err) {
        console.error('Error increasing wrong counter:', err);
        res.status(500).json({ error: 'error appeared when updating UserWrong'})
    }
})

export default router;