import db from '../../lib/db';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const [rows] = await db.query('SELECT * FROM tasks ORDER BY created_at DESC');
      return res.status(200).json(rows);
    }

    if (req.method === 'POST') {
      const { title, description, due_date, status } = req.body;
      if (!title || title.trim() === '') {
        return res.status(400).json({ error: 'Missing required field: title' });
      }

      const [result] = await db.execute(
        'INSERT INTO tasks (title, description, due_date, status) VALUES (?, ?, ?, ?)',
        [title, description || null, due_date || null, status || 'pending']
      );

      const newTask = {
        id: result.insertId,
        title,
        description: description || null,
        due_date: due_date || null,
        status: status || 'pending',
        created_at: new Date().toISOString()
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