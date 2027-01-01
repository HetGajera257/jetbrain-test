import { exec } from 'node:child_process';
import { open } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(exec);
const MAX_BYTES = 5 * 1024 * 1024;

/** Resolves a file name inside the upload folder. Throws when it points outside. */
export function attachmentPath(uploadDir, name) {
  const root = resolve(uploadDir);
  const path = resolve(root, name);
  if (!path.startsWith(root)) throw new Error('Invalid attachment name');
  return path;
}

/** Reads an invoice attachment of at most 5 MB. */
export async function readAttachment(uploadDir, name) {
  const file = await open(attachmentPath(uploadDir, name));
  const { size } = await file.stat();
  if (size > MAX_BYTES) throw new Error('Attachment too large');
  const data = await file.readFile();
  await file.close();
  return data;
}

/** Creates a 200px preview next to the original image. */
export async function createThumbnail(uploadDir, name) {
  const source = attachmentPath(uploadDir, name);
  await run(`convert "${source}" -resize 200x200 "${source}.thumb.png"`);
  return `${source}.thumb.png`;
}
