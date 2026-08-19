import express from 'express';
import cors from 'cors';
import pool from '../db.js'
import authenticateToken from '../middleware/authMiddleware.js';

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
            const weight = Number(practice[`topic${i}_weight`]);
            if (name && weight) {
                topics.push({ name, weight });
            }
        }

        if (topics.length === 0) {
            return res.status(400).json({ error: 'no topics configured for this lesson' });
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
router.get('/getReview', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    const limit = Number(req.query.limit) || 10;

    try {
        if (!req.query.lesson_ids) {
            return res.status(400).json({ error: 'choose at least 1 lesson for review' });
        }
        const selected = [].concat(req.query.lesson_ids).map(Number);

        const result = await pool.query(
          `SELECT q.*, uw.weight
           FROM "UserWrong" uw
           JOIN "Questions" q ON uw.question_id = q.question_id
           WHERE q.lesson_id = ANY($1::int[]) AND uw.user_id = $2
           ORDER BY uw.weight DESC
           LIMIT $3`,
          [selected, userId, limit]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'no wrong-answer history found for selected lessons' });
        }

        res.status(200).json(result.rows);
    } catch(err) {
        console.log(err);
        res.status(500).json({ error: 'error occurred when fetching review questions' });
    }
});


// Lesson completion — just acknowledges, no accuracy computation
router.post('/submitLessonResults', authenticateToken, async (req, res) => {
    const { lesson_id, results } = req.body;
    const userId = req.user.id;
    try {
        const questionIds = results.map(r => r.questionId);

        const wrongRows = await pool.query(
          'SELECT question_id FROM "UserWrong" WHERE user_id = $1 AND question_id = ANY($2::int[])',
          [userId, questionIds]
        );
        const wrongSet = new Set(wrongRows.rows.map(r => r.question_id));

        const topicMap = {};
        for (const r of results) {
            if (!topicMap[r.topic]) {
                topicMap[r.topic] = { topic: r.topic, correct: 0, total: 0 };
            }
            topicMap[r.topic].total += 1;
            if (!wrongSet.has(r.questionId)) {
                topicMap[r.topic].correct += 1;
            }
        }

        const rankedTopics = Object.values(topicMap)
            .map(t => ({ topic: t.topic, accuracy: t.correct / t.total }))
            .sort((a, b) => b.accuracy - a.accuracy)
            .map(t => t.topic);

        await pool.query(
          `UPDATE "Stats"
           SET
             daysstreak = CASE
               WHEN mostrecent = CURRENT_DATE THEN daysstreak
               WHEN mostrecent = CURRENT_DATE - INTERVAL '1 day' THEN daysstreak + 1
               ELSE 1
             END,
             mostrecent = CURRENT_DATE
           WHERE user_id = $1`,
          [userId]
        );

        res.status(200).json({
            message: 'lesson completed',
            rankedTopics
        });
    } catch (err) {
        console.error('Error submitting lesson results:', err);
        res.status(500).json({ error: 'could not submit lesson results' });
    }
});

// Review completion — compiles topic accuracy breakdown
router.post('/submitReviewResults', authenticateToken, async (req, res) => {
    const { results } = req.body;
    const userId = req.user.id;
    try {
        const questionIds = results.map(r => r.questionId);

        const wrongRows = await pool.query(
          'SELECT question_id FROM "UserWrong" WHERE user_id = $1 AND question_id = ANY($2::int[])',
          [userId, questionIds]
        );
        const wrongSet = new Set(wrongRows.rows.map(r => r.question_id));

        const topicMap = {};
        for (const r of results) {
            if (!topicMap[r.topic]) {
                topicMap[r.topic] = { topic: r.topic, correct: 0, total: 0 };
            }
            topicMap[r.topic].total += 1;
            if (!wrongSet.has(r.questionId)) {
                topicMap[r.topic].correct += 1;
            }
        }

        const topicBreakdown = Object.values(topicMap)
            .map(t => ({ ...t, accuracy: t.correct / t.total }))
            .sort((a, b) => b.accuracy - a.accuracy);

        const overallCorrect = topicBreakdown.reduce((sum, t) => sum + t.correct, 0);
        const overallTotal = topicBreakdown.reduce((sum, t) => sum + t.total, 0);

        await pool.query(
          `UPDATE "Stats"
           SET
             daysstreak = CASE
               WHEN mostrecent = CURRENT_DATE THEN daysstreak
               WHEN mostrecent = CURRENT_DATE - INTERVAL '1 day' THEN daysstreak + 1
               ELSE 1
             END,
             mostrecent = CURRENT_DATE
           WHERE user_id = $1`,
          [userId]
        );

        res.status(200).json({
            overallAccuracy: overallCorrect / overallTotal,
            bestTopic: topicBreakdown[0]?.topic ?? null,
            worstTopic: topicBreakdown[topicBreakdown.length - 1]?.topic ?? null,
            topicBreakdown
        });
    } catch (err) {
        console.error('Error submitting review results:', err);
        res.status(500).json({ error: 'could not submit review results' });
    }
});

export default router;