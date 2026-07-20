import express from 'express';
import cors from 'cors';
import pool from '../db.js'

const router = express.Router();

/*fetches all units from the units table */
router.get('/getUnits', async (req, res) =>{
    try {
        const results = await pool.query('SELECT * FROM "Units"');
        res.status(200).json(results.rows);
    } catch(err) {
        res.status(500).json({ error: 'could not recall Units'});
    }
})

/*fetches lessons */
router.get('/getLessons/:unit_id', async (req, res) => {
    const { unit_id } = req.params;
    try {
        if (!unit_id) {
            return res.status(400).json({ error: 'no unit_id provided'})
        }
        const result = await pool.query('SELECT * FROM "Lessons" WHERE unit_id = $1', [unit_id]);
        res.status(200).json(result.rows)
    } catch(err) {
        console.log(err)
        res.status(500).json({ error: 'error when recalling lessons'})
    }
})

/*fetches questions for practice by limit, distributed across topics
using the weights set in LessonPractice for that lesson */
router.get('/getQuestions', async (req, res) => {
    const { lesson_id } = req.query;
    const limit = Number(req.query.limit) || 10;
    try {
        if (!lesson_id) {
            return res.status(400).json({ error: 'valid lesson is required'});
        }
        const practiceResult = await pool.query('SELECT * FROM "LessonPractice" WHERE lesson_id = $1', [lesson_id]);
        if (practiceResult.rows.length === 0) {
            return res.status(400).json({ error: 'no practice weights found for lesson'});
        } // would be an internal issue, as they will be assigned by lesson
        const practice = practiceResult.rows[0];

        const topics = [];
        for (let i = 1; i <= 5; i++) {
            const name = practice[`topic${i}_name`];
            const weight = practice[`topic${i}_weight`];
            if (name && weight) {
                topics.push({ name, weight });
            }
        }
        const totalWeight = topics.reduce((sum, t) => sum + t.weight, 0);

        let allocated = 0;
        topics.forEach(t => {
            t.count = Math.floor((t.weight / totalWeight) * limit);
            allocated += t.count;
        });
        let remainder = limit - allocated;
        for (let i = 0; remainder > 0; i = (i + 1) % topics.length, remainder--) {
            topics[i].count++;
        }

        const questions = [];
        for (const t of topics) {
            if (t.count <= 0) continue;
            const result = await pool.query('SELECT * FROM "Questions" WHERE lesson_id = $1 AND topic = $2 ORDER BY RANDOM() LIMIT $3', [lesson_id, t.name, t.count]);
            questions.push(...result.rows);
        }

        res.status(200).json(questions);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'could not recall questions'});
    }
})

/*fetches Review questions*/
router.get('/getReview', async (req, res) => {
    const selected = [].concat(req.query.lesson_ids); //specify "lesson_ids in frontend"
    const limit = Number(req.query.limit) || 10;
    const questions = [];
    try {
        if (!selected) {
            return res.status(400).json({ error: 'choose at least 1 lesson for review' });
        }
        const weightResult = await pool.query('SELECT q.topic, SUM(uw.counter) as total_weight FROM "UserWrong" uw JOIN "Questions" q ON uw.question_id = q.question_id WHERE q.lesson_id = ANY($1::int[]) GROUP BY q.topic', [selected]);
        //limit will be specified to be between 10-100
        
        const totalWeight = weightResult.rows.reduce((sum, w) => sum + w.total_weight,0);

        let allocated = 0
        weightResult.rows.forEach(t => 
            {t.count = Math.floor((t.total_weight/totalWeight) * limit);
            allocated += t.count
    });

    let remainder = limit - allocated;
    for (let i = 0; i < remainder; i++) {
        weightResult.rows[i].count++
    }
    for (let i = 0; i < weightResult.rows.length; i++) {
        const r = await pool.query('SELECT * FROM "Questions" WHERE topic = $1 ORDER BY RANDOM() LIMIT $2', [weightResult.rows[i].topic, weightResult.rows[i].count]);
        questions.push(...r.rows);
    }
        
    
        res.status(200).json(questions)
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'error occured when fetching review questions'})
    }
})

export default router