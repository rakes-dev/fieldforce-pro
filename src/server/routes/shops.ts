import { Router } from 'express';
import { query } from '../../lib/postgres';
import { formatRow } from '../utils';

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { employeeId, status } = req.query;
    const conditions: string[] = [];
    const params: any[] = [];
    let paramCounter = 1;

    if (employeeId) { conditions.push(`s.employee_id = $${paramCounter++}`); params.push(employeeId); }
    if (status) {
      const flagStatus = (status as string).toLowerCase() === 'inactive' ? '0' : '1';
      conditions.push(`s.flag_status = $${paramCounter++}`);
      params.push(flagStatus);
    }

    const baseSql = `SELECT s.*, u.name as employee_name, CASE s.flag_status WHEN '1' THEN 'approved' ELSE 'inactive' END AS status FROM shops s LEFT JOIN users u ON s.employee_id = u.id`;
    const whereClause = conditions.length > 0 ? " WHERE " + conditions.join(" AND ") : "";
    const finalSql = `${baseSql}${whereClause} ORDER BY s.created_at DESC`;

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
    const sql = `SELECT s.*, CASE s.flag_status WHEN '1' THEN 'approved' ELSE 'inactive' END AS status FROM shops s WHERE s.employee_id = $1 AND s.created_at >= $2 ORDER BY s.created_at DESC`;
    const result = await query(sql, [req.params.id, today.toISOString()]);
    res.json(result.rows.map(formatRow));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const result = await query("SELECT s.*, CASE s.flag_status WHEN '1' THEN 'approved' ELSE 'inactive' END AS status FROM shops s WHERE id = $1", [parseInt(req.params.id, 10)]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Shop not found" });
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { employeeId, shopName, ownerName, phone, address, city, state, pincode, latitude, longitude, selfieWithShopImage, status } = req.body;
    if (!shopName || !ownerName || latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: "shopName, ownerName, latitude, and longitude are required." });
    }

    const flagStatus = (status as string)?.toLowerCase() === 'inactive' ? '0' : '1';
    const insertSql = `INSERT INTO shops (employee_id, shop_name, owner_name, phone, address, city, state, pincode, latitude, longitude, selfie_with_shop_image, flag_status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *, CASE flag_status WHEN '1' THEN 'approved' ELSE 'inactive' END AS status;`;
    const result = await query(insertSql, [employeeId || null, shopName, ownerName, phone || null, address || null, city || null, state || null, pincode || null, latitude, longitude, selfieWithShopImage || null, flagStatus]);
    res.status(201).json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { status, shopName, ownerName, phone, address, city, state, pincode } = req.body;
    const fields: string[] = [];
    const values: any[] = [];
    let paramCounter = 1;

    if (status !== undefined) { fields.push(`flag_status = $${paramCounter++}`); values.push((status as string).toLowerCase() === 'inactive' ? '0' : '1'); }
    if (shopName !== undefined) { fields.push(`shop_name = $${paramCounter++}`); values.push(shopName); }
    if (ownerName !== undefined) { fields.push(`owner_name = $${paramCounter++}`); values.push(ownerName); }
    if (phone !== undefined) { fields.push(`phone = $${paramCounter++}`); values.push(phone); }
    if (address !== undefined) { fields.push(`address = $${paramCounter++}`); values.push(address); }
    if (city !== undefined) { fields.push(`city = $${paramCounter++}`); values.push(city); }
    if (state !== undefined) { fields.push(`state = $${paramCounter++}`); values.push(state); }
    if (pincode !== undefined) { fields.push(`pincode = $${paramCounter++}`); values.push(pincode); }

    if (fields.length === 0) return res.status(400).json({ error: "No details provided to update." });
    values.push(parseInt(req.params.id, 10));
    const sql = `UPDATE shops SET ${fields.join(", ")} WHERE id = $${paramCounter} RETURNING *, CASE flag_status WHEN '1' THEN 'approved' ELSE 'inactive' END AS status`;
    const result = await query(sql, values);
    if (result.rows.length === 0) return res.status(404).json({ error: "Shop not found to update" });
    res.json(formatRow(result.rows[0]));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;