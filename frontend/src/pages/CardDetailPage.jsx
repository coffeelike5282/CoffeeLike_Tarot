import React from 'react';
import { ArrowLeft, Coffee, Sparkles, ChevronRight, Sun, Moon, AlertTriangle } from 'lucide-react';
import tarotCards from '../data/tarotCards.json';

const CardDetailPage = ({ slug, onNavigate, onDrawWithCard }) => {
  const idx = tarotCards.findIndex((c) => c.slug === slug);
  const card = idx >= 0 ? tarotCards[idx] : null;
  const prevCard = idx > 0 ? tarotCards[idx - 1] : null;
  const nextCard = idx >= 0 && idx < tarotCards.length - 1 ? tarotCards[idx + 1] : null;

  const handleNav = (e, path) => {
    e.preventDefault();
    onNavigate?.(path);
  };

  if (!card) {
    return (
      <main className="w-full max-w-[540px] glass-panel p-10 text-center space-y-4">
        <h1 className="text-xl font-black text-white">카드를 찾을 수 없습니다</h1>
        <a
          href="/cards"
          onClick={(e) => handleNav(e, '/cards')}
          className="inline-block px-5 py-3 rounded-xl bg-tech-blue text-white font-bold text-sm"
        >
          78장 대백과로 돌아가기
        </a>
      </main>
    );
  }

  const deep = card.deep_interpretation || {};
  const lightMeanings = card.meanings?.light || [];
  const shadowMeanings = card.meanings?.shadow || [];
  const pairing = deep.coffee_pairing;

  return (
    <main className="w-full max-w-[780px] mx-auto px-2 py-6 space-y-6 text-left">
      <nav aria-label="브레드크럼" className="flex items-center justify-between gap-2 text-xs text-white/55">
        <div className="flex items-center gap-1.5 flex-wrap">
          <a href="/" onClick={(e) => handleNav(e, '/')} className="hover:text-white">홈</a>
          <span>/</span>
          <a href="/cards" onClick={(e) => handleNav(e, '/cards')} className="hover:text-white">타로 대백과</a>
          <span>/</span>
          <span className="text-tech-blue font-bold">{card.koreanName}</span>
        </div>
        <a
          href="/cards"
          onClick={(e) => handleNav(e, '/cards')}
          className="inline-flex items-center gap-1 hover:text-white shrink-0"
        >
          <ArrowLeft size={14} /> 목록
        </a>
      </nav>

      <article className="glass-panel p-6 sm:p-8 border border-white/10 space-y-8">
        <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-center sm:items-start">
          <div className="w-48 sm:w-56 aspect-[9/16] rounded-2xl overflow-hidden border-2 border-tech-blue/40 shadow-2xl shrink-0 bg-black/40">
            <img src={card.image_url} alt={card.imageAlt} className="w-full h-full object-cover" />
          </div>

          <div className="space-y-4 flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-bold text-coffee-light">
              <span>{card.suitLabel}</span>
              {card.element && <span>· 원소: {card.element}</span>}
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                {card.koreanName}
              </h1>
              <p className="text-base font-bold text-tech-blue/80 mt-1">{card.englishName}</p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
              {card.keywords.map((kw, i) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-full bg-tech-purple/15 border border-tech-purple/30 text-purple-200 text-xs font-bold"
                >
                  #{kw}
                </span>
              ))}
            </div>
            {deep.oracle_message && (
              <blockquote className="p-4 rounded-xl bg-tech-blue/10 border-l-4 border-tech-blue text-sm sm:text-base font-bold text-white italic break-keep">
                "{deep.oracle_message}"
              </blockquote>
            )}
            <button
              type="button"
              onClick={() => onDrawWithCard?.(card)}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-coffee-light hover:bg-white text-coffee-dark font-black text-sm inline-flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              <Sparkles size={16} /> 이 카드로 무료 AI 심층 타로 바로 보기 <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* 한눈에 보는 운세 */}
        {card.fortune_telling.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-lg font-black text-white">핵심 운세 메시지</h2>
            <ul className="space-y-2 text-sm text-white/90 bg-white/[0.03] border border-white/10 rounded-2xl p-4">
              {card.fortune_telling.map((msg, i) => (
                <li key={i} className="break-keep">• {msg}</li>
              ))}
            </ul>
          </section>
        )}

        {/* 심층 해석 */}
        {deep.spiritual_insight && (
          <section className="space-y-2.5">
            <h2 className="text-lg font-black text-white">심층 오라클 해석</h2>
            <p className="text-sm sm:text-base text-coffee-light/90 leading-relaxed break-keep">
              {deep.spiritual_insight}
            </p>
          </section>
        )}

        {/* 정방향 / 역방향 의미 */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-emerald-500/[0.07] border border-emerald-400/20 space-y-2.5">
            <h2 className="text-sm font-black text-emerald-300 flex items-center gap-1.5">
              <Sun size={16} /> 정방향 · 빛의 의미
            </h2>
            <ul className="space-y-1.5 text-xs sm:text-sm text-white/85">
              {lightMeanings.map((m, i) => (
                <li key={i} className="break-keep">• {m}</li>
              ))}
            </ul>
          </div>
          <div className="p-5 rounded-2xl bg-rose-500/[0.07] border border-rose-400/20 space-y-2.5">
            <h2 className="text-sm font-black text-rose-300 flex items-center gap-1.5">
              <Moon size={16} /> 역방향 · 그림자 의미
            </h2>
            <ul className="space-y-1.5 text-xs sm:text-sm text-white/85">
              {shadowMeanings.map((m, i) => (
                <li key={i} className="break-keep">• {m}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* 주의사항 */}
        {deep.special_caution && (
          <section className="p-4 rounded-2xl bg-amber-500/[0.08] border border-amber-400/25 space-y-1.5">
            <h2 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
              <AlertTriangle size={15} /> 주의할 포인트
            </h2>
            <p className="text-sm text-white/85 leading-relaxed break-keep">{deep.special_caution}</p>
          </section>
        )}

        {/* 맞춤 커피 페어링 */}
        {pairing?.name && (
          <section className="p-5 rounded-2xl bg-gradient-to-br from-amber-900/30 to-black/50 border border-amber-400/25 space-y-1.5">
            <h2 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
              <Coffee size={15} /> {card.koreanName} 추천 커피 페어링
            </h2>
            <p className="text-base font-bold text-white">{pairing.name}</p>
            <p className="text-xs sm:text-sm text-coffee-light/85 leading-relaxed break-keep">{pairing.desc}</p>
          </section>
        )}

        {/* 하단 CTA */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-3 justify-between">
          {prevCard ? (
            <a
              href={`/cards/${prevCard.slug}`}
              onClick={(e) => handleNav(e, `/cards/${prevCard.slug}`)}
              className="px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs font-bold text-white/80"
            >
              ← 이전: {prevCard.koreanName}
            </a>
          ) : <div />}
          {nextCard && (
            <a
              href={`/cards/${nextCard.slug}`}
              onClick={(e) => handleNav(e, `/cards/${nextCard.slug}`)}
              className="px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs font-bold text-white/80 text-right"
            >
              다음: {nextCard.koreanName} →
            </a>
          )}
        </div>
      </article>
    </main>
  );
};

export default CardDetailPage;
