import React, { useState, useEffect } from 'react';
import { X, Sparkles, Share2, Lock, ExternalLink, Loader2, CheckCircle2, PlayCircle } from 'lucide-react';
import {
  REWARDED_AD_PROVIDER,
  pickRandomHouseSponsor,
  issueServerRewardToken,
  showExternalRewardedAd,
} from '../services/rewardedAdService';
import { SITE_URL } from '../data/seoThemes';

const SPONSOR_WAIT_SECONDS = 10;

const UnlockGateModal = ({
  isOpen,
  mode = 'deep_upgrade', // 'deep_upgrade' | 'daily_limit' | 'vip_pdf'
  deviceId,
  shareRemaining = 2,
  rewardRemaining = 5,
  resetAtKst,
  onClose,
  onUnlockWithToken,
  onLogEvent,
}) => {
  const [stage, setStage] = useState('choose'); // 'choose' | 'sponsor_playing' | 'issuing' | 'error'
  const [sponsor, setSponsor] = useState(() => pickRandomHouseSponsor());
  const [countdown, setCountdown] = useState(SPONSOR_WAIT_SECONDS);
  const [errorMsg, setErrorMsg] = useState('');
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStage(mode === 'vip_pdf' ? 'vip_info' : 'choose');
      setSponsor(pickRandomHouseSponsor());
      setCountdown(SPONSOR_WAIT_SECONDS);
      setErrorMsg('');
      setShareCopied(false);
    }
  }, [isOpen, mode]);

  useEffect(() => {
    if (stage !== 'sponsor_playing') return;
    if (countdown <= 0) return;
    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [stage, countdown]);

  if (!isOpen) return null;

  const formatResetTime = () => {
    if (!resetAtKst) return '내일 자정(KST)';
    return '한국 시간 자정(00:00)';
  };

  const handleStartSponsor = async () => {
    setErrorMsg('');
    onLogEvent?.('gate_sponsor_clicked', { provider: REWARDED_AD_PROVIDER, mode });

    if (REWARDED_AD_PROVIDER !== 'house_sponsor') {
      const adResult = await showExternalRewardedAd();
      if (adResult.completed) {
        await completeWithSource('reward_ad');
        return;
      }
      // 애드블록·실패 시 하우스 스폰서 모드로 부드럽게 대체
    }

    setSponsor(pickRandomHouseSponsor());
    setCountdown(SPONSOR_WAIT_SECONDS);
    setStage('sponsor_playing');
  };

  const completeWithSource = async (source) => {
    setStage('issuing');
    setErrorMsg('');
    try {
      const tokenRes = await issueServerRewardToken(deviceId, source);
      onLogEvent?.('reward_token_issued', { source, mode });
      onUnlockWithToken?.(tokenRes.grantToken, source);
      onClose?.();
    } catch (err) {
      setErrorMsg(err.message || '보상 인증 처리에 실패했습니다.');
      setStage('error');
    }
  };

  const handleShareUnlock = async () => {
    setErrorMsg('');
    const shareUrl = `${SITE_URL}/?ref=${encodeURIComponent(deviceId || '')}`;
    const shareText = '로그인 없이 무료로 3초 AI 타로 보고 맞춤 커피 추천까지 받아보세요!';
    onLogEvent?.('gate_share_clicked', { mode });

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: '커피라이크 AI 타로', text: shareText, url: shareUrl });
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        setShareCopied(true);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      try {
        await navigator.clipboard?.writeText(shareUrl);
        setShareCopied(true);
      } catch {
        // continue gracefully
      }
    }

    await completeWithSource('share_referral');
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[440px] glass-panel p-6 sm:p-8 border border-white/15 shadow-2xl space-y-6 animate-in zoom-in-95 duration-300 text-left">
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-4 right-4 p-2 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X size={20} />
        </button>

        {stage === 'vip_info' && (
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
              <Lock size={13} /> 900원 VIP 전용 · 오픈 예정
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white leading-snug break-keep">
              A4 소장용 전체 PDF는<br />3카드 VIP 마스터 리포트 전용입니다
            </h3>
            <p className="text-sm text-coffee-light/80 leading-relaxed break-keep">
              현재 사업자 등록 절차 진행 중으로, 정식 오픈 시 아래 혜택이 묶인 단건 900원 VIP 리포트가 열립니다.
            </p>
            <ul className="space-y-2 text-sm text-white/85 bg-white/[0.03] border border-white/10 rounded-2xl p-4">
              <li>• 과거·현재·미래 <strong>3장 스프레드</strong> 정밀 리딩</li>
              <li>• 속마음 해부 · 향후 1~3개월 타이밍 · 실행 행동 3가지</li>
              <li>• 상위 AI <strong>깊은 추론(Thinking ON)</strong> + 꼬리질문 1회</li>
              <li>• <strong>A4 소장용 전체 PDF 다운로드</strong> 독점 제공</li>
            </ul>
            <div className="p-3 rounded-xl bg-tech-blue/10 border border-tech-blue/25 text-xs text-blue-200 leading-relaxed">
              지금은 <strong>9:16 요약 결과 카드 PNG 저장·공유</strong>를 영구 무료로 이용하실 수 있습니다.
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 rounded-2xl bg-coffee-light text-coffee-dark font-black text-sm hover:bg-white transition-colors"
            >
              확인 (무료 PNG 저장하러 가기)
            </button>
          </div>
        )}

        {stage === 'choose' && (
          <div className="space-y-5">
            <div className="space-y-2 pr-8">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tech-purple/20 border border-tech-purple/35 text-purple-200 text-xs font-bold">
                <Sparkles size={13} />
                {mode === 'daily_limit' ? '오늘 무료 1회 사용 완료' : '심층 확장 옵션'}
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white leading-snug break-keep">
                {mode === 'daily_limit'
                  ? '한 번 더 깊이 열어보시겠어요?'
                  : '5문단 풀버전 심층 해설 열기'}
              </h3>
              <p className="text-xs sm:text-sm text-coffee-light/70 leading-relaxed break-keep">
                {mode === 'daily_limit'
                  ? `무료 기본 1회는 ${formatResetTime()}에 초기화됩니다. 지금 바로 보시려면 아래 중 편한 방법을 선택하세요.`
                  : '방금 뽑은 카드를 바탕으로 현재·숨은 변수·타이밍·실천 조언까지 담긴 5문단 심층 해설을 무료로 열어 드립니다.'}
              </p>
            </div>

            <div className="space-y-3">
              {/* 옵션 1: 하우스 스폰서 / 선택형 보상 광고 */}
              <button
                type="button"
                onClick={handleStartSponsor}
                disabled={rewardRemaining <= 0}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-tech-blue/20 to-tech-purple/20 border border-tech-blue/40 hover:border-tech-blue text-left transition-all flex items-start justify-between gap-3 disabled:opacity-40"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-white font-black text-sm sm:text-base">
                    <PlayCircle size={18} className="text-tech-blue shrink-0" />
                    <span>짧은 스폰서 카드 보고 무료 열기</span>
                  </div>
                  <p className="text-xs text-white/65 break-keep">
                    10초 소개 카드 확인 후 즉시 5문단 심층 해설 해제 (남은 횟수 {rewardRemaining}회)
                  </p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-tech-blue text-white text-[10px] font-black">
                  추천
                </span>
              </button>

              {/* 옵션 2: 친구 공유 보상 */}
              <button
                type="button"
                onClick={handleShareUnlock}
                disabled={shareRemaining <= 0}
                className="w-full p-4 rounded-2xl bg-white/[0.04] border border-white/15 hover:border-coffee-light/50 text-left transition-all space-y-1 disabled:opacity-40"
              >
                <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
                  <Share2 size={17} className="text-coffee-light shrink-0" />
                  <span>친구에게 타로 공유하고 무료 열기</span>
                </div>
                <p className="text-xs text-white/60 break-keep">
                  {shareCopied ? '링크가 복사되었습니다! 잠시 후 심층 해설을 엽니다.' : `추천 링크 공유 시 즉시 해제 (오늘 남은 횟수 ${shareRemaining}회)`}
                </p>
              </button>

              {/* 옵션 3: Sprint 3 VIP 예고 */}
              <button
                type="button"
                onClick={() => setStage('vip_info')}
                className="w-full p-3.5 rounded-2xl bg-amber-500/[0.06] border border-amber-400/20 hover:border-amber-400/40 text-left transition-all flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 text-amber-200/90 text-xs sm:text-sm font-bold">
                  <Lock size={14} className="shrink-0" />
                  <span>900원 VIP 3카드 + A4 PDF 소장본</span>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 shrink-0">
                  오픈 예정
                </span>
              </button>
            </div>

            <p className="text-[11px] text-white/35 text-center">
              강제 전면 광고 없음 · 선택하신 경우에만 열립니다
            </p>
          </div>
        )}

        {stage === 'sponsor_playing' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between pr-8">
              <span className="text-[11px] font-black uppercase tracking-wider text-coffee-light/80">
                달빛마루 하우스 스폰서
              </span>
              <span className="text-xs font-mono font-black px-2.5 py-1 rounded-full bg-white/10 text-white">
                {countdown > 0 ? `${countdown}초 후 해제` : '완료!'}
              </span>
            </div>

            <div className={`p-5 rounded-2xl bg-gradient-to-br border space-y-3 ${sponsor.accent}`}>
              <span className="inline-block text-[10px] font-black uppercase tracking-widest opacity-90">
                {sponsor.badge}
              </span>
              <h4 className="text-xl font-black text-white">{sponsor.title}</h4>
              <p className="text-sm text-white/85 leading-relaxed break-keep">{sponsor.subtitle}</p>
              <ul className="space-y-1.5 text-xs text-white/80 pt-1">
                {sponsor.points.map((pt, idx) => (
                  <li key={idx}>• {pt}</li>
                ))}
              </ul>
              <a
                href={sponsor.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white underline underline-offset-4 pt-1 hover:opacity-80"
              >
                {sponsor.ctaText} <ExternalLink size={12} />
              </a>
            </div>

            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-tech-blue to-tech-purple transition-all duration-1000 ease-linear"
                style={{ width: `${((SPONSOR_WAIT_SECONDS - countdown) / SPONSOR_WAIT_SECONDS) * 100}%` }}
              />
            </div>

            <button
              type="button"
              disabled={countdown > 0}
              onClick={() => completeWithSource('house_sponsor')}
              className="w-full py-4 rounded-2xl bg-tech-blue hover:bg-white text-white hover:text-coffee-dark font-black text-sm sm:text-base transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {countdown > 0 ? (
                <span>잠시만 기다려 주세요 ({countdown}s)</span>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  <span>5문단 심층 해설 지금 열기</span>
                </>
              )}
            </button>
          </div>
        )}

        {stage === 'issuing' && (
          <div className="py-10 flex flex-col items-center gap-4 text-center">
            <Loader2 className="w-10 h-10 text-tech-blue animate-spin" />
            <p className="text-sm font-bold text-white">심층 해설 통로를 열고 있습니다...</p>
          </div>
        )}

        {stage === 'error' && (
          <div className="space-y-4 text-center py-4">
            <p className="text-sm text-red-300 font-bold break-keep">{errorMsg}</p>
            <button
              type="button"
              onClick={() => setStage('choose')}
              className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm"
            >
              돌아가기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UnlockGateModal;
