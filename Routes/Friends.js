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
        const friends = await pool.query(
            'SELECT f.friend_id, u.username FROM "Friends" f JOIN "Users" u ON f.friend_id = u.user_id WHERE f.user_id = $1 AND f.status = $2',
            [user_id, 'accepted']
        );
        res.status(200).json(friends.rows);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching friends' });
    }
})

/* Sends a friend request: inserts a single pending row and notifies the recipient */
router.post('/sendFriendRequest', authenticateToken, async(req, res) => {
    const { friend_id } = req.body;
    const user_id = req.user.id;
    try {
        if (!user_id || !friend_id) {
            return res.status(400).json({ error: 'Valid user ID and/or friend ID are required' });
        }
        if (user_id === friend_id) {
            return res.status(400).json({ error: 'Cannot send a friend request to yourself' });
        }

        const existing = await pool.query(
            'SELECT status, user_id FROM "Friends" WHERE (user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1)',
            [user_id, friend_id]
        );

        if (existing.rows.length > 0) {
            const row = existing.rows[0];
            if (row.status === 'accepted') {
                return res.status(409).json({ error: 'You are already friends' });
            }
            if (row.status === 'pending' && row.user_id === user_id) {
                return res.status(409).json({ error: 'Friend request already sent' });
            }
            if (row.status === 'pending' && row.user_id === friend_id) {
                return res.status(409).json({ error: 'This user already sent you a request — check your notifications' });
            }
        }

        await pool.query('INSERT INTO "Friends" (user_id, friend_id, status) VALUES ($1, $2, $3)', [user_id, friend_id, 'pending']);

        const sender = await pool.query('SELECT username FROM "Users" WHERE user_id = $1', [user_id]);
        const senderName = sender.rows[0]?.username ?? 'Someone';

        await pool.query(
            'INSERT INTO "notifs" (user_id, type, content, related_id) VALUES ($1, $2, $3, $4)',
            [friend_id, 'friend_request', `${senderName} sent you a friend request`, user_id]
        );

        res.status(201).json({ message: 'Friend request sent' });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while sending friend request' });
    }
});

/* Accepts or rejects a pending friend request via its notif.
Marks the notif's type as friend_request_accepted/rejected so the
frontend can persist the resolved state across reloads (not just in memory). */
router.post('/respondFriendRequest', authenticateToken, async(req, res) => {
    const { notif_id, action } = req.body; // 'accept' | 'reject'
    const user_id = req.user.id; // recipient
    try {
        if (!notif_id || !['accept', 'reject'].includes(action)) {
            return res.status(400).json({ error: 'Valid notif_id and action are required' });
        }
        const notif = await pool.query(
            'SELECT related_id FROM "notifs" WHERE notif_id = $1 AND user_id = $2 AND type = $3',
            [notif_id, user_id, 'friend_request']
        );
        if (notif.rows.length === 0) {
            return res.status(404).json({ error: 'Friend request not found' });
        }
        const sender_id = notif.rows[0].related_id;

        if (action === 'accept') {
            await pool.query('UPDATE "Friends" SET status = $1 WHERE user_id = $2 AND friend_id = $3', ['accepted', sender_id, user_id]);

            const reverseExists = await pool.query('SELECT 1 FROM "Friends" WHERE user_id = $1 AND friend_id = $2', [user_id, sender_id]);
            if (reverseExists.rows.length > 0) {
                await pool.query('UPDATE "Friends" SET status = $1 WHERE user_id = $2 AND friend_id = $3', ['accepted', user_id, sender_id]);
            } else {
                await pool.query('INSERT INTO "Friends" (user_id, friend_id, status) VALUES ($1, $2, $3)', [user_id, sender_id, 'accepted']);
            }
            await pool.query('UPDATE "notifs" SET "isRead" = true WHERE notif_id = $1', [notif_id]);
        } else {
            await pool.query('DELETE FROM "Friends" WHERE user_id = $1 AND friend_id = $2 AND status = $3', [sender_id, user_id, 'pending']);
        }

        const resolvedType = action === 'accept' ? 'friend_request_accepted' : 'friend_request_rejected';
        await pool.query(
            'UPDATE "notifs" SET "isRead" = true, type = $1 WHERE notif_id = $2',
            [resolvedType, notif_id]
        );

        res.status(200).json({ message: `Friend request ${action}ed` });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while responding to friend request' });
    }
});

//get friend stats
router.get('/friendStats', authenticateToken, async (req, res) => {
    const user_id = req.user.id;
    try {
        const results = await pool.query(
            'SELECT * FROM "Friends" f JOIN "Stats" s ON f.friend_id = s.user_id WHERE f.user_id = $1 AND f.status = $2',
            [user_id, 'accepted']
        );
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