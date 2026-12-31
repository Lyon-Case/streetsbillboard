/* ============================================================================
 * Streets Billboard — container entrypoint (Docker / Railway / Fly / VPS)
 * ----------------------------------------------------------------------------
 * Runs as root in the container so it can take ownership of a freshly mounted
 * persistent volume at DATA_DIR (which may arrive owned by root), then drops
 * privileges to the unprivileged "node" user before starting the server.
 *
 * If the container is already started as a non-root user (or on Windows),
 * the ownership/drop steps are skipped and the server starts normally.
 * ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;
if (isRoot) {
  const uid = Number(process.env.RUN_UID) || 1000;
  const gid = Number(process.env.RUN_GID) || 1000;
  const chownTree = (target) => {
    try {
      const stat = fs.lstatSync(target);
      if (stat.uid !== uid || stat.gid !== gid) fs.chownSync(target, uid, gid);
      if (stat.isDirectory()) {
        for (const entry of fs.readdirSync(target)) chownTree(path.join(target, entry));
      }
    } catch (err) {
      console.warn('[entrypoint] could not chown ' + target + ': ' + (err && err.message));
    }
  };
  // Make the application files readable and the data directory writable by
  // the unprivileged user the server will run as.
  chownTree(DATA_DIR);
  try { fs.chownSync(REPO_ROOT, uid, gid); } catch (e) { /* ignore */ }
  try {
    if (typeof process.setgroups === 'function') process.setgroups([gid]);
    process.setgid(gid);
    process.setuid(uid);
  } catch (err) {
    console.warn('[entrypoint] could not drop privileges: ' + (err && err.message));
  }
}

const { start } = await import('./index.js');
start();
