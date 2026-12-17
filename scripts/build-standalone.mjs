/**
 * Builds a fully self-contained HTML edition from the Vite output.
 * CSS, JavaScript, fonts, and local images are inlined. External links
 * (WhatsApp, Telegram, Khamsat, Mostaql, Facebook) remain ordinary links.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const sourceHtml = path.join(dist, 'index.html');

if (!fs.existsSync(sourceHtml)) {
  console.error('[standalone] dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const MIME = {
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function dataUri(assetPath) {
  const clean = assetPath.split('?')[0].split('#')[0];
  const filePath = path.join(dist, clean.replace(/^\//, ''));
  if (!fs.existsSync(filePath)) {
    console.warn('[standalone] Missing asset:', clean);
    return null;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

function inlineCssUrls(css) {
  return css.replace(/url\((['"]?)(\/[^)'"]+\.(?:woff2|webp|png|jpg|jpeg|svg))\1\)/g, (match, quote, url) => {
    const uri = dataUri(url);
    return uri ? `url("${uri}")` : match;
  });
}

let html = fs.readFileSync(sourceHtml, 'utf8');
let inlinedCss = 0;
let inlinedJs = 0;

html = html.replace(
  /<link[^>]*rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/g,
  (match, href) => {
    const file = path.join(dist, href.replace(/^\//, ''));
    if (!fs.existsSync(file)) return match;
    inlinedCss += 1;
    return `<style>\n${inlineCssUrls(fs.readFileSync(file, 'utf8'))}\n</style>`;
  },
);

html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>/g, '');
html = html.replace(/<link[^>]*rel="manifest"[^>]*>/g, '');
html = html.replace(/<link[^>]*rel="preload"[^>]*as="font"[^>]*>/g, '');

// Inline the tiny theme boot script.
html = html.replace(/<script[^>]*src="\/theme-init\.js"[^>]*><\/script>/g, () => {
  const file = path.join(dist, 'theme-init.js');
  if (!fs.existsSync(file)) return '';
  return `<script>\n${fs.readFileSync(file, 'utf8')}\n</script>`;
});

// Inline the application bundle (Vite emits a single entry chunk).
html = html.replace(
  /<script[^>]*type="module"[^>]*src="([^"]+\.js)"[^>]*><\/script>/g,
  (match, src) => {
    const file = path.join(dist, src.replace(/^\//, ''));
    if (!fs.existsSync(file)) return match;
    inlinedJs += 1;
    const code = fs.readFileSync(file, 'utf8').replace(/<\/script/gi, '<\\/script');
    return `<script type="module">\n${code}\n</script>`;
  },
);

// Remove the production CSP meta: inline scripts are the point of this edition.
html = html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>\s*/gi, '');

// Convert the workspace picture to one inline image.
html = html.replace(/<picture>[\s\S]*?<\/picture>/g, (picture) => {
  const src = picture.match(/data-standalone-src="([^"]+)"/)?.[1];
  const alt = picture.match(/alt="([^"]*)"/)?.[1] || '';
  const width = picture.match(/width="(\d+)"/)?.[1] || '960';
  const height = picture.match(/height="(\d+)"/)?.[1] || '640';
  const uri = src ? dataUri(src) : null;
  if (!uri) return picture;
  return `<img src="${uri}" alt="${alt}" width="${width}" height="${height}" loading="lazy" decoding="async">`;
});

// Inline any remaining local images (apple touch icon and similar).
html = html.replace(/(src|href)="(\/assets\/images\/[^"]+\.(?:png|jpe?g|webp|svg))"/g, (match, attr, url) => {
  const uri = dataUri(url);
  return uri ? `${attr}="${uri}"` : match;
});

html = html.replace(/ data-standalone-src="[^"]*"/g, '');
html = html.replace(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" class="icon-sprite"/, '<svg xmlns="http://www.w3.org/2000/svg" class="icon-sprite"');

const spriteFile = path.join(dist, 'assets', 'icons', 'sprite.svg');
if (fs.existsSync(spriteFile)) {
  const sprite = fs.readFileSync(spriteFile, 'utf8');
  html = html.replace('<body>', `<body>\n${sprite}`);
}

html = html.replace(
  '<!doctype html>',
  '<!doctype html>\n<!-- Self-contained edition. Generated from the source project; run `npm run build` to refresh. -->',
);

fs.writeFileSync(path.join(dist, 'standalone.html'), html, 'utf8');
fs.writeFileSync(path.join(root, 'standalone.html'), html, 'utf8');

const remaining = [...html.matchAll(/(?:src|href)="(\/(?:assets|fonts)\/[^"]+)"/g)].map((m) => m[1]);
if (remaining.length) {
  console.warn('[standalone] Remaining local references:', [...new Set(remaining)]);
}

console.log(
  `[standalone] dist/standalone.html written (${(html.length / 1024).toFixed(0)} KB, ${inlinedCss} CSS, ${inlinedJs} JS).`,
);
