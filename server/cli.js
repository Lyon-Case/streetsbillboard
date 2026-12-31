/* ============================================================================
 * Streets Billboard — server maintenance CLI
 * ----------------------------------------------------------------------------
 *   npm run seed                          Reload the seed content (assets/cms-seed.json)
 *   npm run set-admin -- <email> <pass>   Create or update an administrator login
 *   node server/cli.js list-admins        Show administrator accounts
 *
 * Run these on the machine/server that owns the database file (DATA_DIR).
 * ========================================================================== */
import { seedContent, createAdmin, db, DB_PATH } from './db.js';

const [cmd, ...args] = process.argv.slice(2);

function usage() {
  console.log('Usage:');
  console.log('  node server/cli.js seed');
  console.log('  node server/cli.js set-admin <email> <password>');
  console.log('  node server/cli.js list-admins');
}

try {
  if (cmd === 'seed') {
    const counts = seedContent();
    console.log('Seed content loaded into ' + DB_PATH);
    console.log(counts);
  } else if (cmd === 'set-admin') {
    const email = args[0];
    const password = args[1];
    if (!email || !password) { usage(); process.exitCode = 1; }
    else {
      const admin = createAdmin(email, password);
      console.log('Administrator saved: ' + admin.email + ' (id ' + admin.id + ')');
    }
  } else if (cmd === 'list-admins') {
    const rows = db.prepare('SELECT id, email, created_at FROM admins ORDER BY id').all();
    for (const r of rows) console.log(`${r.id}\t${r.email}\t${r.created_at}`);
    if (!rows.length) console.log('(no administrators yet — the server creates one on first start)');
  } else {
    usage();
    if (cmd) process.exitCode = 1;
  }
} catch (err) {
  console.error('Error: ' + (err && err.message ? err.message : err));
  process.exitCode = 1;
}
