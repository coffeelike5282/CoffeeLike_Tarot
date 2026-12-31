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
    badge: '달빛마루 추천 · 무료 AI 도구',
    title: '달빛 보이스 (Dalbit Voice)',
    subtitle: '타이핑 대신 말하면 0.3초 만에 깔끔하게 정리되는 PC AI 음성 입력기',
    points: ['GPU 점유율 0% · 초경량 실행', '내 무료 API 키(BYOK)로 전 기능 무료', '회의·메모·프롬프트 작성 속도 3배'],
    ctaText: '달빛 보이스 전용 페이지 보기',
    url: 'https://www.dalbitai.com/dalbit-voice',
    accent: 'from-blue-500/20 to-cyan-500/10 border-blue-400/30 text-blue-300',
  },
  {
    id: 'essence-coffee',
    badge: '달빛마루 추천 · 스페셜티 커피',
    title: '에센스커피 (Essence Coffee)',
    subtitle: '원두 로스와 추출 오차를 줄이는 카페 B2B · 상업용 추출 세팅 솔루션',
    points: ['매장 원두 로스·원가 절감 표준 가이드', '초보 바리스타도 재현하는 추출 매뉴얼', 'B2B 맞춤 컨설팅 및 도입 지원'],
    ctaText: '에센스커피 바로가기',
    url: 'https://b2b.coffeelike5282.com/',
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-400/30 text-amber-300',
  },
  {
    id: 'grind-ai',
    badge: '달빛마루 추천 · 홈바리스타 AI',
    title: '원두 분쇄도 측정 AI (Grind Curation)',
    subtitle: '사진 한 장으로 원두 분쇄도와 맞춤 브루잉 레시피를 바로 진단하는 무료 웹 앱',
    points: ['카메라 촬영만으로 분쇄도 입도 분석', '드립·에스프레소 맞춤 추출 레시피 제공', '설치·결제 없이 무료 즉시 사용'],
    ctaText: '원두 분쇄도 AI 바로 열기',
    url: 'https://grind.coffeelike5282.com/',
    accent: 'from-yellow-500/20 to-amber-500/10 border-yellow-400/30 text-yellow-300',
  },
  {
    id: 'todays-manna',
    badge: '달빛마루 추천 · Google Play 앱',
    title: '오늘의 만나 (Today\'s Manna)',
    subtitle: '매일 아침 마음을 채우는 오늘의 말씀 카드 & AI 묵상·기도문 앱',
    points: ['전면·팝업 광고 없는 깨끗한 매일 묵상', '감성 말씀 카드 고화질 저장·공유 무료', 'Google Play 정식 출시 앱'],
    ctaText: 'Google Play에서 보기',
    url: 'https://play.google.com/store/apps/details?id=io.github.coffeelike5282.newmanna',
    accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-400/30 text-emerald-300',
  },
  {
    id: 'threads-radar',
    badge: '달빛마루 추천 · AI 마케팅 SaaS',
    title: '스레드 바이럴 레이더 (Threads Viral Radar)',
    subtitle: '실시간 급상승 스레드 트렌드 탐지 & AI 맞춤 댓글·콘텐츠 기획 도구',
    points: ['24시간 실시간 화력 랭킹 모니터링', '키워드별 선점 찬스·급상승 알림', 'AI 맞춤 답글·포스팅 아이디어 생성'],
    ctaText: '스레드 바이럴 레이더 바로가기',
    url: 'https://radar.dalbitai.com/',
    accent: 'from-purple-500/20 to-fuchsia-500/10 border-purple-400/30 text-purple-300',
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
