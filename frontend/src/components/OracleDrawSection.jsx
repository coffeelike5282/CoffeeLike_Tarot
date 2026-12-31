import React from 'react';
import { Loader2, RefreshCcw, Moon, Sparkles, ChevronRight, Zap } from 'lucide-react';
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
  const handleSelectChip = (chip) => {
    setQuestion(chip.prompt);
    setPresetCategory?.(chip.id);
  };

  const handleManualQuestionChange = (val) => {
    setQuestion(val);
    if (setPresetCategory) setPresetCategory(null);
  };

  if (selectedCard) {
    return (
      <main className="w-full flex-1 flex flex-col items-center justify-center gap-8 mx-auto py-4 sm:py-6 animate-in fade-in zoom-in duration-700">
        <div className="flex flex-col items-center justify-center gap-8 w-full">
          <div className="mb-4 sm:mb-6">
            <TarotCard
              card={selectedCard}
              backImage={backImage}
              isFlipped={firstCardFlipped}
              onFlip={() => setFirstCardFlipped(true)}
            />
          </div>

          <div className="w-full max-w-[560px] glass-panel px-5 py-7 sm:px-8 sm:py-9 space-y-6 mx-auto border border-white/15 rounded-3xl">
            <div className="space-y-3 text-center">
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-tech-blue font-black text-2xl sm:text-3xl tracking-[0.04em] uppercase">
                  {selectedCard.name.includes('(') ? selectedCard.name.split('(')[0].trim() : selectedCard.name}
                </span>
                {selectedCard.name.includes('(') && (
                  <span className="text-tech-blue/50 font-bold text-xs sm:text-sm tracking-[0.2em] uppercase">
                    {selectedCard.name.split('(')[1].replace(')', '').trim()}
                  </span>
                )}
                <h3 className="text-xs sm:text-sm font-black text-white/40 tracking-[0.3em] uppercase mt-3 border-t border-white/10 pt-4 w-full">
                  오늘의 첫 번째 카드
                </h3>
              </div>
              <p className="text-base sm:text-lg font-bold text-white/95 tracking-tight leading-relaxed break-keep max-w-[460px] mx-auto">
                {selectedCard.fortune_telling?.join(' ') || '카드의 의미를 읽는 중입니다...'}
              </p>
            </div>

            <div className="p-4 sm:p-6 bg-white/[0.03] border border-white/10 rounded-2xl space-y-4">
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

              {/* 추천 질문 칩 4종: 모바일 2×2 / 데스크톱 4×1 균등 정렬 */}
              {isGuestMode && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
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
                placeholder="예: 올해 연애운이 궁금합니다. / 이직 타이밍은 어떨까요? (미입력 시 오늘의 운세가 적용됩니다.)"
                className="w-full bg-black/45 border border-white/15 focus:border-tech-blue rounded-xl px-4 py-3.5 text-white text-sm sm:text-[15px] leading-relaxed break-keep outline-none transition-all min-h-[96px] resize-none placeholder:text-white/30"
              />

              {isGuestMode && freeRemaining <= 0 ? (
                <button
                  type="button"
                  onClick={() => onOpenGate?.('daily_limit')}
                  className="w-full bg-gradient-to-r from-tech-blue via-indigo-500 to-tech-purple hover:brightness-110 text-white font-black text-sm sm:text-base py-4 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-tech-purple/25"
                >
                  <Sparkles size={18} />
                  스폰서·공유로 5문단 심층 타로 열기
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startDeepProcess}
                  className="w-full bg-gradient-to-r from-tech-blue via-indigo-500 to-tech-purple hover:brightness-110 active:scale-[0.99] text-white font-black text-sm sm:text-base py-4 rounded-2xl transition-all flex items-center justify-center gap-2 group shadow-lg shadow-tech-purple/25"
                >
                  {isGuestMode ? '무료 AI 신탁 바로 받기' : '심층 타로 신청'}
                  <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
              )}
            </div>

            <footer className="text-[10px] text-coffee-light/30 font-medium uppercase tracking-[0.25em] text-center w-full">
              © 2026 DALBIT MARU TAROT.
            </footer>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full flex-1 flex flex-col items-center justify-center gap-6 mx-auto py-2 sm:py-4">
      <div className="w-full max-w-[560px] flex flex-col items-center gap-7 sm:gap-9 glass-panel px-6 py-8 sm:px-8 sm:py-10 mx-auto border border-white/15 rounded-3xl">
        {isGuestMode && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
            <Sparkles size={13} />
            {freeRemaining > 0
              ? '로그인 없이 1일 1회 무료 AI 타로'
              : '오늘 무료 1회 완료 · 추가 해제 가능'}
          </div>
        )}

        <div className="relative group cursor-pointer" onClick={!isCasting ? shuffleAndDraw : null}>
          <div
            className={`w-44 h-64 sm:w-52 sm:h-76 bg-coffee-dark border border-coffee-light/15 rounded-[2rem] flex items-center justify-center transition-all duration-700 ${
              isCasting ? 'scale-95 blur-sm' : 'hover:scale-105 hover:border-tech-blue/50 shadow-2xl'
            }`}
          >
            {isCasting ? (
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <Loader2 className="animate-spin text-tech-blue w-12 h-12" />
                  <Moon className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-tech-blue w-4 h-4 animate-pulse" />
                </div>
                <span className="text-[11px] text-tech-blue font-black uppercase tracking-[0.2em] animate-pulse">
                  운명의 흐름을 읽는 중...
                </span>
              </div>
            ) : (
              <div className="relative w-full h-full p-4 flex flex-col items-center justify-center gap-2">
                <div className="w-20 h-28 bg-coffee-light/5 border border-coffee-light/10 rounded-xl rotate-[-15deg] absolute transform -translate-x-8 -translate-y-4" />
                <div className="w-20 h-28 bg-coffee-light/5 border border-coffee-light/10 rounded-xl rotate-[15deg] absolute transform translate-x-8 -translate-y-4" />
                <div className="w-24 h-36 bg-coffee-dark border-2 border-coffee-light/25 rounded-2xl relative z-10 flex items-center justify-center shadow-2xl">
                  <Moon className="text-coffee-light/35 w-10 h-10 animate-pulse" />
                </div>
              </div>
            )}
          </div>
          {!isCasting && (
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-5 py-2 bg-tech-blue text-white text-xs font-black rounded-full shadow-lg animate-bounce tracking-tight z-20 whitespace-nowrap">
              터치하여 카드 뽑기
            </div>
          )}
        </div>

        <div className="space-y-4 w-full max-w-[420px]">
          <div className="space-y-1.5">
            <h2 className="text-white font-black text-xl sm:text-2xl tracking-tight leading-tight break-keep">
              당신의 오늘과 미래를 읽어드립니다
            </h2>
            <p className="text-xs sm:text-sm text-coffee-light/70 font-medium break-keep">
              78장 타로 풀덱 · 6,006가지 2카드 조합 · 실시간 AI 해석
            </p>
          </div>
          <button
            type="button"
            onClick={shuffleAndDraw}
            disabled={isCasting || isDataLoading}
            className="w-full group bg-gradient-to-r from-tech-blue via-indigo-500 to-tech-purple hover:brightness-110 active:scale-[0.99] text-white font-black text-base sm:text-lg py-4 rounded-2xl transition-all shadow-xl shadow-tech-purple/25 flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDataLoading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCcw className={isCasting ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-1000'} size={20} />
            )}
            {isDataLoading ? '카드 불러오는 중...' : '운명의 카드 뽑기'}
          </button>
        </div>

        <footer className="text-[10px] text-coffee-light/25 font-medium uppercase tracking-[0.25em] text-center w-full">
          © 2026 DALBIT MARU TAROT.
        </footer>
      </div>
    </main>
  );
};

export default OracleDrawSection;
