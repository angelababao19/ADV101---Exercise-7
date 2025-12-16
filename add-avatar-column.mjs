import db from './src/lib/db.js';

(async () => {
  try {
    await db.query("ALTER TABLE users ADD COLUMN avatar_path VARCHAR(255) NULL AFTER email");
    console.log('✓ avatar_path column added to users table');
    process.exit(0);
  } catch (err) {
    if (err && /Duplicate column|already exists/i.test(err.message)) {
      console.log('✓ avatar_path column already exists');
      process.exit(0);
    }
    console.error('✗ Error adding column:', err.message || err);
    process.exit(1);
  }
})();