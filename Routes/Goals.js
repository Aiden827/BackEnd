import express from 'express';
import cors from 'cors';
import pool from '../db.js';
import authenticateToken from '../middleware/authMiddleware.js';

const router = express.Router();

/* Get list of goals from database (table Goals)using user_id;
Noting that goals are stored as ints, as only numbers matter */
router.get('/recallGoals', authenticateToken, async(req, res) => {
    const user_id = req.user.id;
    try {
        if (!user_id) {
            return res.status(400).json({ error: 'Valid user ID is required' });
        }
        await pool.query('SELECT check_and_reset_daily($1)', [user_id]);
        const goals = await pool.query('SELECT * FROM "Goals" WHERE user_id = $1 AND active = true', [user_id]);
        res.status(200).json(goals.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while fetching goals' });
    }
})

//creating a new goal in Goals table
router.post('/createGoal', authenticateToken, async(req, res) => {
    const {goal_amnt, goalType} = req.body;
    const user_id = req.user.id;
    try {
        if (!goal_amnt || !user_id || goal_amnt === 0) {
            return res.status(400).json({ error: 'Valid goal amount and user ID are required' });
        }
        const result = await pool.query('INSERT INTO "Goals" (user_id, goal_amnt, "goalType") VALUES ($1, $2, $3) RETURNING *', [user_id, goal_amnt, goalType]);
        res.status(201).json(result.rows[0]);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occurred while creating goal' });
    }
});

/*update/add goals for user. 
Note that some goals may be null initially, and not all goals must be set */
router.put('/updateGoals', authenticateToken, async(req, res) => {
    const { goal_id, goal_amnt } = req.body;
    const user_id = req.user.id
    try {
        const result = await pool.query('UPDATE "Goals" SET goal_amnt = $1 WHERE goal_id = $2 AND user_id = $3 RETURNING *', [goal_amnt, goal_id, user_id]);
        res.status(200).json(result.rows[0]);
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Error occurred while updating goals' });
    }
});


/*delete goals */
router.delete('/deleteGoal', authenticateToken, async(req, res) => {
    const { goal_id } = req.body;
    const user_id = req.user.id;
    try {
        await pool.query('DELETE FROM "Goals" WHERE goal_id = $1 AND user_id = $2', [goal_id, user_id]);
        res.status(200).json({ message: 'Goal deleted successfully' });
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Error occurred while deleting goal' });
    }
});

export default router;
//DONE!