import React, { useMemo, useState } from 'react';
import { ArrowLeft, Search, Sparkles } from 'lucide-react';
import tarotCards from '../data/tarotCards.json';

const SUIT_TABS = [
  { id: 'all', label: '전체 (78)' },
  { id: 'major', label: '메이저 (22)' },
  { id: 'wands', label: '완드 (14)' },
  { id: 'cups', label: '컵 (14)' },
  { id: 'swords', label: '소드 (14)' },
  { id: 'coins', label: '펜타클 (14)' },
];

const CardIndexPage = ({ onNavigate }) => {
  const [suit, setSuit] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tarotCards.filter((card) => {
      if (suit !== 'all' && card.suit !== suit) return false;
      if (!q) return true;
      return (
        card.koreanName.toLowerCase().includes(q) ||
        card.englishName.toLowerCase().includes(q) ||
        card.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [suit, query]);

  const handleNav = (e, path) => {
    e.preventDefault();
    onNavigate?.(path);
  };

  return (
    <main className="w-full max-w-[920px] mx-auto px-2 py-6 space-y-6 text-left">
      <div className="flex items-center justify-between gap-3">
        <a
          href="/"
          onClick={(e) => handleNav(e, '/')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-coffee-light/70 hover:text-white"
        >
          <ArrowLeft size={16} /> 무료 AI 타로 뽑기
        </a>
        <span className="text-xs font-bold text-tech-blue">총 {filtered.length}장</span>
      </div>

      <header className="glass-panel p-6 sm:p-8 border border-white/10 space-y-3 text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tech-blue/15 border border-tech-blue/30 text-tech-blue text-xs font-black">
          <Sparkles size={13} /> 78장 라이더-웨이트 풀덱
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white break-keep">
          타로 카드 78장 뜻 대백과
        </h1>
        <p className="text-sm text-coffee-light/75 break-keep max-w-[540px] mx-auto">
          메이저 아르카나 22장과 완드·컵·소드·펜타클 56장의 키워드, 정방향·역방향 의미, 맞춤 커피 페어링을 한눈에 찾아보세요.
        </p>

        <div className="max-w-[400px] mx-auto relative pt-2">
          <Search size={16} className="absolute left-4 top-[60%] -translate-y-1/2 text-white/40" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="카드 이름 또는 키워드 검색 (예: 태양, 사랑, Fool)"
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-black/40 border border-white/15 focus:border-tech-blue text-sm text-white outline-none placeholder:text-white/35"
          />
        </div>
      </header>

      <div className="flex flex-wrap gap-2 justify-center">
        {SUIT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSuit(tab.id)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all border ${
              suit === tab.id
                ? 'bg-tech-blue text-white border-tech-blue shadow-lg shadow-tech-blue/25'
                : 'bg-white/[0.04] text-white/70 border-white/10 hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
        {filtered.map((card) => (
          <a
            key={card.slug}
            href={`/cards/${card.slug}`}
            onClick={(e) => handleNav(e, `/cards/${card.slug}`)}
            className="glass-panel p-3 border border-white/10 hover:border-tech-blue/50 transition-all group flex flex-col gap-2.5"
          >
            <div className="w-full aspect-[9/16] rounded-xl overflow-hidden bg-black/40 border border-white/10">
              <img
                src={card.image_url}
                alt={card.imageAlt}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-black text-white group-hover:text-tech-blue transition-colors truncate">
                {card.koreanName}
              </p>
              <p className="text-[11px] text-white/45 truncate">{card.englishName}</p>
              <p className="text-[10px] text-coffee-light/70 truncate pt-0.5">
                {card.keywords.slice(0, 3).join(' · ')}
              </p>
            </div>
          </a>
        ))}
      </div>
    </main>
  );
};

export default CardIndexPage;
