import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

const SITE_URL = (process.env.VITE_SITE_URL || 'https://tarot.dalbitai.com').replace(/\/$/, '');
const HOST = new URL(SITE_URL).host;
const KEY = 'e4b7c29a6f1d4830b5a2c9e8d1f0734a';

const cards = JSON.parse(fs.readFileSync(path.join(frontendRoot, 'src', 'data', 'tarotCards.json'), 'utf8'));
const urlList = [
  `${SITE_URL}/`,
  `${SITE_URL}/today/`,
  `${SITE_URL}/love/`,
  `${SITE_URL}/career/`,
  `${SITE_URL}/money/`,
  `${SITE_URL}/yes-no/`,
  `${SITE_URL}/cards/`,
  ...cards.map((c) => `${SITE_URL}/cards/${c.slug}/`),
];

async function ping() {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: `${SITE_URL}/${KEY}.txt`,
      urlList,
    }),
  });
  console.log(`IndexNow response: HTTP ${res.status} (${urlList.length} URLs submitted)`);
}

ping().catch((err) => {
  console.error('IndexNow ping failed:', err);
  process.exit(1);
});
