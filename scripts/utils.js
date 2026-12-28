import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** A repository can be named company-brain. Its root is not a Brain folder. */
const isRepoRoot = (dir) => fs.existsSync(path.join(dir, '.git'));

/**
 * Finds the company-brain/ folder to work on: the nearest one at or above
 * `start`. The plugin's own scripts live elsewhere, so the Brain is always
 * looked up from where the command runs.
 */
export function findBrain(start = process.cwd()) {
  for (let dir = path.resolve(start); ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'company-brain');
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory() && !isRepoRoot(candidate)) {
      return candidate;
    }
    if (path.dirname(dir) === dir) return null;
  }
}

/** The example Brain that ships with Bravenger. */
export const EXAMPLE_BRAIN = path.join(ROOT, 'company-brain');
export const BRAIN_DIR = findBrain() ?? path.join(process.cwd(), 'company-brain');

/** The Brain folder that holds `filePath`, or null. */
export function brainOf(filePath) {
  let dir = path.parse(filePath).root;
  for (const part of filePath.slice(dir.length).split(path.sep)) {
    dir = path.join(dir, part);
    if (part.toLowerCase() === 'company-brain' && !isRepoRoot(dir)) return dir;
  }
  return null;
}

export function getAllMdFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...getAllMdFiles(full));
    else if (entry.name.endsWith('.md')) results.push(full);
  }
  return results;
}

export function rel(filePath, root = ROOT) {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

/** True when the module at `metaUrl` was invoked directly (`node scripts/foo.js`). */
export function isMain(metaUrl) {
  // The real path matters: plugins can be loaded through a symlink.
  return Boolean(process.argv[1]) && metaUrl === pathToFileURL(fs.realpathSync(process.argv[1])).href;
}
