import sharp from 'sharp';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const svgPath = join(__dirname, '..', 'public', 'icons', 'icon.svg');
const iconsDir = join(__dirname, '..', 'public', 'icons');

async function generateIcons() {
  const svgBuffer = readFileSync(svgPath);
  
  for (const size of sizes) {
    const outputPath = join(iconsDir, `icon-${size}x${size}.png`);
    
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(outputPath);
    
    console.log(`Generated ${size}x${size} icon`);
  }
  
  // Generate apple-touch-icon
  const appleTouchPath = join(iconsDir, 'apple-touch-icon.png');
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(appleTouchPath);
  
  console.log('Generated apple-touch-icon');
  
  // Generate favicon
  const faviconPath = join(__dirname, '..', 'public', 'favicon.ico');
  await sharp(svgBuffer)
    .resize(32, 32)
    .png()
    .toFile(faviconPath.replace('.ico', '.png'));
  
  console.log('Generated favicon.png');
  
  console.log('All icons generated successfully!');
}

generateIcons().catch(console.error);
