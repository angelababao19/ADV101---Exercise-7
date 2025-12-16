import db from "../../lib/db";

export default async function handler(req, res) {
  const userId = req.headers["x-user-id"];

  if (req.method === "GET") {
    const projectId = req.query.project_id;
    if (!projectId) return res.status(400).json({ error: "project_id required" });
    try {
      const [rows] = await db.query(
        `SELECT tm.user_id, tm.role, u.name, u.email FROM team_members tm JOIN users u ON tm.user_id = u.id WHERE tm.project_id = ?`,
        [projectId]
      );
      return res.status(200).json(rows || []);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to fetch members" });
    }
  }

  if (req.method === "POST") {
    if (!userId) return res.status(401).json({ error: "User ID required" });
    const { project_id, email, role } = req.body;
    if (!project_id || !email) return res.status(400).json({ error: "project_id and email required" });

    try {
      // verify requester is project owner
      const [proj] = await db.query("SELECT * FROM projects WHERE id = ? AND created_by = ?", [project_id, userId]);
      if (!proj || proj.length === 0) return res.status(403).json({ error: "Only project owner can invite" });

      // find user by email
      const [users] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
      if (!users || users.length === 0) return res.status(404).json({ error: "User not found" });

      const inviteUserId = users[0].id;

      // insert; ignore if already exists
      await db.query("INSERT IGNORE INTO team_members (user_id, project_id, role) VALUES (?, ?, ?)", [inviteUserId, project_id, role || "member"]);

      return res.status(201).json({ message: "Invited" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to invite" });
    }
  }

  if (req.method === "DELETE") {
    // Query params: ?project_id=...&user_id=...
    if (!userId) return res.status(401).json({ error: "User ID required" });
    const projectId = req.query.project_id;
    const memberUserId = req.query.user_id;
    if (!projectId || !memberUserId) return res.status(400).json({ error: "project_id and user_id required" });

    try {
      // verify requester is project owner
      const [proj] = await db.query("SELECT * FROM projects WHERE id = ? AND created_by = ?", [projectId, userId]);
      if (!proj || proj.length === 0) return res.status(403).json({ error: "Only project owner can remove members" });

      // prevent deleting the owner themselves via this endpoint
      if (String(memberUserId) === String(proj[0].created_by)) {
        return res.status(400).json({ error: "Cannot remove project owner" });
      }

      // delete membership
      await db.query("DELETE FROM team_members WHERE project_id = ? AND user_id = ?", [projectId, memberUserId]);

      return res.status(200).json({ message: "Member removed" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Failed to remove member" });
    }
  }

  res.status(405).json({ error: "Method not allowed" });
}