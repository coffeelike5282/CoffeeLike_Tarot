import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCcw, Moon, Sparkles, ChevronRight, Zap, AlertCircle } from 'lucide-react';
import TarotCard from './TarotCard';
import { PRESET_CHIPS } from '../data/seoThemes';

const OracleDrawSection = ({
  selectedCard,
  firstCardFlipped,
  setFirstCardFlipped,
  backImage,
  question,
  setQuestion,
  startDeepProcess,
  isCasting,
  shuffleAndDraw,
  isDataLoading,
  isGuestMode = false,
  freeRemaining = 1,
  presetCategory = null,
  setPresetCategory = null,
  onOpenGate = null,
}) => {
  const inlineCtaRef = useRef(null);
  const questionPanelRef = useRef(null);
  const chipsAndInputRef = useRef(null);
  const [isInlineCtaVisible, setIsInlineCtaVisible] = useState(true);
  const [promptedCardKey, setPromptedCardKey] = useState(null);
  const [selectionPromptTick, setSelectionPromptTick] = useState(0);

  const currentCardKey = selectedCard?.slug || selectedCard?.name || null;
  const hasCategoryOrQuestion = Boolean(presetCategory) || Boolean((question || '').trim());
  const showSelectionPrompt =
    isGuestMode &&
    Boolean(currentCardKey) &&
    promptedCardKey === currentCardKey &&
    !hasCategoryOrQuestion;

  const handleSelectChip = (chip) => {
    setPromptedCardKey(null);
    setQuestion(chip.prompt);
    setPresetCategory?.(chip.id);
  };

  const handleManualQuestionChange = (val) => {
    if (val.trim()) {
      setPromptedCardKey(null);
    }
    setQuestion(val);
    if (setPresetCategory) setPresetCategory(null);
  };

  // 새 카드를 뽑아 카드 공개 무대로 진입할 때만 화면 상단으로 정렬
  // (하단 고정 시작 바가 있으므로 카드 플립 후 강제 하향 자동 스크롤은 제거하여 카드 이미지와 해설 감상 시간을 보장)
  useEffect(() => {
    if (!selectedCard || typeof window === 'undefined') return;
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedCard]);

  // 본문 내 시작 버튼이 화면 밖에 있을 때 하단 고정 시작 버튼 노출
  useEffect(() => {
    if (!selectedCard || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const target = inlineCtaRef.current;
    if (!target) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInlineCtaVisible(entry.isIntersecting);
      },
      { threshold: 0.25 }
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      setIsInlineCtaVisible(true);
    };
  }, [selectedCard]);

  const handlePrimaryAction = () => {
    if (isGuestMode && !hasCategoryOrQuestion) {
      setPromptedCardKey(currentCardKey);
      setSelectionPromptTick((prev) => prev + 1);
      return;
    }
    if (isGuestMode && freeRemaining <= 0) {
      onOpenGate?.('daily_limit');
      return;
    }
    startDeepProcess();
  };

  // 미입력 상태에서 무료 리딩 결과 보기를 눌렀을 때 카테고리 칩 4개와 직접 입력 박스가 모두 보이도록 스크롤 유도
  useEffect(() => {
    if (selectionPromptTick === 0 || typeof window === 'undefined') return undefined;
    const rafId = window.requestAnimationFrame(() => {
      const targetEl = chipsAndInputRef.current || questionPanelRef.current;
      const panelEl = questionPanelRef.current || targetEl;
      if (!targetEl || !panelEl) return;

      const viewportH = window.innerHeight || document.documentElement.clientHeight || 0;
      const panelRect = panelEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      const topOffset = viewportH >= 720 ? 28 : 14;

      const nextScrollTop =
        panelRect.height + topOffset + 16 <= viewportH
          ? window.scrollY + panelRect.top - topOffset
          : window.scrollY + targetRect.top - 10;

      window.scrollTo({
        top: Math.max(0, Math.round(nextScrollTop)),
        behavior: 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [selectionPromptTick]);

  const primaryButtonLabel = isGuestMode
    ? freeRemaining <= 0
      ? '무료 심층 리딩 결과 열기 (스폰서·공유)'
      : '무료 리딩 결과 보기'
    : '심층 타로 신청';

  if (selectedCard) {
    const showStickyBottomBar = firstCardFlipped && !isInlineCtaVisible;

    return (
      <main className="w-full flex-1 flex flex-col items-center justify-start gap-3.5 sm:gap-6 mx-auto py-1 sm:py-4 pb-24 sm:pb-8 animate-in fade-in zoom-in duration-500">
        <div className="flex flex-col items-center justify-start gap-3.5 sm:gap-6 w-full">
          <div>
            <TarotCard
              card={selectedCard}
              backImage={backImage}
              size="compact"
              isFlipped={firstCardFlipped}
              onFlip={() => setFirstCardFlipped(true)}
            />
          </div>

          <div
            className={`w-full max-w-[560px] glass-panel px-4 py-4 sm:px-8 sm:py-7 space-y-4 sm:space-y-5 mx-auto border border-white/15 rounded-3xl transition-all duration-700 ${
              firstCardFlipped
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-2 pointer-events-none'
            }`}
          >
            <div className="space-y-1.5 sm:space-y-2 text-center">
              <h3 className="text-[11px] sm:text-xs font-black text-tech-blue/80 tracking-[0.24em] uppercase">
                오늘의 첫 번째 카드 해설
              </h3>
              <p className="text-sm sm:text-lg font-bold text-white/95 tracking-tight leading-relaxed break-keep max-w-[460px] mx-auto">
                {selectedCard.fortune_telling?.join(' ') || '카드의 의미를 읽는 중입니다...'}
              </p>
            </div>

            <div
              ref={questionPanelRef}
              className={`p-4 sm:p-6 rounded-2xl space-y-3.5 sm:space-y-4 transition-colors duration-300 border ${
                showSelectionPrompt
                  ? 'bg-amber-500/[0.05] border-amber-400/45'
                  : 'bg-white/[0.03] border-white/10'
              }`}
            >
              {isGuestMode ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-black text-purple-200 text-left break-keep">
                    어떤 고민으로 미래 카드를 열어볼까요?
                  </span>
                  <span
                    className={`self-start sm:self-auto shrink-0 text-[11px] font-bold px-3 py-1 rounded-full border ${
                      freeRemaining > 0
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                    }`}
                  >
                    {freeRemaining > 0 ? '오늘 무료 1회 남음' : '무료 소진 · 추가 가능'}
                  </span>
                </div>
              ) : (
                <p className="text-sm sm:text-base text-purple-200 font-bold leading-relaxed break-keep text-center">
                  더 깊은 운명의 메시지가 궁금하시면<br />
                  질문을 입력해 보세요.
                </p>
              )}

              <div ref={chipsAndInputRef} className="space-y-3 sm:space-y-3.5">
                {showSelectionPrompt && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="flex items-start gap-2.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-left text-xs sm:text-[13px] font-bold text-amber-200 leading-relaxed break-keep shadow-lg shadow-amber-500/10 animate-in fade-in duration-300"
                  >
                    <AlertCircle size={16} className="text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      네 가지 카테고리 중에서 하나를 고르거나, 궁금한 사항을 아래에 직접 입력해 주세요.
                    </span>
                  </div>
                )}

                {/* 추천 질문 칩 4종: 모바일 2×2 / 데스크톱 4×1 균등 정렬 */}
                {isGuestMode && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
                    {PRESET_CHIPS.map((chip) => {
                      const active = presetCategory === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => handleSelectChip(chip)}
                          className={`w-full h-10 px-2 rounded-xl text-xs sm:text-[13px] font-bold transition-all border inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                            active
                              ? 'bg-tech-blue text-white border-tech-blue shadow-lg shadow-tech-blue/30'
                              : showSelectionPrompt
                                ? 'bg-white/[0.08] text-white border-amber-300/40 hover:border-tech-blue/50 hover:bg-white/[0.12]'
                                : 'bg-white/[0.05] text-white/85 border-white/10 hover:border-tech-blue/40 hover:bg-white/[0.09] hover:text-white'
                          }`}
                        >
                          <Zap size={12} className={active ? 'text-white shrink-0' : 'text-tech-blue shrink-0'} />
                          <span>{chip.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <textarea
                  value={question}
                  onChange={(e) => handleManualQuestionChange(e.target.value)}
                  placeholder="예: 올해 연애운이 궁금합니다. / 이직 타이밍은 어떨까요?"
                  className={`w-full bg-black/45 border focus:border-tech-blue rounded-xl px-4 py-3 text-white text-sm sm:text-[15px] leading-relaxed break-keep outline-none transition-all min-h-[84px] sm:min-h-[96px] resize-none placeholder:text-white/30 ${
                    showSelectionPrompt ? 'border-amber-300/40' : 'border-white/15'
                  }`}
                />
              </div>

              <div ref={inlineCtaRef}>
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="w-full bg-gradient-to-r from-tech-blue via-indigo-500 to-tech-purple hover:brightness-110 active:scale-[0.99] text-white font-black text-sm sm:text-base py-4 rounded-2xl transition-all flex items-center justify-center gap-2 group shadow-lg shadow-tech-purple/25"
                >
                  {isGuestMode && freeRemaining <= 0 && <Sparkles size={18} />}
                  <span>{primaryButtonLabel}</span>
                  {!(isGuestMode && freeRemaining <= 0) && (
                    <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 본문 내 시작 버튼이 뷰포트 아래에 가려졌을 때 하단 고정 시작 바 노출 */}
        {showStickyBottomBar && (
          <div className="fixed inset-x-0 bottom-0 z-40 px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-coffee-dark via-coffee-dark/95 to-coffee-dark/70 backdrop-blur-md border-t border-white/15 shadow-2xl">
            <div className="max-w-[520px] mx-auto flex flex-col gap-1.5">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="w-full bg-gradient-to-r from-tech-blue via-indigo-500 to-tech-purple hover:brightness-110 active:scale-[0.99] text-white font-black text-sm sm:text-base py-3.5 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-xl shadow-tech-purple/30"
              >
                {isGuestMode && freeRemaining <= 0 ? <Sparkles size={17} /> : null}
                <span>{primaryButtonLabel}</span>
                {!(isGuestMode && freeRemaining <= 0) && <ChevronRight size={18} />}
              </button>
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="w-full flex-1 flex flex-col items-center justify-center gap-4 mx-auto py-1 sm:py-3">
      <div className="w-full max-w-[560px] flex flex-col items-center gap-4 sm:gap-7 glass-panel px-5 py-5 sm:px-8 sm:py-9 mx-auto border border-white/15 rounded-3xl">
        {isGuestMode && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 text-[11px] sm:text-xs font-bold">
            <Sparkles size={12} />
            {freeRemaining > 0
              ? '로그인 없이 1일 1회 무료 AI 타로'
              : '오늘 무료 1회 완료 · 추가 해제 가능'}
          </div>
        )}

        <div className="relative group cursor-pointer mb-2 sm:mb-3" onClick={!isCasting ? shuffleAndDraw : null}>
          <div
            className={`w-32 h-44 sm:w-48 sm:h-68 bg-coffee-dark border border-coffee-light/15 rounded-[1.6rem] sm:rounded-[2rem] flex items-center justify-center transition-all duration-700 ${
              isCasting ? 'scale-95 blur-sm' : 'hover:scale-105 hover:border-tech-blue/50 shadow-2xl'
            }`}
          >
            {isCasting ? (
              <div className="flex flex-col items-center gap-3 px-2">
                <div className="relative">
                  <Loader2 className="animate-spin text-tech-blue w-9 h-9 sm:w-12 sm:h-12" />
                  <Moon className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-tech-blue w-3.5 h-3.5 sm:w-4 sm:h-4 animate-pulse" />
                </div>
                <span className="text-[10px] sm:text-[11px] text-tech-blue font-black uppercase tracking-[0.15em] animate-pulse">
                  운명의 흐름을 읽는 중...
                </span>
              </div>
            ) : (
              <div className="relative w-full h-full p-3 flex flex-col items-center justify-center gap-2">
                <div className="w-14 h-20 sm:w-20 sm:h-28 bg-coffee-light/5 border border-coffee-light/10 rounded-xl rotate-[-15deg] absolute transform -translate-x-6 -translate-y-2.5 sm:-translate-x-8 sm:-translate-y-4" />
                <div className="w-14 h-20 sm:w-20 sm:h-28 bg-coffee-light/5 border border-coffee-light/10 rounded-xl rotate-[15deg] absolute transform translate-x-6 -translate-y-2.5 sm:translate-x-8 sm:-translate-y-4" />
                <div className="w-18 h-26 sm:w-24 sm:h-36 bg-coffee-dark border-2 border-coffee-light/25 rounded-xl sm:rounded-2xl relative z-10 flex items-center justify-center shadow-2xl">
                  <Moon className="text-coffee-light/35 w-7 h-7 sm:w-10 sm:h-10 animate-pulse" />
                </div>
              </div>
            )}
          </div>
          {!isCasting && (
            <div className="absolute -bottom-3.5 sm:-bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-tech-blue text-white text-[11px] sm:text-xs font-black rounded-full shadow-lg animate-bounce tracking-tight z-20 whitespace-nowrap">
              터치하여 카드 뽑기
            </div>
          )}
        </div>

        <div className="space-y-3 sm:space-y-4 w-full max-w-[420px]">
          <div className="space-y-1">
            <h2 className="text-white font-black text-lg sm:text-2xl tracking-tight leading-snug break-keep">
              당신의 오늘과 미래를 읽어드립니다
            </h2>
            <p className="text-[11px] sm:text-sm text-coffee-light/70 font-medium break-keep">
              78장 타로 풀덱 · 6,006가지 2카드 조합 · 실시간 AI 해석
            </p>
          </div>
          <button
            type="button"
            onClick={shuffleAndDraw}
            disabled={isCasting || isDataLoading}
            className="w-full group bg-gradient-to-r from-tech-blue via-indigo-500 to-tech-purple hover:brightness-110 active:scale-[0.99] text-white font-black text-base sm:text-lg py-3.5 sm:py-4 rounded-2xl transition-all shadow-xl shadow-tech-purple/25 flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDataLoading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCcw className={isCasting ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-1000'} size={19} />
            )}
            {isDataLoading ? '카드 불러오는 중...' : '운명의 카드 뽑기'}
          </button>
        </div>
      </div>
    </main>
  );
};

export default OracleDrawSection;
