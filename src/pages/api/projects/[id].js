import db from '../../../lib/db';

export default async function handler(req, res) {
  const { id } = req.query;
  const userId = req.headers['x-user-id'];

  if (!id) return res.status(400).json({ error: 'Missing project id' });

  try {
    if (req.method === 'GET') {
      // Fetch project
      const [rows] = await db.query('SELECT * FROM projects WHERE id = ?', [id]);
      if (!rows || rows.length === 0) {
        return res.status(404).json({ error: 'Project not found' });
      }
      const project = rows[0];
      // Mark ownership for client convenience
      project.isOwner = String(project.created_by) === String(userId);
      return res.status(200).json(project);
    }

    // Mutating actions require authentication
    if (!userId) return res.status(401).json({ error: 'User ID required' });

    // Update project (owner only)
    if (req.method === 'PUT') {
      const { name, description } = req.body;
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Project name is required' });
      }

      // Verify owner
      const [rows] = await db.query('SELECT created_by FROM projects WHERE id = ?', [id]);
      if (!rows || rows.length === 0) return res.status(404).json({ error: 'Project not found' });
      if (String(rows[0].created_by) !== String(userId)) return res.status(403).json({ error: 'Forbidden' });

      await db.query('UPDATE projects SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
        name.trim(),
        description || null,
        id,
      ]);

      const [updated] = await db.query('SELECT * FROM projects WHERE id = ?', [id]);
      const proj = updated[0];
      proj.isOwner = true;
      return res.status(200).json(proj);
    }

    // Delete project (owner only) - also remove tasks belonging to it
    if (req.method === 'DELETE') {
      const [rows] = await db.query('SELECT created_by FROM projects WHERE id = ?', [id]);
      if (!rows || rows.length === 0) return res.status(404).json({ error: 'Project not found' });
      if (String(rows[0].created_by) !== String(userId)) return res.status(403).json({ error: 'Forbidden' });

      // Delete tasks referencing this project first (to avoid FK issues)
      await db.query('DELETE FROM tasks WHERE project_id = ?', [id]);
      await db.query('DELETE FROM projects WHERE id = ?', [id]);

      return res.status(200).json({ message: 'Project deleted' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('projects/[id] API error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}