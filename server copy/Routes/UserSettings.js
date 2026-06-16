import express from 'express';
import pool from './db.js';

const router = express.Router();

//recalls user settings from UserSettings table using user_id
router.get('/recallSettings', async(req, res) => {
    const { user_id } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const settings = await pool.query('SELECT notifications, streakreminder FROM UserSettings WHERE user_id = $1', [user_id]);
        res.status(200).json(settings.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching settings' });
    }
});

/* updates user settings in UserSettings table using user_id
Note that settings are stored as booleans, as only true/false matter */
router.put('/updateSettings', async(req, res) => {
    const { user_id, notifications, streakreminder } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        await pool.query('UPDATE UserSettings SET notifications = COALESCE($1, notifications), streakreminder = COALESCE($2, streakreminder) WHERE user_id = $3', [notifications ?? null, streakreminder ?? null, user_id]  );
        res.status(200).json({ message: 'Settings updated successfully' });
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while updating settings' });
    }
});

export default router;
//DONE!