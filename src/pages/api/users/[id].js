export const config = {
  api: { bodyParser: { sizeLimit: '5mb' } }
};

import db from '../../../lib/db';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  const { id } = req.query;
  const userId = req.headers['x-user-id'];

  // Authorization: user can only edit their own profile
  if (!userId || parseInt(userId) !== parseInt(id)) {
    return res.status(403).json({ error: 'Unauthorized: cannot edit other users' });
  }

  try {
    if (req.method === 'GET') {
      // Fetch user profile
      const [rows] = await db.query('SELECT id, name, email, avatar_path, created_at FROM users WHERE id = ?', [id]);
      
      if (rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      return res.status(200).json(rows[0]);
    }

    if (req.method === 'PUT') {
      const { name, avatar_base64, current_password, new_password } = req.body;

      // Fetch current user data
      const [user] = await db.query('SELECT password_hash FROM users WHERE id = ?', [id]);
      if (user.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      // If password change requested, verify current password
      if (current_password && new_password) {
        const passwordMatch = await bcrypt.compare(current_password, user[0].password_hash);
        if (!passwordMatch) {
          return res.status(401).json({ error: 'Current password is incorrect' });
        }
      }

      // Prepare update data
      let updateQuery = 'UPDATE users SET';
      let updateValues = [];
      let updateFields = [];

      if (name) {
        updateFields.push('name = ?');
        updateValues.push(name);
      }

      let avatarPath = null;

      // Handle avatar upload (base64 image)
      if (avatar_base64) {
        try {
          // Create avatars directory if it doesn't exist
          const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'avatars');
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }

          // Extract base64 data and determine file type
          const matches = avatar_base64.match(/^data:image\/(\w+);base64,(.+)$/);
          if (!matches) {
            return res.status(400).json({ error: 'Invalid image format' });
          }

          const [, fileType, base64Data] = matches;
          const fileName = `avatar_${id}_${Date.now()}.${fileType === 'jpeg' ? 'jpg' : fileType}`;
          const filePath = path.join(uploadsDir, fileName);

          // Write file
          const buffer = Buffer.from(base64Data, 'base64');
          fs.writeFileSync(filePath, buffer);

          // Set avatar path for database
          avatarPath = `/uploads/avatars/${fileName}`;
          updateFields.push('avatar_path = ?');
          updateValues.push(avatarPath);
        } catch (err) {
          console.error('Avatar upload error:', err);
          return res.status(500).json({ error: 'Failed to upload avatar' });
        }
      }

      // Handle password update
      if (new_password) {
        const hashedPassword = await bcrypt.hash(new_password, 10);
        updateFields.push('password_hash = ?');
        updateValues.push(hashedPassword);
      }

      if (updateFields.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updateQuery += ' ' + updateFields.join(', ') + ' WHERE id = ?';
      updateValues.push(id);

      // Execute update
      await db.execute(updateQuery, updateValues);

      // Fetch updated user
      const [updatedUser] = await db.query('SELECT id, name, email, avatar_path FROM users WHERE id = ?', [id]);

      return res.status(200).json(updatedUser[0]);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('User API error:', err);
    res.status(500).json({ error: 'Server error: ' + (err.message || err) });
  }
}