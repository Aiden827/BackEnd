import express from 'express';
import cors from 'cors';
import pool from './db.js';

const router = express.Router();

/* Pulls the list of friends of a user from database; 
uses user_id to pull friend_id's */
router.get('/recallFriends', async(req, res) => {
    const { user_id } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const friends = await pool.query('SELECT friend_id FROM friends WHERE user_id = $1', [user_id]);
        res.status(200).json(friends.rows);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching friends' });
    }
})

/* Adds friend_id to a user's friend list*/
router.post('/addFriend', async(req, res) => {
    const { user_id, friend_id } = req.body;
    try {
        if (!user_id || !friend_id) {
            return res.status(400).json({ error: 'Valid user ID and/or friend ID are required' });
        }
        await pool.query('INSERT INTO friends (user_id, friend_id) VALUES ($1, $2), ($2, $1)', [user_id, friend_id]);
        res.status(200).json({ message: 'Friend added successfully' });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while adding friend' });
    }
});

export default router;
//DONE!