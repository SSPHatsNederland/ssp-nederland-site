// Build-stap op Netlify: download alle SSP-afbeeldingen naar public/img zodat de site niet afhankelijk is van de SSP-server.
// Lukt het downloaden niet volledig, dan blijven de originele URL's staan (de site werkt dan nog steeds).
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = 'public';
const REMOTE = 'https://www.sspaccessoires.de/uploads/';
const files = (await readdir(ROOT)).filter(f => /\.(html|js|css)$/.test(f));
const re = /(?:category|product|banner|general\/images)\/[A-Za-z0-9_.\-]+\.(?:jpe?g|png)/g;

const paths = new Set();
for (const f of files) for (const m of (await readFile(path.join(ROOT, f), 'utf8')).matchAll(re)) paths.add(m[0]);

let failed = 0;
await Promise.all([...paths].map(async p => {
  try {
    const r = await fetch(REMOTE + p, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const out = path.join(ROOT, 'img', p);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, Buffer.from(await r.arrayBuffer()));
  } catch (e) { failed++; console.warn('Niet gedownload:', p, e.message); }
}));

if (failed) {
  console.warn(`${failed} van ${paths.size} afbeeldingen mislukt; originele URL's blijven staan.`);
} else {
  for (const f of files) {
    const fp = path.join(ROOT, f);
    await writeFile(fp, (await readFile(fp, 'utf8')).replaceAll(REMOTE, '/img/'));
  }
  console.log(`${paths.size} afbeeldingen lokaal opgeslagen.`);
}
