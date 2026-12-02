import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../../lib/postgres';
import { formatRow } from '../utils';

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: "Identifier and password are required" });
    }

    const userRes = await query(
      "SELECT u.*, CASE u.flag_status WHEN '1' THEN 'active' ELSE 'suspended' END AS status FROM users u WHERE (email = $1 OR mobile = $1) AND u.flag_status = '1'",
      [identifier]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = userRes.rows[0];
    let isMatch = false;
    if (user.password && user.password.startsWith('$2a$')) {
      isMatch = await bcrypt.compare(password, user.password);
    } else {
      isMatch = password === user.mobile;
    }

    if (!isMatch) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    res.json({ user: formatRow(user) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/change-password", async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const userRes = await query("SELECT * FROM users WHERE id = $1", [userId]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = userRes.rows[0];
    let isMatch = false;
    if (user.password && user.password.startsWith('$2a$')) {
      isMatch = await bcrypt.compare(currentPassword, user.password);
    } else {
      isMatch = currentPassword === user.mobile;
    }

    if (!isMatch) {
      return res.status(401).json({ error: "Current password incorrect" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await query(
      "UPDATE users SET password = $1, requires_password_change = false, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
      [hashedPassword, userId]
    );

    res.json({ message: "Password updated successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;