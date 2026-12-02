import { Router } from 'express';
import { query } from '../../lib/postgres';
import { formatRow } from '../utils';

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { employeeId, shopId, status } = req.query;
    const conditions: string[] = [];
    const params: any[] = [];
    let paramCounter = 1;

    if (employeeId) { conditions.push(`o.employee_id = $${paramCounter++}`); params.push(employeeId); }
    if (shopId) { conditions.push(`o.shop_id = $${paramCounter++}`); params.push(parseInt(shopId as string, 10)); }
    if (status) { conditions.push(`o.status = $${paramCounter++}`); params.push(status); }

    const baseSql = `SELECT o.id, o.employee_id, o.shop_id, o.shop_name, o.order_total, o.geo_lat, o.geo_lng, o.visit_selfie_url, o.items, o.status, o.created_at AS timestamp, o.updated_at, u.name AS employee_name FROM orders o LEFT JOIN users u ON o.employee_id = u.id`;
    const whereClause = conditions.length > 0 ? " WHERE " + conditions.join(" AND ") : "";
    const finalSql = `${baseSql}${whereClause} ORDER BY o.created_at DESC`;

    const result = await query(finalSql, params);
    res.json(result.rows.map(formatRow));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/employee/:id/today", async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sql = `SELECT id, employee_id, shop_id, shop_name, order_total, geo_lat, geo_lng, visit_selfie_url, items, status, created_at AS timestamp, updated_at FROM orders WHERE employee_id = $1 AND created_at >= $2 ORDER BY created_at DESC`;
    const result = await query(sql, [req.params.id, today.toISOString()]);
    res.json(result.rows.map(formatRow));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { employeeId, shopId, shopName, orderTotal, geoLat, geoLng, visitSelfieUrl, status, items, distributor } = req.body;
    if (!employeeId || !shopId || orderTotal === undefined) return res.status(400).json({ error: "employeeId, shopId, and orderTotal are required." });

    const insertSql = `INSERT INTO orders (employee_id, shop_id, shop_name, order_total, geo_lat, geo_lng, visit_selfie_url, status, items, distributor) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10) RETURNING id, employee_id, shop_id, shop_name, order_total, geo_lat, geo_lng, visit_selfie_url, items, status, created_at AS timestamp, updated_at, deleted_at;`;
    const result = await query(insertSql, [employeeId, shopId, shopName || null, orderTotal, geoLat || null, geoLng || null, visitSelfieUrl || null, status || 'pending', JSON.stringify(items || []), distributor || null]);
    res.status(201).json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { status, items, orderTotal, distributor } = req.body;
    const fields: string[] = [];
    const values: any[] = [];
    let paramCounter = 1;

    if (status !== undefined) { fields.push(`status = $${paramCounter++}`); values.push(status); }
    if (items !== undefined) { fields.push(`items = $${paramCounter++}`); values.push(JSON.stringify(items)); }
    if (orderTotal !== undefined) { fields.push(`order_total = $${paramCounter++}`); values.push(orderTotal); }
    if (distributor !== undefined) { fields.push(`distributor = $${paramCounter++}`); values.push(distributor); }

    if (fields.length === 0) return res.status(400).json({ error: "No order fields provided to update." });
    values.push(parseInt(req.params.id, 10));
    const sql = `UPDATE orders SET ${fields.join(", ")} WHERE id = $${paramCounter} RETURNING id, employee_id, shop_id, shop_name, order_total, geo_lat, geo_lng, visit_selfie_url, items, status, created_at AS timestamp, updated_at, deleted_at`;
    const result = await query(sql, values);
    if (result.rows.length === 0) return res.status(404).json({ error: "Order not found" });
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await query("DELETE FROM orders WHERE id = $1 RETURNING *", [parseInt(req.params.id, 10)]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Order not found" });
    res.json({ message: "Order deleted successfully.", order: formatRow(result.rows[0]) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;