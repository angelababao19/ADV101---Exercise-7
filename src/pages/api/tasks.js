import db from '../../lib/db';

export default async function handler(req, res) {
  const userId = req.headers['x-user-id'];

  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    if (req.method === 'GET') {
      // Optionally support project_id query param for server-side filtering
      const projectId = req.query.project_id;
      if (projectId) {
        const [rows] = await db.query(
          'SELECT * FROM tasks WHERE user_id = ? AND project_id = ? ORDER BY created_at DESC',
          [userId, projectId]
        );
        return res.status(200).json(rows);
      }

      const [rows] = await db.query('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC', [userId]);
      return res.status(200).json(rows);
    }

    if (req.method === 'POST') {
      const { title, description, due_date, status, project_id, assigned_to } = req.body;
      if (!title || title.trim() === '') {
        return res.status(400).json({ error: 'Missing required field: title' });
      }

      // Insert - include project_id and assigned_to if present (they are nullable)
      const [result] = await db.execute(
        'INSERT INTO tasks (title, description, due_date, status, user_id, project_id, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          title,
          description || null,
          due_date || null,
          status || 'pending',
          userId,
          project_id || null,
          assigned_to || null,
        ]
      );

      const newTask = {
        id: result.insertId,
        title,
        description: description || null,
        due_date: due_date || null,
        status: status || 'pending',
        user_id: userId,
        project_id: project_id || null,
        assigned_to: assigned_to || null,
        created_at: new Date().toISOString(),
      };

      return res.status(201).json(newTask);
    }

    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  } catch (err) {
    console.error('API /api/tasks error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}