import express from 'express';
import cors from 'cors';
import pool from '../db.js';
import authenticateToken from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/recallNotifs', authenticateToken, async(req, res) => {
    const user_id = req.user.id;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const notifs = await pool.query('SELECT * FROM "notifs" WHERE user_id = $1 ORDER BY created_at DESC', [user_id]);
        console.log('Notifications retrieved:', notifs.rows);
        res.status(200).json(notifs.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching notifications' });
    }
})

router.put('/updateNotifs', authenticateToken, async(req, res) => {
    const { notif_id } = req.body;
    const user_id = req.user.id;
    try {
        if (!notif_id) {
            return res.status(400).json({ error: 'Valid notif_id is required' });
        }
        const result = await pool.query('UPDATE "notifs" SET "isRead" = true WHERE notif_id = $1 AND user_id = $2 RETURNING *', [notif_id, user_id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Notification not found' });
        }
        res.status(200).json(result.rows[0]);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while updating notification' });
    }
})

router.post('/createNotif', authenticateToken, async(req, res) => {
    const { content } = req.body;
    const user_id = req.user.id;

    try {
        if (!content || !user_id) {
            return res.status(400).json({ error: 'Valid content and user ID are required' });
        }
        const result = await pool.query('INSERT INTO "notifs" (user_id, type, content) VALUES ($1, $2, $3) RETURNING *', [user_id, 'general', content]);
        res.status(201).json(result.rows[0]);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while creating notification' });
    }
})

export default router;