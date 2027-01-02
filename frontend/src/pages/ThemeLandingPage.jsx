import React from 'react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { THEME_LIST } from '../data/seoThemes';

const ThemeLandingPage = ({ theme, children, onNavigate, isInActiveReadingStep = false }) => {
  if (!theme) return children;

  const handleNav = (e, path) => {
    e.preventDefault();
    onNavigate?.(path);
  };

  return (
    <div className="w-full flex flex-col items-center gap-4 sm:gap-6">
      <div className="w-full max-w-[720px] flex items-center justify-between px-1">
        <a
          href="/"
          onClick={(e) => handleNav(e, '/')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-coffee-light/70 hover:text-white transition-colors"
        >
          <ArrowLeft size={14} /> 메인으로
        </a>
        {!isInActiveReadingStep && (
          <a
            href="/cards"
            onClick={(e) => handleNav(e, '/cards')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-tech-blue hover:underline"
          >
            <BookOpen size={14} /> 78장 타로 대백과
          </a>
        )}
      </div>

      {!isInActiveReadingStep && (
        <section className="w-full max-w-[540px] text-center space-y-1.5 px-2">
          <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight break-keep">
            {theme.h1}
          </h1>
          <p className="text-xs sm:text-sm text-coffee-light/75 leading-relaxed break-keep">
            {theme.subtitle}
          </p>
        </section>
      )}

      {children}

      {/* 테마별 FAQ (리딩 진행 구간에서는 시작 CTA에 집중하도록 숨김, 초기 진입·결과 화면에서는 노출) */}
      {!isInActiveReadingStep && (
        <section className="w-full max-w-[720px] glass-panel p-6 border border-white/10 space-y-4 text-left mt-4">
          <h2 className="text-base sm:text-lg font-black text-white">{theme.chipLabel} 타로 자주 묻는 질문</h2>
          <div className="space-y-3">
            {theme.faq.map((f, idx) => (
              <div key={idx} className="space-y-1">
                <h3 className="text-sm font-bold text-tech-blue">Q. {f.q}</h3>
                <p className="text-xs sm:text-sm text-coffee-light/80 leading-relaxed break-keep">{f.a}</p>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
            {THEME_LIST.filter((t) => t.slug !== theme.slug).map((t) => (
              <a
                key={t.slug}
                href={t.path}
                onClick={(e) => handleNav(e, t.path)}
                className="px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs font-bold text-white/80"
              >
                {t.chipLabel} 타로 →
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ThemeLandingPage;
