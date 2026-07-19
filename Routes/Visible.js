import express from 'express';
import cors from 'cors';
import pool from '../db.js';
import authenticateToken from '../middleware/authMiddleware.js';

const router = express.Router();

//recall visibility settings from 
router.get('/recallVisible', authenticateToken, async(req, res) => {
    const user_id = req.user.id;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'valid user required'});
        }
        const settings = await pool.query('SELECT showlesson, showqsdone, showstreak, showmintdy FROM "UserSettings" WHERE user_id = $1', [user_id]);
        res.status(200).json(settings.rows)
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occured when fetching visibility settings'})
    }
})

router.put('/updateVisible', authenticateToken, async(req, res) => {
    const { showStreak, showQsDone, showLesson, showMinTdy } = req.body;
    const user_id = req.user.id;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'valid user required' });
        }
        await pool.query('UPDATE "UserSettings" SET showstreak = COALESCE($1, showstreak), showlesson = COALESCE($2, showlesson), showqsdone = COALESCE($3, showqsdone), "showmintdy" = COALESCE($4, "showmintdy") WHERE user_id = $5', [showStreak ?? null, showQsDone ?? null, showLesson ?? null, showMinTdy ?? null, user_id])
        res.status(200).json({message: 'Success!'})
    } catch(err) {
        console.log(err)
        res.status(500).json({error: 'Error occured when updating Visible Settings'})
    }
})

export default router;