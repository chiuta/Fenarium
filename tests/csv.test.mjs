// FENARIUM — export CSV al jurnalului (9.2.0): antet, citare, protecție împotriva formulelor, BOM, 8 limbi pentru buton.
// Rulare: node tests/csv.test.mjs   (Playwright: PW_ROOT / NODE_PATH; CHROMIUM_PATH opțional)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require = createRequire(process.env.PW_ROOT || '/opt/node-tools/package.json');
const {chromium} = require('playwright');
const FILE = 'file://' + path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html');
let ok = 0, bad = 0; const check = (n, c, x) => { if (c) { ok++; console.log('  ok   ' + n); } else { bad++; console.log('  FAIL ' + n, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const html = fs.readFileSync(FILE.slice(7), 'utf8');
for (const l of ['en', 'fr', 'it', 'es', 'pt', 'de', 'hu']) { const o = JSON.parse(html.match(new RegExp('id="i18n-' + l + '">(.*?)</script>', 's'))[1]); check('i18n 1185 în ' + l, typeof o['1185'] === 'string' && o['1185'].length > 3); }
const J = [
  {id: 'a1', d: '2026-10-01T10:00', sense: 'vaz', ex: 'Fosfena clasică', dur: 300, mood: 4, th: 'calm, liniște', col: 'violet "intens"', nt: 'linia 1\nlinia 2'},
  {id: 'a2', d: '2026-09-30T09:30', sense: 'auz', ex: '=HYPERLINK("x")', dur: 216, mood: 3, th: '', col: '+1', nt: ''}
];
const b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox']});
const ctx = await b.newContext({acceptDownloads: true, locale: 'en-US', reducedMotion: 'reduce'});
await ctx.route(/^https?:/, r => r.abort());
await ctx.addInitScript(j => { try { localStorage.setItem('fenarium.jurnal.v1', j); } catch (e) {} }, JSON.stringify(J));
const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(FILE); await p.waitForSelector('#tabs button'); await p.waitForTimeout(400);
const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => document.getElementById('jCsv').click())]);
check('nume fișier', dl.suggestedFilename() === 'fenarium-jurnal.csv', dl.suggestedFilename());
const txt = fs.readFileSync(await dl.path(), 'utf8');
check('BOM UTF-8', txt.charCodeAt(0) === 0xfeff);
const lines = txt.slice(1).split('\r\n');
check('antet', lines[0] === 'date,sense,experiment,duration_s,mood,thought,observed,notes', lines[0]);
check('sortat după dată (cea mai veche prima)', lines[1].startsWith('2026-09-30 09:30'), lines[1]);
check('formula neutralizată cu apostrof și citată', lines[1].includes(`"'=HYPERLINK(""x"")"`) && lines[1].includes(",'+1,"), lines[1]);
check('virgulă, ghilimele și linii noi tratate', lines[2].includes('"calm, liniște"') && lines[2].includes('"violet ""intens"""') && lines[2].includes('linia 1 linia 2'), lines[2]);
check('fără erori JS', errs.length === 0, errs);
await ctx.close(); await b.close(); console.log(`\n${ok} ok, ${bad} eșuate`); process.exit(bad ? 1 : 0);
