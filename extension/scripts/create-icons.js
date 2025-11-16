/**
 * Create simple placeholder icons for the extension
 * In production, replace with proper icon files
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.join(__dirname, '../icons');

// Ensure icons directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Create SVG placeholder (will be converted to PNG in production)
const sizes = [16, 48, 128];

const createSVG = (size) => `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="#FF9900"/>
  <text x="50%" y="50%" font-family="Arial" font-size="${size * 0.4}" fill="white" text-anchor="middle" dominant-baseline="middle">IaC</text>
</svg>`;

sizes.forEach((size) => {
  const svgContent = createSVG(size);
  const outputPath = path.join(iconsDir, `icon${size}.svg`);
  fs.writeFileSync(outputPath, svgContent);
  console.log(`Created ${outputPath}`);
});

console.log('\n⚠ Note: SVG icons are placeholders.');
console.log('For production, convert to PNG using:');
console.log('  - Online tool: https://cloudconvert.com/svg-to-png');
console.log('  - Or use ImageMagick: convert icon.svg -resize 128x128 icon128.png');
