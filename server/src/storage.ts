import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ARTIFACTS_DIR = path.join(__dirname, '../../artifacts');

/**
 * Save generated IaC code to artifacts directory
 */
export async function saveArtifact(filename: string, content: string): Promise<string> {
  // Ensure artifacts directory exists
  await fs.mkdir(ARTIFACTS_DIR, { recursive: true });

  const filepath = path.join(ARTIFACTS_DIR, filename);

  await fs.writeFile(filepath, content, 'utf-8');

  return filepath;
}

/**
 * Read an artifact file
 */
export async function readArtifact(filename: string): Promise<string> {
  const filepath = path.join(ARTIFACTS_DIR, filename);
  return fs.readFile(filepath, 'utf-8');
}

/**
 * List all artifacts
 */
export async function listArtifacts(): Promise<string[]> {
  try {
    const files = await fs.readdir(ARTIFACTS_DIR);
    return files.filter(f => !f.startsWith('.'));
  } catch (error) {
    return [];
  }
}
