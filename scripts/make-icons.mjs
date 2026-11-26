// Renders the PWA icons from the shrinking-rows mark. Usage: npm run icons
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const outDir = new URL('../public/icons/', import.meta.url);
await mkdir(outDir, { recursive: true });

const INK = '#2F7268';
const ACCENT = '#EBD083';

/**
 * @param {number} radius corner rounding; 0 for full-bleed (maskable and iOS add their own mask)
 * @param {number} scale artwork scale; maskable icons keep their art inside the central 80%
 */
const icon = (radius, scale) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="${INK}"/>
  <g transform="translate(256 256) scale(${scale * 15}) translate(-12 -12)"
     fill="none" stroke="${ACCENT}" stroke-width="2.6" stroke-linecap="round">
    <path d="M4 6h16M7 12h10M10 18h4"/>
  </g>
</svg>`;

const targets = [
  { file: 'icon-192.png', size: 192, svg: icon(96, 1) },
  { file: 'icon-512.png', size: 512, svg: icon(96, 1) },
  { file: 'icon-maskable-512.png', size: 512, svg: icon(0, 0.78) },
  { file: 'apple-touch-icon.png', size: 180, svg: icon(0, 1) },
];

for (const { file, size, svg } of targets) {
  const png = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
  await writeFile(new URL(file, outDir), png);
  console.log('wrote', file, `${size}×${size}`);
}
