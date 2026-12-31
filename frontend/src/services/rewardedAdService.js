/**
 * 선택형 보상 광고(Rewarded Web Ad) 어댑터
 *
 * 현재 기본값: 'house_sponsor' (애드센스 도메인 승인 전 즉시 가동 모드)
 * 승인 완료 후: VITE_REWARDED_AD_PROVIDER=adsense_h5 또는 google_gpt 로 전환
 */

export const REWARDED_AD_PROVIDER = import.meta.env?.VITE_REWARDED_AD_PROVIDER || 'house_sponsor';

export const HOUSE_SPONSORS = [
  {
    id: 'dalbit-voice',
    badge: '달빛마루 추천 · 무료 도구',
    title: '달빛 보이스 (Dalbit Voice)',
    subtitle: '타이핑 대신 말하면 0.3초 만에 깔끔하게 정리되는 PC AI 음성 입력기',
    points: ['GPU 점유율 0% · 초경량 실행', '내 무료 API 키(BYOK)로 전 기능 무료', '회의·메모·프롬프트 작성 속도 3배'],
    ctaText: '달빛 보이스 알아보기',
    url: 'https://www.dalbitai.com',
    accent: 'from-blue-500/20 to-cyan-500/10 border-blue-400/30 text-blue-300',
  },
  {
    id: 'nightpilot',
    badge: '달빛마루 추천 · 모빌리티',
    title: '나이트파일럿 (NightPilot)',
    subtitle: '대리기사를 위한 자동 수익 장부 & 심야 귀가 동선 코파일럿',
    points: ['입금 알림 자동 기록 · 기본 장부 영구 무료', '월별 운행·경비 한눈에 정리', '서울 심야버스 막차 딥링크 연계'],
    ctaText: '나이트파일럿 살펴보기',
    url: 'https://www.dalbitai.com',
    accent: 'from-purple-500/20 to-indigo-500/10 border-purple-400/30 text-purple-300',
  },
  {
    id: 'essence-coffee',
    badge: '달빛마루 추천 · 스페셜티 커피',
    title: '에센스커피 추출 가이드',
    subtitle: '원두 로스와 추출 오차를 줄이는 카페·홈카페 바리스타 세팅 노트',
    points: ['카드 기운과 어울리는 원두·배전도 추천', '브루잉 수율·분쇄도 표준 가이드', '매장 원가 절감 B2B 컨설팅 지원'],
    ctaText: '에센스커피 가이드 보기',
    url: 'https://www.dalbitai.com',
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-400/30 text-amber-300',
  },
];

export function pickRandomHouseSponsor() {
  const idx = Math.floor(Math.random() * HOUSE_SPONSORS.length);
  return HOUSE_SPONSORS[idx];
}

export async function issueServerRewardToken(deviceId, source) {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const response = await fetch(`${supabaseUrl}/functions/v1/gemini-oracle`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
    body: JSON.stringify({
      action: 'issue_reward_token',
      deviceId,
      source,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload?.error || '보상 인증 토큰 발급에 실패했습니다.');
    err.status = response.status;
    err.code = payload?.code || null;
    throw err;
  }
  return payload;
}

/**
 * 애드센스 H5 Games Ads 승인 후 자동 연동되는 어댑터 슬롯
 * 반환값: { completed: boolean, reason?: string }
 */
export async function showExternalRewardedAd() {
  if (REWARDED_AD_PROVIDER === 'adsense_h5' && typeof window !== 'undefined' && typeof window.adBreak === 'function') {
    return await new Promise((resolve) => {
      let rewarded = false;
      try {
        window.adBreak({
          type: 'reward',
          name: 'tarot-deep-reading',
          beforeReward: (showAdFn) => showAdFn(),
          adViewed: () => {
            rewarded = true;
          },
          adDismissed: () => resolve({ completed: false, reason: 'dismissed' }),
          adBreakDone: (placementInfo) => {
            if (rewarded || placementInfo?.breakStatus === 'viewed') {
              resolve({ completed: true });
            } else {
              resolve({ completed: false, reason: placementInfo?.breakStatus || 'unavailable' });
            }
          },
        });
      } catch {
        resolve({ completed: false, reason: 'adblock_or_error' });
      }
    });
  }

  return { completed: false, reason: 'provider_not_enabled' };
}
