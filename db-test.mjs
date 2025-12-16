import db from './src/lib/db.js';

(async () => {
  try {
    const [rows] = await db.query('SELECT 1+1 AS result');
    console.log('DB OK', rows);
    process.exit(0);
  } catch (e) {
    console.error('DB test error:', e && e.message ? e.message : e);
    process.exit(1);
  }
})();
