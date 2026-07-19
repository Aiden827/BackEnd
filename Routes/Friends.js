import express from 'express';
import cors from 'cors';
import pool from '../db.js';
import authenticateToken from '../middleware/authMiddleware.js';

const router = express.Router();

/* Pulls the list of friends of a user from database; 
uses user_id to pull friend_id's */
router.get('/recallFriends', authenticateToken, async(req, res) => {
    const user_id  = req.user.id;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const friends = await pool.query('SELECT f.friend_id, u.username FROM "Friends" f JOIN "Users" u ON f.friend_id = u.user_id WHERE f.user_id = $1', [user_id]);
        res.status(200).json(friends.rows);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching friends' });
    }
})

/* Adds friend_id to a user's friend list*/
router.post('/addFriend', authenticateToken, async(req, res) => {
    const { friend_id } = req.body;
    const user_id = req.user.id;
    try {
        if (!user_id || !friend_id) {
            return res.status(400).json({ error: 'Valid user ID and/or friend ID are required' });
        }
        await pool.query('INSERT INTO "Friends" (user_id, friend_id) VALUES ($1, $2), ($2, $1) ON CONFLICT DO NOTHING', [user_id, friend_id]);
        res.status(200).json({ message: 'Friend added successfully' });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while adding friend' });
    }
});

//get friend stats
router.get('/friendStats', authenticateToken, async (req, res) => {
    const user_id = req.user.id;
    console.log(req.user)
    console.log(user_id)
    try {
        const results = await pool.query('SELECT * FROM "Friends" f JOIN "Stats" s ON f.friend_id = s.user_id WHERE f.user_id = $1', [user_id]);
        res.status(200).json(results.rows);
    } catch(err) {
        console.log(err)
        res.status(500).json({ error: 'Failed to fetch friend stats'})
    }
})

//searching for friends through search bar; uses LIKE
router.get('/searchFriends', authenticateToken, async(req,res) => {
    const {username} = req.query;
    try {
        const result = await pool.query('SELECT user_id, username FROM "Users" WHERE username ILIKE $1', [`%${username}%`]);
        res.status(200).json(result.rows)
    } catch(err) {
        console.log(err)
        res.status(500).json({error: 'could not search'})
    }
})

export default router;
//DONE!