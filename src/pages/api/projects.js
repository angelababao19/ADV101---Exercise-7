import db from "../../lib/db";

export default async function handler(req, res) {
  const userId = req.headers["x-user-id"];

  if (!userId) {
    return res.status(401).json({ error: "User ID required" });
  }

  if (req.method === "GET") {
    try {
      const conn = await db.getConnection();
      const [projects] = await conn.query(
        `SELECT * FROM projects WHERE created_by = ? ORDER BY created_at DESC`,
        [userId]
      );
      conn.release();
      return res.status(200).json(projects);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch projects" });
    }
  }

  if (req.method === "POST") {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Project name is required" });
    }

    try {
      const conn = await db.getConnection();
      const [result] = await conn.query(
        `INSERT INTO projects (name, description, created_by) VALUES (?, ?, ?)`,
        [name.trim(), description || null, userId]
      );
      conn.release();

      const newProject = {
        id: result.insertId,
        name: name.trim(),
        description: description || null,
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      return res.status(201).json(newProject);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to create project" });
    }
  }

  res.status(405).json({ error: "Method not allowed" });
}