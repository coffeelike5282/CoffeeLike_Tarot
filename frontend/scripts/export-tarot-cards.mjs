import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

function loadEnv() {
  const envPath = path.join(frontendRoot, '.env');
  const env = {};
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const value = trimmed.slice(eqIdx + 1).trim();
      env[key] = value;
    }
  }
  return env;
}

const SUIT_LABELS = {
  major: '메이저 아르카나',
  wands: '완드 (Wands)',
  cups: '컵 (Cups)',
  swords: '소드 (Swords)',
  coins: '펜타클 (Pentacles)',
};

const SUIT_ORDER = {
  major: 0,
  wands: 1,
  cups: 2,
  swords: 3,
  coins: 4,
};

function toSlug(englishName) {
  return englishName
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function main() {
  const env = loadEnv();
  const supabaseUrl = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 환경 변수를 찾을 수 없습니다.');
  }

  const res = await fetch(`${supabaseUrl}/rest/v1/tb_tarot_card?select=*`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Supabase tb_tarot_card 조회 실패: HTTP ${res.status}`);
  }

  const rawCards = await res.json();
  if (!Array.isArray(rawCards) || rawCards.length === 0) {
    throw new Error('tb_tarot_card 데이터가 비어 있습니다.');
  }

  const seenSlugs = new Set();
  const missingImages = [];

  const normalized = rawCards
    .map((card) => {
      const match = card.name.match(/^(.*?)\s*\((.*?)\)\s*$/);
      const koreanName = match ? match[1].trim() : card.name.trim();
      const englishName = match ? match[2].trim() : card.name.trim();
      let slug = toSlug(englishName);
      if (seenSlugs.has(slug)) {
        slug = `${slug}-${card.suit}-${card.rank}`;
      }
      seenSlugs.add(slug);

      const relImg = (card.image_url || '').replace(/^\//, '');
      const fullImgPath = path.join(frontendRoot, 'public', relImg);
      if (!card.image_url || !fs.existsSync(fullImgPath)) {
        missingImages.push({ name: card.name, image_url: card.image_url });
      }

      const keywords = Array.isArray(card.keywords) ? card.keywords : [];
      const fortuneTelling = Array.isArray(card.fortune_telling) ? card.fortune_telling : [];
      const deep = card.deep_interpretation || {};
      const suitLabel = SUIT_LABELS[card.suit] || card.suit;
      const summaryLead = deep.oracle_message || fortuneTelling[0] || `${koreanName} 카드의 핵심 의미를 확인하세요.`;

      return {
        id: card.id,
        slug,
        name: card.name,
        koreanName,
        englishName,
        rank: card.rank,
        suit: card.suit,
        suitLabel,
        element: card.element || null,
        aroma_note: card.aroma_note || null,
        story_tag: card.story_tag || null,
        image_url: card.image_url,
        imageAlt: `${koreanName} (${englishName}) 타로 카드 일러스트`,
        keywords,
        fortune_telling: fortuneTelling,
        meanings: card.meanings || { light: [], shadow: [] },
        deep_interpretation: deep,
        seoTitle: `${koreanName}(${englishName}) 타로 카드 뜻·정방향·역방향·커피 페어링`,
        seoDescription: `${koreanName}(${englishName}) 타로 카드의 핵심 키워드(${keywords.slice(0, 3).join(', ')}), 정방향·역방향 의미, 주의사항, 커피 페어링까지. ${summaryLead}`.slice(0, 155),
      };
    })
    .sort((a, b) => {
      const sDiff = (SUIT_ORDER[a.suit] ?? 99) - (SUIT_ORDER[b.suit] ?? 99);
      if (sDiff !== 0) return sDiff;
      return (a.rank ?? 0) - (b.rank ?? 0);
    });

  const outPath = path.join(frontendRoot, 'src', 'data', 'tarotCards.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(normalized, null, 2), 'utf8');

  console.log(`✅ Exported ${normalized.length} tarot cards to ${outPath}`);
  console.log(`✅ Unique slugs: ${seenSlugs.size}`);
  if (missingImages.length > 0) {
    console.warn(`⚠️ Missing image files (${missingImages.length}):`, missingImages.slice(0, 5));
  } else {
    console.log('✅ All 78 card image files verified under frontend/public/');
  }
}

main().catch((err) => {
  console.error('❌ export-tarot-cards failed:', err);
  process.exit(1);
});
