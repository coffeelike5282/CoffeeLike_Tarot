import React from 'react';
import { Loader2, RefreshCcw, Coffee, Sparkles, ChevronRight, Zap } from 'lucide-react';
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
          <div className="mb-8">
            <TarotCard
              card={selectedCard}
              backImage={backImage}
              isFlipped={firstCardFlipped}
              onFlip={() => setFirstCardFlipped(true)}
            />
          </div>

          <div className="w-full max-w-[460px] glass-panel px-4 py-6 sm:px-6 sm:py-8 space-y-6 mx-auto">
            <div className="space-y-3">
              <div className="flex flex-col items-center gap-2 mb-2">
                <span className="text-tech-blue font-black text-2xl tracking-[0.06em] uppercase">
                  {selectedCard.name.includes('(') ? selectedCard.name.split('(')[0].trim() : selectedCard.name}
                </span>
                {selectedCard.name.includes('(') && (
                  <span className="text-tech-blue/40 font-bold text-sm tracking-[0.18em] uppercase -mt-1">
                    {selectedCard.name.split('(')[1].replace(')', '').trim()}
                  </span>
                )}
                <h3 className="text-base font-black text-white/40 tracking-[0.35em] uppercase italic mt-3 border-t border-white/5 pt-3 w-full">
                  오늘의 첫 번째 카드
                </h3>
              </div>
              <div className="text-base sm:text-lg font-bold text-white tracking-tight leading-relaxed break-keep">
                <p>{selectedCard.fortune_telling?.join(' ') || '카드의 의미를 읽는 중입니다...'}</p>
              </div>
            </div>

            <div className="px-4 py-5 bg-white/[0.03] border border-white/10 rounded-2xl space-y-4">
              {isGuestMode ? (
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-sm font-black text-tech-purple">
                    어떤 고민으로 미래 카드를 열어볼까요?
                  </span>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    freeRemaining > 0
                      ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                  }`}>
                    {freeRemaining > 0 ? '오늘 무료 1회 남음' : '무료 소진 · 스폰서 해제 가능'}
                  </span>
                </div>
              ) : (
                <p className="text-base text-tech-purple font-bold leading-relaxed break-keep">
                  더 깊은 운명의 향기를 알고 싶으시면<br />
                  질문을 입력하고 바리스타에게 말씀해 보세요.
                </p>
              )}

              {/* 추천 질문 칩 4종 (캐시 히트 0원·0.1초 유도) */}
              {isGuestMode && (
                <div className="flex flex-wrap gap-2 justify-center">
                  {PRESET_CHIPS.map((chip) => {
                    const active = presetCategory === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => handleSelectChip(chip)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border inline-flex items-center gap-1 ${
                          active
                            ? 'bg-tech-blue text-white border-tech-blue shadow-md shadow-tech-blue/25'
                            : 'bg-white/[0.05] text-white/80 border-white/10 hover:border-tech-blue/40 hover:text-white'
                        }`}
                      >
                        <Zap size={11} className={active ? 'text-white' : 'text-tech-blue'} />
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div>
                <textarea
                  value={question}
                  onChange={(e) => handleManualQuestionChange(e.target.value)}
                  placeholder={"예: 올해 연애운이 궁금합니다. / 이직을 고민 중인데 어떨까요?\n\n(질문을 입력하지 않으면 '오늘의 운세 알려줘'가 자동으로 적용됩니다.)"}
                  className="w-full bg-black/40 border border-tech-purple/30 rounded-xl p-4 text-white text-sm outline-none focus:border-tech-purple transition-all min-h-[108px] resize-none placeholder:text-white/25"
                />
              </div>

              {isGuestMode && freeRemaining <= 0 ? (
                <button
                  type="button"
                  onClick={() => onOpenGate?.('daily_limit')}
                  className="w-full bg-gradient-to-r from-tech-blue to-tech-purple text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg hover:opacity-95"
                >
                  <Sparkles size={18} />
                  스폰서·공유로 5문단 심층 타로 열기
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startDeepProcess}
                  className="w-full bg-tech-purple/25 hover:bg-tech-purple text-purple-100 hover:text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 group border border-tech-purple/40 shadow-lg shadow-tech-purple/10"
                >
                  {isGuestMode ? '무료 AI 신탁 바로 받기' : '심층 타로 신청'}
                  <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
              )}
            </div>

            <footer className="mt-2 text-[9px] text-coffee-light/20 font-medium uppercase tracking-[0.25em] text-center w-full">
              © 2026 COFFEELIKE · DALBIT MARU.
            </footer>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full flex-1 flex flex-col items-center justify-center gap-6 mx-auto py-2 sm:py-4">
      <div className="w-full max-w-[440px] flex flex-col items-center gap-7 sm:gap-10 glass-panel px-5 py-7 sm:px-6 sm:py-9 mx-auto border border-white/10">
        {isGuestMode && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 text-xs font-bold">
            <Sparkles size={13} />
            {freeRemaining > 0
              ? '로그인 없이 1일 1회 무료 AI 타로'
              : '오늘 무료 1회 완료 · 추가 해제 가능'}
          </div>
        )}

        <div className="relative group cursor-pointer" onClick={!isCasting ? shuffleAndDraw : null}>
          <div className={`w-44 h-64 sm:w-52 sm:h-76 bg-coffee-dark border border-coffee-light/15 rounded-[2rem] flex items-center justify-center transition-all duration-700 ${isCasting ? 'scale-95 blur-sm' : 'hover:scale-105 hover:border-tech-blue/50 shadow-2xl'}`}>
            {isCasting ? (
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <Loader2 className="animate-spin text-tech-blue w-12 h-12" />
                  <Coffee className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-tech-blue w-4 h-4 animate-bounce" />
                </div>
                <span className="text-[10px] text-tech-blue font-black uppercase tracking-[0.25em] animate-pulse">
                  운명의 향기를 필터링 중...
                </span>
              </div>
            ) : (
              <div className="relative w-full h-full p-4 flex flex-col items-center justify-center gap-2">
                <div className="w-20 h-28 bg-coffee-light/5 border border-coffee-light/10 rounded-xl rotate-[-15deg] absolute transform -translate-x-8 -translate-y-4" />
                <div className="w-20 h-28 bg-coffee-light/5 border border-coffee-light/10 rounded-xl rotate-[15deg] absolute transform translate-x-8 -translate-y-4" />
                <div className="w-24 h-36 bg-coffee-dark border-2 border-coffee-light/25 rounded-2xl relative z-10 flex items-center justify-center shadow-2xl">
                  <Sparkles className="text-coffee-light/30 w-10 h-10 animate-pulse" />
                </div>
              </div>
            )}
          </div>
          {!isCasting && (
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-5 py-2 bg-tech-blue text-white text-xs font-black rounded-full shadow-lg animate-bounce uppercase tracking-tight z-20 whitespace-nowrap">
              터치하여 카드 뽑기
            </div>
          )}
        </div>

        <div className="space-y-4 w-full">
          <div className="space-y-1.5">
            <h2 className="text-white font-black text-xl sm:text-2xl tracking-tight leading-tight break-keep">
              당신의 운명의 향기를 읽어드립니다
            </h2>
            <p className="text-xs sm:text-sm text-coffee-light/65 font-medium break-keep">
              78장 타로 풀덱 · 6,006가지 2카드 조합 · 맞춤 커피 페어링
            </p>
          </div>
          <button
            type="button"
            onClick={shuffleAndDraw}
            disabled={isCasting || isDataLoading}
            className="w-full group bg-coffee-light hover:bg-white text-coffee-dark font-black text-base sm:text-lg py-4 sm:py-5 rounded-2xl transition-all shadow-xl shadow-black/30 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDataLoading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCcw className={isCasting ? 'animate-spin text-tech-blue' : 'group-hover:rotate-180 transition-transform duration-1000'} />
            )}
            {isDataLoading ? '카드 불러오는 중...' : '운명의 카드 뽑기'}
          </button>
        </div>

        <footer className="text-[9px] text-coffee-light/20 font-medium uppercase tracking-[0.25em] text-center w-full">
          © 2026 COFFEELIKE · DALBIT MARU.
        </footer>
      </div>
    </main>
  );
};

export default OracleDrawSection;
