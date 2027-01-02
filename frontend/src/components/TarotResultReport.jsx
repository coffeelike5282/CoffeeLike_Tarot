import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  Volume2,
  Square,
  X as CloseIcon,
  Share2,
  ImageDown,
  Lock,
  Sparkles,
  Check,
  AlertCircle,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import TarotCard from './TarotCard';
import { SITE_URL } from '../data/seoThemes';

const TarotResultReport = ({
  selectedCard,
  selectedCard2,
  deepResult,
  isResultCard1Flipped,
  isResultCard2Flipped,
  backImage,
  handleStartNew,
  isReadOnly = false,
  onClose = null,
  isGuestMode = false,
  readingType = 'o2o_full',
  guestDeviceId = null,
  onRequestDeepUpgrade = null,
  onOpenVipPdfModal = null,
  onLogEvent = null,
}) => {
  const [isSavingPDF, setIsSavingPDF] = useState(false);
  const [isSavingPNG, setIsSavingPNG] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [showFollowUpPrompt, setShowFollowUpPrompt] = useState(false);
  const followUpSectionRef = useRef(null);
  const followUpTextareaRef = useRef(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleFollowUpChange = (val) => {
    setFollowUpQuestion(val);
    if (val.trim()) {
      setShowFollowUpPrompt(false);
    }
  };

  const handleDeepUpgradeClick = () => {
    const trimmed = followUpQuestion.trim();
    if (!trimmed) {
      setShowFollowUpPrompt(true);
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          followUpSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          followUpTextareaRef.current?.focus({ preventScroll: true });
        });
      }
      return;
    }
    setShowFollowUpPrompt(false);
    onRequestDeepUpgrade?.(trimmed);
  };

  const summaryText =
    typeof deepResult === 'object' && deepResult
      ? deepResult.mainFortune || deepResult.summary || ''
      : '';

  const contentText = (() => {
    if (typeof deepResult === 'string') return deepResult;
    if (deepResult && typeof deepResult === 'object') {
      return deepResult.deepInsight || deepResult.interpretation || '';
    }
    return '';
  })();

  const toggleSpeech = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const content = (summaryText ? summaryText + '. ' : '') + contentText;
    if (!content) return;

    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.92;
    utterance.pitch = 0.85;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // 무료 9:16 요약 결과 카드 PNG 저장
  const saveSummaryPNG = async () => {
    const shareNode = document.getElementById('tarot-share-card-9x16');
    if (!shareNode) return;
    try {
      setIsSavingPNG(true);
      onLogEvent?.('share_png_clicked', { card1: selectedCard?.name, card2: selectedCard2?.name });

      const canvas = await html2canvas(shareNode, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#161311',
        logging: false,
      });

      const link = document.createElement('a');
      link.download = `DALBITMARU_TAROT_${Date.now().toString().slice(-6)}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('PNG 저장 오류:', err);
      alert('이미지 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSavingPNG(false);
    }
  };

  const handleShareLink = async () => {
    const shareUrl = guestDeviceId
      ? `${SITE_URL}/?ref=${encodeURIComponent(guestDeviceId)}`
      : `${SITE_URL}/`;
    const text = `[달빛마루 AI 타로] "${summaryText.slice(0, 60)}" — 로그인 없이 무료로 확인해보세요!`;
    onLogEvent?.('share_link_clicked', { readingType });

    try {
      if (navigator.share) {
        await navigator.share({ title: '달빛마루 AI 타로', text, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2500);
      }
    } catch (err) {
      if (err?.name !== 'AbortError' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2500);
      }
    }
  };

  // A4 전체 PDF 저장 (게스트 모드에서는 900원 VIP 전용 잠금!)
  const saveAsPDF = async () => {
    if (isGuestMode) {
      onLogEvent?.('vip_pdf_locked_clicked', { readingType });
      onOpenVipPdfModal?.();
      return;
    }

    const element = document.getElementById('tarot-result-sheet');
    if (!element) return;

    try {
      setIsSavingPDF(true);
      const getBase64 = async (url) => {
        try {
          const res = await fetch(url, { mode: 'cors' });
          const blob = await res.blob();
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
        } catch {
          return url;
        }
      };

      const [img1Data, img2Data] = await Promise.all([
        selectedCard ? getBase64(selectedCard.image_url) : Promise.resolve(null),
        selectedCard2 ? getBase64(selectedCard2.image_url) : Promise.resolve(null),
      ]);

      const images = Array.from(element.querySelectorAll('img'));
      await Promise.all(
        images.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
              })
        )
      );
      await new Promise((r) => setTimeout(r, 600));

      const TARGET_WIDTH = 800;
      const canvas = await html2canvas(element, {
        scale: 1,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#161311',
        logging: false,
        width: TARGET_WIDTH,
        windowWidth: TARGET_WIDTH,
        onclone: (clonedDoc) => {
          clonedDoc.querySelectorAll('link, style').forEach((el) => el.remove());
          const style = clonedDoc.createElement('style');
          style.innerHTML = `
            * { box-sizing: border-box !important; }
            body { background: #161311 !important; margin: 0 !important; font-family: sans-serif !important; }
            #tarot-result-sheet { width: ${TARGET_WIDTH}px !important; margin: 0 auto !important; padding: 30px 40px !important; background: #161311 !important; color: #eae1dd !important; display: flex !important; flex-direction: column !important; align-items: center !important; gap: 24px !important; }
            .text-left { text-align: left !important; width: 100% !important; }
          `;
          clonedDoc.head.appendChild(style);
          const clonedEl = clonedDoc.getElementById('tarot-result-sheet');
          if (clonedEl) {
            const imgs = clonedEl.querySelectorAll('img');
            imgs.forEach((img, idx) => {
              img.src = idx === 0 ? img1Data || img.src : img2Data || img.src;
            });
          }
        },
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * pageWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      const fillBackground = () => {
        pdf.setFillColor(22, 19, 17);
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');
      };

      fillBackground();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        fillBackground();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`DALBITMARU_REPORT_${Date.now().toString().slice(-6)}.pdf`);
    } catch (error) {
      console.error('PDF 저장 실패:', error);
      alert('PDF 저장 실패: ' + (error.message || '알 수 없는 오류'));
    } finally {
      setIsSavingPDF(false);
    }
  };

  return (
    <main className="w-full flex-1 flex flex-col items-center justify-center gap-4 sm:gap-6 animate-in slide-in-from-bottom duration-700 pb-10 mx-auto relative">
      {isReadOnly && onClose && (
        <button
          onClick={onClose}
          className="absolute top-0 right-0 sm:right-4 z-50 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all shadow-xl backdrop-blur-md border border-white/10"
        >
          <CloseIcon size={24} />
        </button>
      )}

      {/* 카드 2장 공개 영역 */}
      <div className="flex flex-row gap-4 sm:gap-12 mb-8 sm:mb-14 scale-[0.9] sm:scale-105 items-start justify-center w-full max-w-full px-4">
        <div className="flex flex-col items-center gap-4">
          <span className="text-xs sm:text-base text-white/40 font-black uppercase tracking-[0.25em]">현재 실타래</span>
          <TarotCard card={selectedCard} backImage={backImage} size="medium" isFlipped={isResultCard1Flipped} />
        </div>
        <div className="flex flex-col items-center gap-4">
          <span className="text-xs sm:text-base text-tech-purple/60 font-black uppercase tracking-[0.25em]">미래 향기</span>
          <TarotCard card={selectedCard2} backImage={backImage} size="medium" isFlipped={isResultCard2Flipped} />
        </div>
      </div>

      {/* 본문 리포트 카드 */}
      <div className="w-full max-w-[560px] glass-panel px-5 py-7 sm:px-8 sm:py-9 flex flex-col gap-6 shadow-2xl relative overflow-hidden text-center mx-auto border border-white/15 rounded-3xl">
        <div id="tarot-result-sheet" className="flex flex-col gap-6 pb-2">
          <div className="flex flex-col items-center gap-2">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-tech-purple/20 border border-tech-purple/40 rounded-full text-xs sm:text-sm text-purple-200 font-black tracking-[0.15em] uppercase">
              {readingType === 'reward_deep'
                ? '5문단 심층 리딩'
                : deepResult?.cached
                ? '즉시 캐시 리딩'
                : '오늘의 신탁 결과'}
            </div>

            {(selectedCard || selectedCard2) && (
              <div className="flex justify-center gap-5 mt-4 mb-2">
                {selectedCard && (
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="w-20 sm:w-28 aspect-[9/16] rounded-xl overflow-hidden border-2 border-tech-purple/30 shadow-xl">
                      <img
                        src={selectedCard.image_url}
                        alt={selectedCard.imageAlt || selectedCard.name}
                        className="w-full h-full object-cover"
                        crossOrigin="anonymous"
                      />
                    </div>
                    <span className="text-[10px] text-white/45 font-bold uppercase tracking-widest">Present</span>
                  </div>
                )}
                {selectedCard2 && (
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="w-20 sm:w-28 aspect-[9/16] rounded-xl overflow-hidden border-2 border-tech-purple/30 shadow-xl">
                      <img
                        src={selectedCard2.image_url}
                        alt={selectedCard2.imageAlt || selectedCard2.name}
                        className="w-full h-full object-cover"
                        crossOrigin="anonymous"
                      />
                    </div>
                    <span className="text-[10px] text-tech-purple/70 font-bold uppercase tracking-widest">Future</span>
                  </div>
                )}
              </div>
            )}

            {(selectedCard || selectedCard2) && (
              <div className="flex items-center gap-2 text-white/75 text-sm font-black">
                {selectedCard && <span>{selectedCard.name.split('(')[0].trim()}</span>}
                {selectedCard && selectedCard2 && <span className="text-tech-purple">&</span>}
                {selectedCard2 && <span>{selectedCard2.name.split('(')[0].trim()}</span>}
              </div>
            )}

            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight italic">운명의 신탁</h2>
            <div className="w-12 h-1 bg-tech-purple/50 rounded-full" />
          </div>

          <div className="text-left space-y-5">
            {summaryText && (
              <div className="p-4 sm:p-5 bg-tech-purple/10 border-l-4 border-tech-purple rounded-r-2xl">
                <h4 className="text-[11px] font-black text-tech-purple uppercase tracking-widest mb-1">
                  한 줄 요약 (Oracle Summary)
                </h4>
                <p className="text-lg sm:text-xl text-white font-black leading-snug italic break-keep">
                  "{summaryText}"
                </p>
              </div>
            )}

            <div className="space-y-3">
              {contentText ? (
                contentText
                  .split('\n\n')
                  .filter((p) => p.trim())
                  .map((paragraph, idx) => (
                    <p
                      key={idx}
                      className="text-sm sm:text-base text-white/90 font-medium leading-relaxed break-keep bg-white/[0.02] p-4 rounded-2xl border border-white/5"
                    >
                      {paragraph.trim()}
                    </p>
                  ))
              ) : (
                <p className="text-coffee-light/40 italic">신탁 메시지를 불러오지 못했습니다.</p>
              )}
            </div>
          </div>
        </div>

        {/* Aha! Moment 직후 심층 확장 영역 (게스트 무료 요약 유저 전용) */}
        {isGuestMode && readingType !== 'reward_deep' && !isReadOnly && (
          <div
            ref={followUpSectionRef}
            className={`p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-tech-blue/15 via-tech-purple/15 to-transparent border text-left space-y-3 transition-colors duration-300 ${
              showFollowUpPrompt ? 'border-amber-400/55 bg-amber-500/[0.06]' : 'border-tech-blue/30'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-black text-tech-blue uppercase tracking-wider">
              <Sparkles size={14} /> 더 깊은 5문단 심층 해설 열기
            </div>
            <p className="text-xs text-white/75 leading-relaxed break-keep">
              추가로 궁금한 점을 적고 짧은 스폰서 카드(10초)를 보거나 친구에게 공유하면, 방금 나온 2카드로 5문단 심층 해설을 무료로 열어드립니다.
            </p>
            {showFollowUpPrompt && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-left text-xs sm:text-[13px] font-bold text-amber-200 leading-relaxed break-keep shadow-lg shadow-amber-500/10 animate-in fade-in duration-300"
              >
                <AlertCircle size={16} className="text-amber-300 shrink-0 mt-0.5" />
                <span>더 깊이 알아보고 싶은 후속 질문을 먼저 입력해 주세요.</span>
              </div>
            )}
            <textarea
              ref={followUpTextareaRef}
              rows={4}
              value={followUpQuestion}
              onChange={(e) => handleFollowUpChange(e.target.value)}
              placeholder={"후속 질문을 자유롭게 적어 주세요.\n예: 먼저 연락해도 될까요? / 언제쯤 흐름이 풀릴까요?"}
              className={`w-full px-4 py-3 rounded-xl bg-black/45 border focus:border-tech-blue text-sm sm:text-[15px] leading-relaxed break-keep text-white outline-none transition-all min-h-[112px] sm:min-h-[124px] resize-y placeholder:text-white/30 ${
                showFollowUpPrompt ? 'border-amber-300/50' : 'border-white/15'
              }`}
            />
            <button
              type="button"
              onClick={handleDeepUpgradeClick}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-tech-blue to-tech-purple text-white font-black text-xs sm:text-sm hover:opacity-95 transition-all"
            >
              스폰서·공유로 5문단 심층 해설 무료 열기 →
            </button>
          </div>
        )}

        {/* 액션 버튼 묶음 */}
        <div className="pt-2 flex flex-col gap-3">
          {/* 무료 PNG 저장 + 링크 공유 */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={saveSummaryPNG}
              disabled={isSavingPNG}
              className="py-3.5 rounded-xl bg-coffee-light hover:bg-white text-coffee-dark font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
            >
              {isSavingPNG ? <Loader2 size={16} className="animate-spin" /> : <ImageDown size={16} />}
              요약 카드 저장(무료)
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              className="py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/15 transition-all"
            >
              {shareCopied ? <Check size={16} className="text-emerald-300" /> : <Share2 size={16} />}
              {shareCopied ? '복사 완료!' : '친구에게 공유'}
            </button>
          </div>

          <button
            type="button"
            onClick={toggleSpeech}
            className={`w-full font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center gap-2 border ${
              isSpeaking
                ? 'bg-red-500/20 border-red-500/40 text-red-300'
                : 'bg-tech-blue/15 border-tech-blue/35 text-blue-200 hover:bg-tech-blue/25'
            }`}
          >
            {isSpeaking ? <Square size={16} fill="currentColor" /> : <Volume2 size={16} />}
            {isSpeaking ? '낭독 중단' : '음성으로 듣기'}
          </button>

          {/* A4 전체 PDF 저장 (게스트는 900원 VIP 전용 잠금!) */}
          <button
            type="button"
            onClick={saveAsPDF}
            disabled={isSavingPDF}
            className={`w-full font-black py-3.5 rounded-xl text-sm transition-all flex items-center justify-center gap-2 border ${
              isGuestMode
                ? 'bg-amber-500/10 border-amber-400/30 text-amber-200 hover:bg-amber-500/20'
                : 'bg-tech-purple border-tech-purple text-white hover:bg-tech-purple/80'
            } disabled:opacity-50`}
          >
            {isSavingPDF ? (
              <Loader2 size={16} className="animate-spin" />
            ) : isGuestMode ? (
              <Lock size={15} />
            ) : (
              <Download size={16} />
            )}
            {isSavingPDF
              ? 'PDF 저장 중...'
              : isGuestMode
              ? 'A4 전체 PDF 소장 (900원 VIP 전용 · 오픈 예정)'
              : '결과 PDF 저장'}
          </button>

          {isReadOnly ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-white/10 text-white font-bold py-3.5 rounded-xl text-sm hover:bg-white/20 transition-all"
            >
              닫기
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartNew}
              className="w-full bg-white/10 text-white font-bold py-3.5 rounded-xl text-sm hover:bg-white/20 transition-all"
            >
              새로운 상담 시작
            </button>
          )}
        </div>

        <footer className="mt-2 text-[10px] text-coffee-light/25 font-medium uppercase tracking-[0.25em] text-center w-full">
          © 2026 DALBIT MARU TAROT.
        </footer>
      </div>

      {/* 오프스크린 9:16 무료 요약 공유 카드 템플릿 */}
      <div
        id="tarot-share-card-9x16"
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          width: '360px',
          height: '640px',
          background: 'linear-gradient(160deg, #2b1f16 0%, #161311 55%, #1c162b 100%)',
          color: '#ffffff',
          padding: '28px 24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          fontFamily: 'Manrope, Pretendard, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '11px', letterSpacing: '0.28em', color: '#e1c1a4', fontWeight: 700 }}>
            DALBIT MARU AI TAROT
          </div>
          <div style={{ fontSize: '20px', fontWeight: 900, marginTop: '6px' }}>오늘의 운명 리포트</div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', margin: '12px 0' }}>
          {selectedCard && (
            <div style={{ width: '132px', textAlign: 'center' }}>
              <img
                src={selectedCard.image_url}
                alt=""
                crossOrigin="anonymous"
                style={{ width: '132px', height: '234px', objectFit: 'cover', borderRadius: '14px', border: '2px solid rgba(0,122,255,0.6)' }}
              />
              <div style={{ fontSize: '12px', fontWeight: 800, marginTop: '6px', color: '#93c5fd' }}>
                {selectedCard.name.split('(')[0].trim()}
              </div>
            </div>
          )}
          {selectedCard2 && (
            <div style={{ width: '132px', textAlign: 'center' }}>
              <img
                src={selectedCard2.image_url}
                alt=""
                crossOrigin="anonymous"
                style={{ width: '132px', height: '234px', objectFit: 'cover', borderRadius: '14px', border: '2px solid rgba(191,64,191,0.6)' }}
              />
              <div style={{ fontSize: '12px', fontWeight: 800, marginTop: '6px', color: '#d8b4fe' }}>
                {selectedCard2.name.split('(')[0].trim()}
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.06)',
            borderLeft: '4px solid #BF40BF',
            borderRadius: '12px',
            padding: '14px',
            fontSize: '14px',
            fontWeight: 800,
            lineHeight: 1.5,
          }}
        >
          "{summaryText.slice(0, 95) || '오늘의 운명의 흐름이 당신을 향하고 있습니다.'}"
        </div>

        <div style={{ textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px' }}>
          <div style={{ fontSize: '11px', color: '#e1c1a4', fontWeight: 700 }}>
            로그인 없이 무료 1일 1회 체험하기
          </div>
          <div style={{ fontSize: '13px', fontWeight: 900, color: '#60a5fa', marginTop: '2px' }}>
            tarot.dalbitai.com
          </div>
        </div>
      </div>
    </main>
  );
};

export default TarotResultReport;
