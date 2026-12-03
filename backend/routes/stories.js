import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const router = express.Router();
const db = new DatabaseSync(fileURLToPath(new URL('../../dev.db', import.meta.url)));

router.get('/', (req, res) => {
    const stories = db.prepare('SELECT * FROM Story').all();
    res.json(stories);
});

// router.post('/', (req,res)) => {
//     const 
// }

export default router;