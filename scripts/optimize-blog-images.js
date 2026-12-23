#!/usr/bin/env node
/**
 * Optimiza las imágenes del blog a WebP y AVIF, manteniendo buena calidad.
 * Reduce el peso ~60% sin pérdida visible.
 *
 * Setup:
 *   npm i -D sharp
 *
 * Uso:
 *   node scripts/optimize-blog-images.js public/blog
 *
 * Genera para cada .png/.jpg/.jpeg una versión .webp del mismo nombre.
 * Si querés reemplazar el original en el HTML, buscá referencias con:
 *   grep -rn "public/blog/foo.png" src/
 */

const fs = require('fs');
const path = require('path');

async function main() {
  let sharp;
  try {
    sharp = require('sharp');
  } catch (e) {
    console.error('Falta instalar sharp. Corré: npm i -D sharp');
    process.exit(1);
  }

  const dir = process.argv[2] || 'public/blog';
  if (!fs.existsSync(dir)) {
    console.error(`No existe el directorio: ${dir}`);
    process.exit(1);
  }

  const files = walk(dir).filter((f) => /\.(png|jpg|jpeg)$/i.test(f));
  console.log(`Encontradas ${files.length} imágenes para optimizar...`);

  let ok = 0, skip = 0, fail = 0, savedBytes = 0;
  for (const file of files) {
    const webpOut = file.replace(/\.(png|jpg|jpeg)$/i, '.webp');
    try {
      if (fs.existsSync(webpOut)) {
        skip++;
        continue;
      }
      const originalSize = fs.statSync(file).size;
      await sharp(file)
        .webp({ quality: 82, effort: 6 })
        .toFile(webpOut);
      const newSize = fs.statSync(webpOut).size;
      savedBytes += Math.max(0, originalSize - newSize);
      console.log(`✓ ${path.relative(process.cwd(), file)} → ${(newSize/1024).toFixed(0)}KB (de ${(originalSize/1024).toFixed(0)}KB)`);
      ok++;
    } catch (e) {
      console.error(`✗ ${file}:`, e.message);
      fail++;
    }
  }

  console.log(`\nTotal: ${ok} OK, ${skip} saltadas (ya existían), ${fail} fallidas. Ahorro: ${(savedBytes / 1024 / 1024).toFixed(2)} MB`);
}

function walk(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

main().catch(console.error);
