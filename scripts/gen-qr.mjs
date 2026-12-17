import fs from 'node:fs';
const svg = fs.readFileSync('public/assets/images/shamcash-qr.svg', 'utf8');
const b64 = Buffer.from(svg, 'utf8').toString('base64');
const content = `// Auto-generated ShamCash QR code data URI (encodes the wallet ID).\n// Regenerate from public/assets/images/shamcash-qr.svg if the QR changes.\nexport const SHAMCASH_QR =\n  'data:image/svg+xml;base64,${b64}';\n`;
fs.writeFileSync('src/qr-code.js', content, 'utf8');
console.log('src/qr-code.js written, base64 length:', b64.length);
