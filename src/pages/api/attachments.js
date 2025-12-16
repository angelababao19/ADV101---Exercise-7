export const config = {
  api: { bodyParser: { sizeLimit: '10mb' } }
};

import fs from "fs";
import path from "path";
import db from "../../lib/db";

export default async function handler(req, res) {
  // Validate X-User-ID header if request is not public (GET still needs auth here)
  // We'll check permissions consistently for both GET and POST.
  const userIdHeader = req.headers["x-user-id"];
  const uId = Number(userIdHeader);

  // If GET, allow it but require X-User-ID for permission checks to decide what to return
  if (!userIdHeader || !Number.isInteger(uId) || uId <= 0) {
    return res.status(401).json({ error: "User ID required (X-User-ID)" });
  }

  // Optional: Confirm user exists
  try {
    const [userRows] = await db.query("SELECT id FROM users WHERE id = ? LIMIT 1", [uId]);
    if (!userRows || userRows.length === 0) {
      return res.status(401).json({ error: "Invalid user" });
    }
  } catch (e) {
    console.error("User lookup error:", e);
    const detail = process.env.NODE_ENV === "production" ? undefined : e.message;
    return res.status(500).json({ error: "Server error", detail });
  }

  // GET: return attachments for a task (task_id query param)
  if (req.method === "GET") {
    const taskId = Number(req.query.task_id);
    if (!Number.isInteger(taskId) || taskId <= 0) return res.status(400).json({ error: "task_id required and must be a positive integer" });

    try {
      // Verify task exists and user's access (owner/assignee or project team member)
      const [taskRows] = await db.query("SELECT id, user_id, project_id, assigned_to FROM tasks WHERE id = ?", [taskId]);
      if (!taskRows || taskRows.length === 0) return res.status(404).json({ error: "Task not found" });
      const task = taskRows[0];

      if (String(task.user_id) !== String(uId) && String(task.assigned_to) !== String(uId)) {
        const [tm] = await db.query("SELECT 1 FROM team_members WHERE project_id = ? AND user_id = ? LIMIT 1", [task.project_id, uId]);
        if (!tm || tm.length === 0) {
          return res.status(403).json({ error: "Forbidden: user does not have permission to view attachments for this task" });
        }
      }

      // fetch attachments (include uploader name)
      const [rows] = await db.query(
        "SELECT a.id, a.file_url, a.uploaded_by, a.created_at, u.name AS uploaded_by_name FROM attachments a LEFT JOIN users u ON u.id = a.uploaded_by WHERE a.task_id = ? ORDER BY a.created_at DESC",
        [taskId]
      );
      return res.status(200).json(rows || []);
    } catch (err) {
      console.error("GET attachments error:", err);
      const detail = process.env.NODE_ENV === "production" ? undefined : err.message;
      return res.status(500).json({ error: "Failed to fetch attachments", detail });
    }
  }

  // POST: existing upload flow - unchanged (validate, write file, insert row)
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // From here on handle POST as before (already in your file):
  //  - validate task_id, user, access, write file, insert (with uploaded_by),
  //  - cleanup on db error, return { url } on success.
  // (Keep the current POST code you already have below)
  const { task_id, filename, data } = req.body;
  if (!task_id || !filename || !data) {
    return res.status(400).json({ error: "task_id, filename, data required" });
  }

  // Validate task_id is a positive integer
  const tId = Number(task_id);
  if (!Number.isInteger(tId) || tId <= 0) {
    return res.status(400).json({ error: "Invalid task_id" });
  }

  try {
    // Validate the task exists
    const [taskRows] = await db.query("SELECT id, user_id, project_id, assigned_to FROM tasks WHERE id = ?", [tId]);
    if (!taskRows || taskRows.length === 0) {
      return res.status(400).json({ error: "Invalid task_id: task not found" });
    }
    const task = taskRows[0];

    // Access check
    if (String(task.user_id) !== String(uId) && String(task.assigned_to) !== String(uId)) {
      const [tm] = await db.query("SELECT 1 FROM team_members WHERE project_id = ? AND user_id = ? LIMIT 1", [task.project_id, uId]);
      if (!tm || tm.length === 0) {
        return res.status(403).json({ error: "Forbidden: user does not have permission to add attachments to this task" });
      }
    }

    // Safe path & write
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.promises.mkdir(uploadsDir, { recursive: true });
    const safeName = `${Date.now()}_${String(filename).replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const filePath = path.join(uploadsDir, safeName);
    const buffer = Buffer.from(data, "base64");

    // Basic server-side size check
    const MAX_BYTES_SERVER = 10 * 1024 * 1024;
    if (buffer.length > MAX_BYTES_SERVER) {
      return res.status(413).json({ error: "Payload too large", detail: `File exceeds ${MAX_BYTES_SERVER} bytes` });
    }

    await fs.promises.writeFile(filePath, buffer);
    const publicUrl = `/uploads/${safeName}`;

    try {
      await db.query(
        "INSERT INTO attachments (task_id, file_url, uploaded_by, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
        [tId, publicUrl, uId]
      );

      return res.status(201).json({ url: publicUrl });
    } catch (dbErr) {
      // cleanup: delete file
      await fs.promises.unlink(filePath).catch(() => {});
      console.error("DB error saving attachment:", dbErr);
      const detail = process.env.NODE_ENV === "production" ? undefined : dbErr.message;
      return res.status(500).json({ error: "Failed to save attachment", detail });
    }
  } catch (err) {
    console.error("Attachments API error:", err);
    const detail = process.env.NODE_ENV === "production" ? undefined : err.message;
    return res.status(500).json({ error: "Failed to save attachment", detail });
  }
}