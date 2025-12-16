import db from "../../lib/db";

export default async function handler(req, res) {
  const userId = req.headers["x-user-id"];

  if (req.method === "GET") {
    const taskId = req.query.task_id;
    if (!taskId) return res.status(400).json({ error: "task_id required" });
    try {
      const [rows] = await db.query(
        `SELECT c.id, c.content, c.created_at, c.user_id, u.name as user_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.task_id = ? ORDER BY c.created_at ASC`,
        [taskId]
      );
      return res.status(200).json(rows || []);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch comments" });
    }
  }

  if (req.method === "POST") {
    const { task_id, content } = req.body;
    if (!userId) return res.status(401).json({ error: "User ID required" });
    if (!task_id || !content) return res.status(400).json({ error: "task_id and content required" });
    try {
      const [result] = await db.query(
        "INSERT INTO comments (task_id, user_id, content, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
        [task_id, userId, content]
      );
      const [rows] = await db.query(
        "SELECT c.id, c.content, c.created_at, c.user_id, u.name as user_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?",
        [result.insertId]
      );
      return res.status(201).json(rows[0]);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to create comment" });
    }
  }

  if (req.method === "PUT") {
    // Edit comment
    const { id, content } = req.body;
    if (!userId) return res.status(401).json({ error: "User ID required" });
    if (!id || !content) return res.status(400).json({ error: "id and content required" });

    try {
      const [existing] = await db.query("SELECT * FROM comments WHERE id = ? AND user_id = ?", [id, userId]);
      if (!existing || existing.length === 0) {
        return res.status(404).json({ error: "Comment not found or not owned by user" });
      }

      await db.query("UPDATE comments SET content = ? WHERE id = ?", [content, id]);
      const [rows] = await db.query(
        "SELECT c.id, c.content, c.created_at, c.user_id, u.name as user_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?",
        [id]
      );
      return res.status(200).json(rows[0]);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to update comment" });
    }
  }

  if (req.method === "DELETE") {
    // Delete comment: id passed as query param ?id=...
    const id = req.query.id;
    if (!userId) return res.status(401).json({ error: "User ID required" });
    if (!id) return res.status(400).json({ error: "id required" });

    try {
      const [existing] = await db.query("SELECT * FROM comments WHERE id = ? AND user_id = ?", [id, userId]);
      if (!existing || existing.length === 0) {
        return res.status(404).json({ error: "Comment not found or not owned by user" });
      }

      await db.query("DELETE FROM comments WHERE id = ?", [id]);
      return res.status(200).json({ message: "Comment deleted" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to delete comment" });
    }
  }

  res.status(405).json({ error: "Method not allowed" });
}