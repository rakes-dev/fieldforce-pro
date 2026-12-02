import { Router } from 'express';
import { query } from '../../lib/postgres';
import { formatRow } from '../utils';

const router = Router();

router.get("/", async (req, res) => {
  try {
    const result = await query("SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 200");
    res.json(result.rows.map(formatRow));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { action, entity, entityId, actorUid, actorEmail, actorName, details } = req.body;
    if (!action || !entity) return res.status(400).json({ error: "action and entity are required." });

    const insertSql = `INSERT INTO audit_logs (action, entity, entity_id, actor_uid, actor_email, actor_name, timestamp, details) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, $7::jsonb) RETURNING *;`;
    const result = await query(insertSql, [action, entity, entityId || null, actorUid || null, actorEmail || null, actorName || null, JSON.stringify(details || {})]);
    res.status(201).json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;