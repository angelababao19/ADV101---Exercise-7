import db from '../../../lib/db';

export default async function handler(req, res) {
  const { id } = req.query;
  const userId = req.headers['x-user-id'];

  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    if (req.method === 'PUT') {
      const { title, description, due_date, status, project_id, assigned_to } = req.body;

      // Verify task belongs to user
      const [existing] = await db.query('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [id, userId]);
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }

      await db.execute(
        'UPDATE tasks SET title = ?, description = ?, due_date = ?, status = ?, project_id = ?, assigned_to = ? WHERE id = ? AND user_id = ?',
        [
          title,
          description || null,
          due_date || null,
          status || 'pending',
          project_id || null,
          assigned_to || null,
          id,
          userId,
        ]
      );

      // Return updated row (simplified)
      const updated = {
        id: Number(id),
        title,
        description: description || null,
        due_date: due_date || null,
        status: status || 'pending',
        project_id: project_id || null,
        assigned_to: assigned_to || null,
      };

      return res.status(200).json(updated);
    }

    if (req.method === 'DELETE') {
      const [existing] = await db.query('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [id, userId]);
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }

      await db.execute('DELETE FROM tasks WHERE id = ? AND user_id = ?', [id, userId]);
      return res.status(200).json({ message: 'Task deleted' });
    }

    res.setHeader('Allow', ['PUT', 'DELETE']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err) {
    console.error('Task handler error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}