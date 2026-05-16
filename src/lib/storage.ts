import { promises as fs } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.cwd(), '.data');
const UPLOADS = path.join(ROOT, 'uploads');
const RESULTS = path.join(ROOT, 'results');
const PROBES = path.join(ROOT, 'probes');

let ensured = false;
async function ensure() {
  if (ensured) return;
  await fs.mkdir(UPLOADS, { recursive: true });
  await fs.mkdir(RESULTS, { recursive: true });
  await fs.mkdir(PROBES, { recursive: true });
  ensured = true;
}

export async function paths() {
  await ensure();
  return { ROOT, UPLOADS, RESULTS, PROBES };
}

export async function uploadPath(name: string) {
  await ensure();
  return path.join(UPLOADS, name);
}

export async function resultPath(name: string) {
  await ensure();
  return path.join(RESULTS, name);
}

export async function probePath(name: string) {
  await ensure();
  return path.join(PROBES, name);
}

export async function listResults() {
  await ensure();
  try {
    return await fs.readdir(RESULTS);
  } catch {
    return [];
  }
}
