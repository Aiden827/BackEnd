import express from 'express';
import cors from 'cors';
import pool from './db.js';

const router = express.Router();

/* Get list of goals from database (table UserSettings)using user_id;
Noting that goals are stored as ints, as only numbers matter */
router.get('/recallGoals', async(req, res) => {
    const { user_id } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        const goals = await pool.query('SELECT qsdonegoal, mintdygoal, lessonsgoal, daysstreakgoal FROM usersettings WHERE user_id = $1', [user_id]);
        res.status(200).json(goals.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching goals' });
    }
})

/*update/add goals for user. 
Note that some goals may be null initially, and not all goals must be set */
router.put('/updateGoals', async(req, res) => {
    const { user_id, qsdonegoal, mintdygoal, lessonsgoal, daysstreakgoal } = req.body;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        await pool.query('UPDATE UserSettings SET qsdonegoal = COALESCE($1, qsdonegoal), mintdygoal = COALESCE($2, mintdygoal), lessonsgoal = COALESCE($3, lessonsgoal), daysstreakgoal = COALESCE($4, daysstreakgoal) WHERE user_id = $5', [qsdonegoal ?? null, mintdygoal ?? null, lessonsgoal ?? null, daysstreakgoal ?? null, user_id]  );
        res.status(200).json({ message: 'Goals updated successfully' });
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while updating goals' });
    }
});

export default router;
//DONE!