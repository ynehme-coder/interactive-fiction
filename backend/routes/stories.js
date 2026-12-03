import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const router = express.Router();
const db = new DatabaseSync(fileURLToPath(new URL('../../dev.db', import.meta.url)));

router.get('/', (req, res) => {
    const stories = db.prepare('SELECT * FROM Story').all();
    res.json(stories);
});

router.post('/', (req, res) => {
    const { title, summary = '' } = req.body ?? {};

    if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'A title is required.' });
    }
    if (typeof summary !== 'string') {
        return res.status(400).json({ error: 'Summary must be a string.' });
    }
    try {
        const story = db.prepare(`
            INSERT INTO Story (title, summary, createdAt, updatedAt)
            VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING *
        `).get(title.trim(), summary);
        return res.status(201).json(story);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to create story.' });
    }
});

export default router;