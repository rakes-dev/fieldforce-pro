import { Router } from 'express';
import { query } from '../../lib/postgres';
import { formatRow } from '../utils';

const router = Router();

router.post("/check-in", async (req, res) => {
  try {
    const { employeeId, checkInLat, checkInLng } = req.body;
    if (!employeeId) return res.status(400).json({ error: "employeeId is required for check-in" });

    const checkRes = await query(
      "SELECT * FROM attendance WHERE employee_id = $1 AND check_out_time IS NULL ORDER BY check_in_time DESC LIMIT 1",
      [employeeId]
    );

    if (checkRes.rows.length > 0) return res.status(400).json({ error: "Employee already has an active check-in session." });

    const checkInTime = new Date().toISOString();
    const insertSql = `INSERT INTO attendance (employee_id, check_in_time, check_in_lat, check_in_lng, route_data) VALUES ($1, $2, $3, $4, '[]'::jsonb) RETURNING *;`;
    const result = await query(insertSql, [employeeId, checkInTime, checkInLat || null, checkInLng || null]);
    res.status(201).json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const { employeeId, startDate, endDate } = req.query;
    let sql = `SELECT a.*, u.name as employee_name, u.email as employee_email FROM attendance a LEFT JOIN users u ON a.employee_id = u.id `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (employeeId) { conditions.push(`a.employee_id = $${params.length + 1}`); params.push(employeeId); }
    if (startDate && endDate) {
      conditions.push(`a.check_in_time >= $${params.length + 1}`); params.push(startDate);
      conditions.push(`a.check_in_time <= $${params.length + 1}`); params.push(endDate);
    }

    if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
    sql += " ORDER BY a.check_in_time DESC";

    const result = await query(sql, params);
    res.json(result.rows.map(formatRow));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/employee/:id/today", async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sql = `SELECT * FROM attendance WHERE employee_id = $1 AND check_in_time >= $2 ORDER BY check_in_time DESC LIMIT 1`;
    const result = await query(sql, [req.params.id, today.toISOString()]);
    if (result.rows.length === 0) return res.status(404).json(null);
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/check-out", async (req, res) => {
  try {
    const updateSql = `UPDATE attendance SET check_out_time = $1 WHERE id = $2 RETURNING *;`;
    const result = await query(updateSql, [new Date().toISOString(), parseInt(req.params.id, 10)]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Attendance record not found" });
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/route", async (req, res) => {
  try {
    const { lat, lng } = req.body;
    if (lat === undefined || lng === undefined) return res.status(400).json({ error: "lat and lng are required" });
    const coordinate = { lat, lng, timestamp: new Date().toISOString() };
    const appendSql = `UPDATE attendance SET route_data = route_data || $1::jsonb WHERE id = $2 RETURNING *;`;
    const result = await query(appendSql, [JSON.stringify(coordinate), parseInt(req.params.id, 10)]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Attendance record not found" });
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;