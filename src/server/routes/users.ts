import { Router } from 'express';
import { query } from '../../lib/postgres';
import { formatRow } from '../utils';

const router = Router();

const userBaseSelect = `SELECT id, name, mobile, email, role, requires_password_change, home_lat, home_lng, territory, created_by, updated_by, deleted_by, created_at, updated_at, deleted_at, CASE flag_status WHEN '1' THEN 'active' ELSE 'suspended' END AS status FROM users`;

router.get("/", async (req, res) => {
  try {
    const { role } = req.query;
    let sql = `${userBaseSelect} ORDER BY created_at DESC`;
    const params: any[] = [];
    
    if (role) {
      sql = `${userBaseSelect} WHERE role = $1 ORDER BY created_at DESC`;
      params.push(role);
    }
    
    const result = await query(sql, params);
    res.json(result.rows.map(formatRow));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const result = await query(`${userBaseSelect} WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { id, name, mobile, email, role, requiresPasswordChange, homeLat, homeLng, territory, status } = req.body;
    if (!id || !name || !email || !role) {
      return res.status(400).json({ error: "id, name, email, and role are required fields." });
    }

    const flagStatus = status === 'suspended' ? '0' : '1';
    const sql = `
      INSERT INTO users (id, name, mobile, email, role, requires_password_change, home_lat, home_lng, territory, flag_status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        mobile = EXCLUDED.mobile,
        email = EXCLUDED.email,
        role = EXCLUDED.role,
        requires_password_change = EXCLUDED.requires_password_change,
        home_lat = EXCLUDED.home_lat,
        home_lng = EXCLUDED.home_lng,
        territory = EXCLUDED.territory,
        flag_status = EXCLUDED.flag_status,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, name, mobile, email, role, requires_password_change, home_lat, home_lng, territory, CASE flag_status WHEN '1' THEN 'active' ELSE 'suspended' END AS status, created_at, updated_at;
    `;
    
    const result = await query(sql, [
      id, name, mobile || null, email, role, 
      requiresPasswordChange !== undefined ? requiresPasswordChange : true, 
      homeLat || null, homeLng || null, territory || null, flagStatus
    ]);
    
    res.status(201).json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { name, mobile, email, role, requiresPasswordChange, homeLat, homeLng, territory, status } = req.body;
    const fields: string[] = [];
    const values: any[] = [];
    let paramCounter = 1;

    if (name !== undefined) { fields.push(`name = $${paramCounter++}`); values.push(name); }
    if (mobile !== undefined) { fields.push(`mobile = $${paramCounter++}`); values.push(mobile); }
    if (email !== undefined) { fields.push(`email = $${paramCounter++}`); values.push(email); }
    if (role !== undefined) { fields.push(`role = $${paramCounter++}`); values.push(role); }
    if (requiresPasswordChange !== undefined) { fields.push(`requires_password_change = $${paramCounter++}`); values.push(requiresPasswordChange); }
    if (homeLat !== undefined) { fields.push(`home_lat = $${paramCounter++}`); values.push(homeLat); }
    if (homeLng !== undefined) { fields.push(`home_lng = $${paramCounter++}`); values.push(homeLng); }
    if (territory !== undefined) { fields.push(`territory = $${paramCounter++}`); values.push(territory); }
    if (status !== undefined) { fields.push(`flag_status = $${paramCounter++}`); values.push(status === 'suspended' ? '0' : '1'); }

    if (fields.length === 0) return res.status(400).json({ error: "No update fields provided." });

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.params.id);
    
    const sql = `UPDATE users SET ${fields.join(", ")} WHERE id = $${paramCounter} RETURNING id, name, mobile, email, role, requires_password_change, home_lat, home_lng, territory, CASE flag_status WHEN '1' THEN 'active' ELSE 'suspended' END AS status, created_at, updated_at`;
    const result = await query(sql, values);

    if (result.rows.length === 0) return res.status(404).json({ error: "User not found to update." });
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await query(
      `UPDATE users SET flag_status = '0', updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, name, mobile, email, role, CASE flag_status WHEN '1' THEN 'active' ELSE 'suspended' END AS status`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "User not found" });
    res.json({ message: "User suspended successfully", user: formatRow(result.rows[0]) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;