/**
 * Regenerates the Arabic translation dictionary from index.html.
 *
 * The HTML always contains the Arabic source text; this keeps the dictionary
 * in sync when copy is edited. Keys that only exist in JavaScript (status
 * messages, WhatsApp templates, validation errors) are preserved from the
 * existing dictionary. English remains a manual translation file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = path.join(root, 'index.html');
const arPath = path.join(root, 'src', 'translations.ar.json');
const enPath = path.join(root, 'src', 'translations.en.json');

const html = fs.readFileSync(htmlPath, 'utf8');
const existing = fs.existsSync(arPath)
  ? JSON.parse(fs.readFileSync(arPath, 'utf8'))
  : {};

function decode(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

const extracted = {};
const duplicates = [];
const tagPattern = /<([a-zA-Z][\w-]*)\b([^>]*\bdata-i18n="([^"]+)"[^>]*)>/g;
let match;
while ((match = tagPattern.exec(html))) {
  const [, tag, , key] = match;
  const close = html.indexOf(`</${tag}>`, match.index + match[0].length);
  if (close === -1) continue;
  const inner = html.slice(match.index + match[0].length, close).trim();
  if (!inner || inner.includes('<')) continue;
  const value = decode(inner);
  if (extracted[key] && extracted[key] !== value) duplicates.push(key);
  extracted[key] = value;
}

const attributes = [
  ['data-i18n-aria', 'aria-label'],
  ['data-i18n-placeholder', 'placeholder'],
  ['data-i18n-title', 'title'],
  ['data-i18n-label', 'label'],
  ['data-i18n-content', 'content'],
];

for (const [marker, attribute] of attributes) {
  const pattern = new RegExp(
    `<[a-zA-Z][\\w-]*\\b[^>]*\\b${marker}="([^"]+)"[^>]*>`,
    'g',
  );
  let found;
  while ((found = pattern.exec(html))) {
    const tag = found[0];
    const key = found[1];
    const valuePattern = new RegExp(`(?<![-\\w])${attribute}="([^"]*)"`);
    const value = tag.match(valuePattern);
    if (!value) continue;
    extracted[key] = decode(value[1]);
  }
}

// Metadata is updated from the actual tags, never from the key name itself.
const meta = [
  ['meta.title', /<title[^>]*>([\s\S]*?)<\/title>/],
  ['meta.description', /<meta\s+name="description"[^>]*>/],
  ['meta.ogTitle', /<meta\s+property="og:title"[^>]*>/],
  ['meta.ogDescription', /<meta\s+property="og:description"[^>]*>/],
];

const titleMatch = html.match(meta[0][1]);
if (titleMatch) extracted['meta.title'] = decode(titleMatch[1].trim());
for (const [key, pattern] of meta.slice(1)) {
  const tag = html.match(pattern)?.[0];
  if (!tag) continue;
  const content = tag.match(/(?<![-\w])content="([^"]*)"/);
  if (content) extracted[key] = decode(content[1]);
}

const merged = { ...existing, ...extracted };
const sorted = Object.fromEntries(Object.keys(merged).sort().map((key) => [key, merged[key]]));
fs.writeFileSync(arPath, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');

const english = fs.existsSync(enPath) ? JSON.parse(fs.readFileSync(enPath, 'utf8')) : {};
const missingEnglish = Object.keys(sorted).filter((key) => !english[key]);
const unusedEnglish = Object.keys(english).filter((key) => !sorted[key]);
const unusedArabic = Object.keys(existing).filter((key) => !extracted[key] && !unusedEnglish.includes(key));

console.log(`[i18n] ${Object.keys(sorted).length} Arabic keys (${Object.keys(extracted).length} from HTML).`);
if (duplicates.length) console.warn('[i18n] Duplicate keys with different text:', duplicates);
if (missingEnglish.length) console.warn('[i18n] Missing English keys:', missingEnglish);
if (unusedEnglish.length) console.warn('[i18n] English keys not present in Arabic:', unusedEnglish);
if (unusedArabic.length) console.warn('[i18n] JavaScript-only keys:', unusedArabic.length);
