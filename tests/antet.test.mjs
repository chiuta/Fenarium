// Antet „Ce este / Ce nu este / Ce spun dovezile” (static, fără browser). Rulare: node tests/antet.test.mjs [fișier.html]
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(HERE, '..', 'index.html');
const h = fs.readFileSync(file, 'utf8');
let ok = 0, bad = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ok  ', n); } else { bad++; console.log('  FAIL', n, x ?? ''); } };
const at = h.indexOf('data-ced="1"');
t('blocul .ced există', at > 0 && (h.match(/data-ced="1"/g) || []).length <= 3);
// blocul poate fi marcaj static sau un șir JS (apostrofurile sunt scăpate): normalizăm
const body = at > 0 ? h.slice(at, at + 30000).replace(/\\'/g, "'") : '';
for (const L of ['ro', 'en', 'fr', 'it', 'es', 'pt', 'de', 'hu']) {
  const d = body.match(new RegExp(`<div lang="${L}">(.*?)</div>`, 's'));
  t(`${L}: trei paragrafe etichetate`, !!d && (d[1].match(/<p><strong>[^<]+<\/strong> [^<]{25,}<\/p>/g) || []).length === 3);
}
t('regula CSS pentru html[lang] și rezerva en', /html\[lang\^="ro"\] \.ced>div\[lang="ro"\]/.test(h) && /\.ced>div\[lang="en"\]/.test(h));
t('fără script nou în bloc', !/<script/i.test(body.slice(0, 12000)));
console.log(`\n${ok} reușite, ${bad} eșuate`); process.exit(bad ? 1 : 0);
