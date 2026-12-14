import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const router = express.Router();
const db = new DatabaseSync(fileURLToPath(new URL('../../dev.db', import.meta.url)));

// Get all the stories
router.get('/', (req, res) => {
    const stories = db.prepare('SELECT * FROM Story').all();
    res.json(stories);
});

//Create a story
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

//Get a single story
router.get('/:id', (req, res) => {
    const story = db.prepare('SELECT * FROM Story WHERE id = ?').get(req.params.id);
    if (!story) {
        return res.status(404).json({ error: 'Story not found.' });
    }
    return res.json(story);
});

// Update a story
router.patch('/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'A valid story id is required.' });
    }

    const { title, summary } = req.body ?? {};
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
        return res.status(400).json({ error: 'Title must be a non-empty string.' });
    }
    if (summary !== undefined && typeof summary !== 'string') {
        return res.status(400).json({ error: 'Summary must be a string.' });
    }
    if (title === undefined && summary === undefined) {
        return res.status(400).json({ error: 'At least one field is required.' });
    }

    const story = db.prepare('SELECT * FROM Story WHERE id = ?').get(id);
    if (!story) {
        return res.status(404).json({ error: 'Story not found.' });
    }

    try {
        const updatedStory = db.prepare(`
            UPDATE Story
            SET title = COALESCE(?, title),
                summary = COALESCE(?, summary),
                updatedAt = CURRENT_TIMESTAMP
            WHERE id = ?
            RETURNING *
        `).get(
            title === undefined ? null : title.trim(),
            summary === undefined ? null : summary,
            id
        );
        return res.json(updatedStory);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to update story.' });
    }
});

// Delete Story
router.delete('/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'A valid story id is required.' });
    }

    try {
        const result = db.prepare('DELETE FROM Story WHERE id = ?').run(id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Story not found.' });
        }
        return res.status(204).send();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to delete story.' });
    }
});

//Publish Story
router.post('/:id/publish', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'A valid story id is required.' });
    }

    try {
        const story = db.prepare(`
            UPDATE Story
            SET publishedAt = CURRENT_TIMESTAMP,
                updatedAt = CURRENT_TIMESTAMP
            WHERE id = ?
            RETURNING *
        `).get(id);

        if (!story) {
            return res.status(404).json({ error: 'Story not found.' });
        }
        return res.json(story);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to publish story.' });
    }
});

export default router;