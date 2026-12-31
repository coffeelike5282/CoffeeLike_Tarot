import React, { useState } from 'react';
import { ChevronDown, BookOpen, Compass, Sparkles } from 'lucide-react';
import { MAIN_FAQ_ITEMS, THEME_LIST } from '../data/seoThemes';
import tarotCards from '../data/tarotCards.json';

const FEATURED_SLUGS = ['the-fool', 'the-lovers', 'the-sun', 'the-moon', 'wheel-of-fortune', 'the-star'];

const SeoFaqSection = ({ onNavigate }) => {
  const [openIdx, setOpenIdx] = useState(0);
  const featuredCards = FEATURED_SLUGS.map((s) => tarotCards.find((c) => c.slug === s)).filter(Boolean);

  const handleLink = (e, path) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <section
      aria-label="달빛마루 AI 타로 소개 및 자주 묻는 질문"
      className="w-full max-w-[720px] mt-10 sm:mt-14 space-y-10 text-left px-1"
    >
      {/* 핵심 소개 블록 (SEO/GEO 인용 친화적 구조) */}
      <article className="glass-panel p-6 sm:p-8 space-y-5 border border-white/15 rounded-3xl">
        <div className="inline-flex items-center gap-2 text-xs font-black text-tech-blue uppercase tracking-widest">
          <Sparkles size={14} /> DALBIT MARU AI TAROT
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-white leading-tight break-keep">
          로그인 없이 3초 만에 여는 무료 AI 타로 상담
        </h2>
        <p className="text-sm sm:text-base text-coffee-light/80 leading-relaxed break-keep">
          달빛마루 AI 타로는 <strong>78장 라이더-웨이트 풀덱</strong>을 기반으로 현재와 미래 <strong>2카드 6,006가지 조합</strong>을 분석합니다.
          회원가입·전화번호·강제 전면 광고 없이 하루 1회 즉시 무료로 체험하고, 내 고민에 맞춘 핵심 통찰과 실천 조언을 받아 보세요.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
            <p className="text-2xl font-black text-tech-blue">78장</p>
            <p className="text-xs text-white/60 mt-1">메이저 22 + 마이너 56 풀덱</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
            <p className="text-2xl font-black text-tech-purple">6,006가지</p>
            <p className="text-xs text-white/60 mt-1">현재×미래 2카드 조합 해석</p>
          </div>
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
            <p className="text-2xl font-black text-coffee-light">0원</p>
            <p className="text-xs text-white/60 mt-1">로그인 없는 1일 1회 무료 체험</p>
          </div>
        </div>
      </article>

      {/* 테마별 무료 타로 바로가기 */}
      <div className="space-y-4">
        <h2 className="text-lg font-black text-white flex items-center gap-2">
          <Compass size={18} className="text-tech-blue" /> 고민별 무료 AI 타로
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {THEME_LIST.map((theme) => (
            <a
              key={theme.slug}
              href={theme.path}
              onClick={(e) => handleLink(e, theme.path)}
              className="last:col-span-2 sm:last:col-span-1 p-3.5 rounded-xl bg-white/[0.04] hover:bg-tech-blue/15 border border-white/10 hover:border-tech-blue/40 text-center text-xs sm:text-sm font-bold text-white/90 transition-all"
            >
              {theme.chipLabel}
            </a>
          ))}
        </div>
      </div>

      {/* 대표 타로 카드 대백과 미리보기 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <BookOpen size={18} className="text-coffee-light" /> 78장 타로 카드 대백과
          </h2>
          <a
            href="/cards"
            onClick={(e) => handleLink(e, '/cards')}
            className="text-xs font-bold text-tech-blue hover:underline whitespace-nowrap"
          >
            전체 78장 보기 →
          </a>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {featuredCards.map((card) => (
            <a
              key={card.slug}
              href={`/cards/${card.slug}`}
              onClick={(e) => handleLink(e, `/cards/${card.slug}`)}
              className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 transition-all"
            >
              <img
                src={card.image_url}
                alt={card.imageAlt}
                loading="lazy"
                decoding="async"
                className="w-10 h-16 rounded-md object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{card.koreanName}</p>
                <p className="text-[11px] text-white/50 truncate">{card.englishName}</p>
                <p className="text-[10px] text-tech-blue/80 truncate mt-0.5">
                  {card.keywords.slice(0, 2).join(' · ')}
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* 직답형 FAQ 아코디언 (GEO 인용 친화) */}
      <div className="space-y-3">
        <h2 className="text-lg font-black text-white">자주 묻는 질문 (FAQ)</h2>
        <div className="space-y-2.5">
          {MAIN_FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={idx} className="glass-panel border border-white/10 overflow-hidden rounded-2xl">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm sm:text-base font-bold text-white break-keep">{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={`text-white/50 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-coffee-light/80 leading-relaxed break-keep border-t border-white/5 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SeoFaqSection;
