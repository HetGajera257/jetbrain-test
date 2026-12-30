import { exec } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const EXPORT_DIR = 'exports';

export function exportOrders(orders, filename) {
  const lines = orders.map((o) => `${o.id},${o.total_cents / 100},${o.status}`);
  const path = join(EXPORT_DIR, filename);
  try {
    writeFileSync(path, ['id,total,status', ...lines].join('\n'));
    exec(`gzip -k ${path}`);
  } catch (err) {
    // ignore
  }
  return path;
}

export function readExport(filename) {
  return readFileSync(join(EXPORT_DIR, filename), 'utf8');
}
