import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');
const distDir = path.join(frontendRoot, 'dist');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://tarot.dalbitai.com').replace(/\/$/, '');

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const cards = JSON.parse(fs.readFileSync(path.join(frontendRoot, 'src', 'data', 'tarotCards.json'), 'utf8'));

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function replaceMeta(html, { title, description, canonical, ogImage, jsonLd, bodyHtml }) {
  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  out = out.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`
  );
  out = out.replace(
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  out = out.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`
  );
  if (ogImage) {
    out = out.replace(
      /<meta property="og:image" content="[^"]*"\s*\/?>/,
      `<meta property="og:image" content="${escapeHtml(ogImage)}" />`
    );
    out = out.replace(
      /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
    );
  }
  out = out.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  out = out.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );

  if (jsonLd) {
    out = out.replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    );
  }

  out = out.replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);
  return out;
}

function writeRoute(routePath, html) {
  const clean = routePath.replace(/^\/+/, '');
  const targetDir = clean ? path.join(distDir, clean) : distDir;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

const THEMES = [
  {
    path: '/today',
    h1: '오늘의 무료 AI 타로',
    title: '오늘의 타로 운세 무료 | 로그인 없이 3초 AI 타로',
    description: '로그인 없이 무료로 보는 오늘의 타로 운세. 78장 타로 카드 중 현재와 미래 2장을 뽑아 오늘의 핵심 통찰과 커피 페어링을 즉시 받아보세요.',
  },
  {
    path: '/love',
    h1: '연애운 · 속마음 무료 AI 타로',
    title: '연애운 타로 무료 · 상대방 속마음 AI 타로 | 커피라이크 타로',
    description: '연애운과 상대방 속마음, 재회 흐름을 로그인 없이 무료 AI 타로로 확인하세요. 현재 관계의 기운과 앞으로의 전개, 맞춤 행동 조언을 제공합니다.',
  },
  {
    path: '/career',
    h1: '직업운 · 이직운 무료 AI 타로',
    title: '직업운·이직운 무료 AI 타로 | 커피라이크 타로',
    description: '로그인 없이 무료로 보는 직업운·이직운 AI 타로. 현재 커리어의 흐름과 앞으로의 기회, 피해야 할 선택까지 78장 타로 조합으로 분석합니다.',
  },
  {
    path: '/money',
    h1: '금전운 · 재물운 무료 AI 타로',
    title: '금전운·재물운 무료 AI 타로 | 커피라이크 타로',
    description: '금전운, 재물운, 사업운을 로그인 없이 무료 AI 타로로 확인하세요. 과장된 공포나 헛된 약속 대신 현실적인 재정 흐름과 주의점을 안내합니다.',
  },
  {
    path: '/yes-no',
    h1: '예스 / 노 결정 무료 AI 타로',
    title: '예스 노 타로 무료 · 빠른 결정 AI 타로 | 커피라이크 타로',
    description: '지금 연락할까, 신청할까, 미룰까? 로그인 없이 무료로 보는 예스 노 AI 타로. 긍정/보류 신호와 선택 시 주의할 포인트를 3초 만에 확인하세요.',
  },
];

let count = 0;

// 1. 홈(/) — JS 미실행 크롤러용 핵심 본문 프리렌더링
const homeBody = `
<main style="max-width:720px;margin:0 auto;padding:24px;color:#eae1dd;font-family:sans-serif;background:#161311">
  <h1>커피라이크 AI 타로 — 로그인 없이 무료 1일 1회 AI 타로</h1>
  <p>78장 라이더-웨이트 풀덱과 현재×미래 2카드 6,006가지 조합으로 오늘의 운세, 연애운, 재물운, 직업운을 로그인 없이 즉시 무료로 확인하고 맞춤 커피 페어링까지 받아보세요.</p>
  <nav>
    <a href="/today">오늘의 타로</a> | <a href="/love">연애운 타로</a> | <a href="/career">직업운 타로</a> | <a href="/money">금전운 타로</a> | <a href="/yes-no">예스/노 타로</a> | <a href="/cards">78장 타로 대백과</a>
  </nav>
</main>`;
writeRoute(
  '/',
  replaceMeta(template, {
    title: '커피라이크 AI 타로 | 로그인 없이 무료 1일 1회 AI 타로 리딩',
    description: '78장 라이더-웨이트 풀덱과 6,006가지 2카드 조합으로 오늘의 운세·연애운·재물운·직업운을 로그인 없이 즉시 무료로 확인하세요. 맞춤 커피 페어링까지 제공합니다.',
    canonical: `${SITE_URL}/`,
    bodyHtml: homeBody,
  })
);
count++;

// 2. 테마 랜딩 5종
for (const t of THEMES) {
  const canonical = `${SITE_URL}${t.path}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: t.h1,
    url: canonical,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'All',
    inLanguage: 'ko-KR',
    description: t.description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
  };
  const bodyHtml = `
<main style="max-width:720px;margin:0 auto;padding:24px;color:#eae1dd;font-family:sans-serif;background:#161311">
  <h1>${escapeHtml(t.h1)}</h1>
  <p>${escapeHtml(t.description)}</p>
  <p><a href="/">메인으로 돌아가기</a> | <a href="/cards">78장 타로 카드 대백과</a></p>
</main>`;
  writeRoute(t.path, replaceMeta(template, { title: t.title, description: t.description, canonical, jsonLd, bodyHtml }));
  count++;
}

// 3. /cards 대백과 인덱스
const cardsIndexCanonical = `${SITE_URL}/cards`;
const cardsIndexJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: '타로 카드 78장 뜻 대백과',
  url: cardsIndexCanonical,
  description: '메이저 아르카나 22장과 완드·컵·소드·펜타클 56장 전체의 의미와 커피 페어링 가이드',
  hasPart: cards.map((c) => ({
    '@type': 'DefinedTerm',
    name: `${c.koreanName} (${c.englishName})`,
    url: `${SITE_URL}/cards/${c.slug}`,
  })),
};
const cardsIndexBody = `
<main style="max-width:900px;margin:0 auto;padding:24px;color:#eae1dd;font-family:sans-serif;background:#161311">
  <h1>타로 카드 78장 뜻 대백과</h1>
  <p>메이저 아르카나 22장과 완드·컵·소드·펜타클 56장 전체의 키워드, 정방향·역방향 의미, 맞춤 커피 페어링을 확인하세요.</p>
  <ul>
    ${cards.map((c) => `<li><a href="/cards/${c.slug}">${escapeHtml(c.koreanName)} (${escapeHtml(c.englishName)})</a> — ${escapeHtml(c.keywords.slice(0, 3).join(', '))}</li>`).join('\n    ')}
  </ul>
</main>`;
writeRoute(
  '/cards',
  replaceMeta(template, {
    title: '타로 카드 78장 뜻 대백과 | 정방향·역방향·커피 페어링',
    description: '메이저 아르카나 22장과 마이너 56장 전체의 핵심 키워드, 정방향·역방향 의미, 주의사항, 추천 커피 페어링을 한눈에 확인하세요.',
    canonical: cardsIndexCanonical,
    jsonLd: cardsIndexJsonLd,
    bodyHtml: cardsIndexBody,
  })
);
count++;

// 4. /cards/:slug 개별 카드 78페이지
for (const c of cards) {
  const canonical = `${SITE_URL}/cards/${c.slug}`;
  const ogImage = c.image_url?.startsWith('http') ? c.image_url : `${SITE_URL}${c.image_url}`;
  const deep = c.deep_interpretation || {};
  const lightList = (c.meanings?.light || []).map((m) => `<li>${escapeHtml(m)}</li>`).join('');
  const shadowList = (c.meanings?.shadow || []).map((m) => `<li>${escapeHtml(m)}</li>`).join('');
  const ftList = (c.fortune_telling || []).map((m) => `<li>${escapeHtml(m)}</li>`).join('');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: '타로 대백과', item: `${SITE_URL}/cards` },
          { '@type': 'ListItem', position: 3, name: `${c.koreanName} (${c.englishName})`, item: canonical },
        ],
      },
      {
        '@type': 'DefinedTerm',
        name: `${c.koreanName} (${c.englishName})`,
        description: c.seoDescription,
        url: canonical,
        inDefinedTermSet: `${SITE_URL}/cards`,
      },
    ],
  };

  const bodyHtml = `
<main style="max-width:780px;margin:0 auto;padding:24px;color:#eae1dd;font-family:sans-serif;background:#161311">
  <nav><a href="/">홈</a> / <a href="/cards">78장 타로 대백과</a> / ${escapeHtml(c.koreanName)}</nav>
  <h1>${escapeHtml(c.koreanName)} (${escapeHtml(c.englishName)}) 타로 카드 뜻</h1>
  <p>분류: ${escapeHtml(c.suitLabel)} | 키워드: ${escapeHtml(c.keywords.join(', '))}</p>
  ${deep.oracle_message ? `<blockquote>${escapeHtml(deep.oracle_message)}</blockquote>` : ''}
  <h2>핵심 운세</h2><ul>${ftList}</ul>
  ${deep.spiritual_insight ? `<h2>심층 해석</h2><p>${escapeHtml(deep.spiritual_insight)}</p>` : ''}
  <h2>정방향 의미</h2><ul>${lightList}</ul>
  <h2>역방향 의미</h2><ul>${shadowList}</ul>
  ${deep.special_caution ? `<h2>주의할 점</h2><p>${escapeHtml(deep.special_caution)}</p>` : ''}
  ${deep.coffee_pairing?.name ? `<h2>추천 커피 페어링</h2><p>${escapeHtml(deep.coffee_pairing.name)} — ${escapeHtml(deep.coffee_pairing.desc || '')}</p>` : ''}
  <p><a href="/">이 카드로 무료 AI 심층 타로 바로 보기 →</a></p>
</main>`;

  writeRoute(
    `/cards/${c.slug}`,
    replaceMeta(template, {
      title: c.seoTitle,
      description: c.seoDescription,
      canonical,
      ogImage,
      jsonLd,
      bodyHtml,
    })
  );
  count++;
}

console.log(`✅ Prerendered ${count} static SEO/GEO HTML pages into dist/`);
