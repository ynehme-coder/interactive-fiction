import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const router = express.Router();
const db = new DatabaseSync(fileURLToPath(new URL('../../dev.db', import.meta.url)));

router.get('/stories/:storyId/scenes', (req, res) => {
    const storyId = Number.parseInt(req.params.storyId, 10);
    if (!Number.isInteger(storyId)) {
        return res.status(400).json({ error: 'A valid story id is required.' });
    }

    const story = db.prepare('SELECT id FROM Story WHERE id = ?').get(storyId);
    if (!story) {
        return res.status(404).json({ error: 'Story not found.' });
    }

    const scenes = db.prepare('SELECT * FROM Scene WHERE storyId = ?').all(storyId);
    return res.json(scenes);
});

router.post('/stories/:storyId/scenes', (req, res) => {
    const storyId = Number.parseInt(req.params.storyId, 10);
    if (!Number.isInteger(storyId)) {
        return res.status(400).json({ error: 'A valid story id is required.' });
    }

    const { title, body, isEnding = false } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'A title is required.' });
    }
    if (typeof body !== 'string') {
        return res.status(400).json({ error: 'Body must be a string.' });
    }
    if (typeof isEnding !== 'boolean') {
        return res.status(400).json({ error: 'isEnding must be a boolean.' });
    }

    const story = db.prepare('SELECT id FROM Story WHERE id = ?').get(storyId);
    if (!story) {
        return res.status(404).json({ error: 'Story not found.' });
    }

    try {
        const scene = db.prepare(`
            INSERT INTO Scene (storyId, title, body, isEnding, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING *
        `).get(storyId, title.trim(), body, isEnding ? 1 : 0);
        return res.status(201).json(scene);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to create scene.' });
    }
});

router.get('/scenes/:id', (req, res) => {
    const scene = db.prepare('SELECT * FROM Scene WHERE id = ?').get(req.params.id);
    if (!scene) {
        return res.status(404).json({ error: 'Scene not found.' });
    }
    return res.json(scene);
});

router.patch('/scenes/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'A valid scene id is required.' });
    }

    const { title, body, isEnding } = req.body ?? {};
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
        return res.status(400).json({ error: 'Title must be a non-empty string.' });
    }
    if (body !== undefined && typeof body !== 'string') {
        return res.status(400).json({ error: 'Body must be a string.' });
    }
    if (isEnding !== undefined && typeof isEnding !== 'boolean') {
        return res.status(400).json({ error: 'isEnding must be a boolean.' });
    }
    if (title === undefined && body === undefined && isEnding === undefined) {
        return res.status(400).json({ error: 'At least one field is required.' });
    }

    const scene = db.prepare('SELECT * FROM Scene WHERE id = ?').get(id);
    if (!scene) {
        return res.status(404).json({ error: 'Scene not found.' });
    }

    try {
        const updatedScene = db.prepare(`
            UPDATE Scene
            SET title = COALESCE(?, title),
                body = COALESCE(?, body),
                isEnding = COALESCE(?, isEnding),
                updatedAt = CURRENT_TIMESTAMP
            WHERE id = ?
            RETURNING *
        `).get(
            title === undefined ? null : title.trim(),
            body === undefined ? null : body,
            isEnding === undefined ? null : (isEnding ? 1 : 0),
            id
        );
        return res.json(updatedScene);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to update scene.' });
    }
});

router.delete('/scenes/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: 'A valid scene id is required.' });
    }

    try {
        const result = db.prepare('DELETE FROM Scene WHERE id = ?').run(id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Scene not found.' });
        }
        return res.status(204).send();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to delete scene.' });
    }
});

export default router;
