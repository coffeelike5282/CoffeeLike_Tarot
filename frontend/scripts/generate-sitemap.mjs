import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');
const distDir = path.join(frontendRoot, 'dist');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://tarot.dalbitai.com').replace(/\/$/, '');

const cards = JSON.parse(fs.readFileSync(path.join(frontendRoot, 'src', 'data', 'tarotCards.json'), 'utf8'));
const today = new Date().toISOString().slice(0, 10);

const coreRoutes = [
  { loc: '/', changefreq: 'daily', priority: '1.0' },
  { loc: '/today', changefreq: 'daily', priority: '0.9' },
  { loc: '/love', changefreq: 'weekly', priority: '0.9' },
  { loc: '/career', changefreq: 'weekly', priority: '0.9' },
  { loc: '/money', changefreq: 'weekly', priority: '0.9' },
  { loc: '/yes-no', changefreq: 'weekly', priority: '0.9' },
  { loc: '/cards', changefreq: 'weekly', priority: '0.9' },
];

const cardRoutes = cards.map((card) => ({
  loc: `/cards/${card.slug}`,
  changefreq: 'monthly',
  priority: '0.8',
}));

const allRoutes = [...coreRoutes, ...cardRoutes];

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...allRoutes.map(
    (r) =>
      `  <url>\n    <loc>${SITE_URL}${r.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
  ),
  '</urlset>',
  '',
].join('\n');

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8');

// llms-full.txt 자동 생성 (78장 전체 요약 포함)
const llmsFull = [
  '# 커피라이크 AI 타로 (CoffeeLike Tarot) — 전체 리소스 인덱스',
  '',
  `기준 URL: ${SITE_URL}`,
  `최종 업데이트: ${today}`,
  '',
  '## 서비스 개요',
  '커피라이크 AI 타로는 달빛마루(DALBIT MARU)가 운영하는 무료 AI 타로 웹 서비스입니다.',
  '로그인·전화번호·강제 전면 광고 없이 1일 1회 기본 AI 타로(현재×미래 2카드 6,006가지 조합)와 맞춤 커피 페어링을 즉시 제공합니다.',
  '',
  '## 테마별 무료 AI 타로',
  `- 오늘의 타로 운세: ${SITE_URL}/today`,
  `- 연애운·속마음 타로: ${SITE_URL}/love`,
  `- 직업운·이직운 타로: ${SITE_URL}/career`,
  `- 금전운·재물운 타로: ${SITE_URL}/money`,
  `- 예스/노 결정 타로: ${SITE_URL}/yes-no`,
  `- 78장 타로 카드 대백과: ${SITE_URL}/cards`,
  '',
  '## 78장 타로 카드 전체 인덱스',
  ...cards.map((c) => {
    const kw = c.keywords.slice(0, 4).join(', ');
    const pairing = c.deep_interpretation?.coffee_pairing?.name || '';
    const msg = c.deep_interpretation?.oracle_message || c.fortune_telling?.[0] || '';
    return `- [${c.koreanName} (${c.englishName})](${SITE_URL}/cards/${c.slug}) | ${c.suitLabel} | 키워드: ${kw} | 커피 페어링: ${pairing} | 한 줄: ${msg}`;
  }),
  '',
].join('\n');

fs.writeFileSync(path.join(distDir, 'llms-full.txt'), llmsFull, 'utf8');
console.log(`✅ Generated dist/sitemap.xml (${allRoutes.length} URLs) and dist/llms-full.txt`);
