import express from 'express';
import cors from 'cors';
import pool from './db.js';

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

//recall visibility settings from 
app.get('/recallVisible', async(req, res) => {
    const { user_id } = req.body
    try {
        if (!user_id) {res.status(400).json({ error: 'valid user required'})}
        await pool.query('SELECT showlesson, showqsdone, showstreak FROM UserSettings WHERE user_id = $1', [user_id]);
        res.status(200).json(UserSettings.row)
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'Error occured when fetching visibility settings'})
    }
})

app.put('changeVisible', async(req, res) => {
    const { user_id, showStreak, showQsDone, showLesson, showMin } = req.body;
    try {
        if (!user) {res.status(400).json({ error: 'valid user required' })}
        await pool.query('UPDATE UserSettings SET showstreak = COALESCE($1, showstreak), showlesson = COALESCE($2, showlesson), showqsdone = COALESCE($3, showqsdone), showMinTdy = COALESCE($4, showMinTdy WHERE user_id = $5', [showStreak ?? null, showQsDone ?? null, showLesson ?? null, showMin ?? null, user_id])
        res.status(200).json({message: 'Success!'})
    } catch(err) {
        console.log(err)
        res.status(500).json({error: 'Error occured when updating Visible Settings'})
    }
})