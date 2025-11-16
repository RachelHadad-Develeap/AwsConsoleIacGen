/**
 * Pack extension into a .zip file for distribution
 */
import archiver from 'archiver';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '../dist');
const outputFile = path.join(__dirname, '../aws-iac-generator.zip');

// Remove old zip if exists
if (fs.existsSync(outputFile)) {
  fs.unlinkSync(outputFile);
}

// Create zip
const output = fs.createWriteStream(outputFile);
const archive = archiver('zip', { zlib: { level: 9 } });

output.on('close', () => {
  console.log(`✓ Extension packed: ${outputFile}`);
  console.log(`  Size: ${(archive.pointer() / 1024).toFixed(2)} KB`);
  console.log('\nYou can now:');
  console.log('  1. Load unpacked: chrome://extensions (Developer mode → Load unpacked → select dist/)');
  console.log('  2. Or upload this .zip to Chrome Web Store');
});

archive.on('error', (err) => {
  throw err;
});

archive.pipe(output);
archive.directory(distDir, false);
archive.finalize();
