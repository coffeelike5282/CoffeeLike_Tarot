/**
 * ☕ 커피라이크 AI 오라클 엔진 (V6.0 - 업그레이드 안 B 원가 방어 + 캐시/보상 분리)
 *
 * - free_daily: 1일 1회 무료 (추천 칩 캐시 0원 우선 → gemini-3.1-flash-lite 슬림 3문단)
 * - reward_deep: 스폰서/공유 1회성 토큰 검증 후 gemini-3.1-flash-lite 5문단 풀버전
 * - o2o_full: 기존 매장/배달 QR 호환 5문단
 * - HTTP 429(DAILY_LIMIT_REACHED) & HTTP 403(INVALID_REWARD_TOKEN)는 절대 우회하지 않고 즉시 throw!
 */

import { supabase } from '../lib/supabaseClient';

const callLlamaEngine = async (question, card1, card2) => {
  const requestBody = {
    question: question || '오늘의 운세 알려줘',
    cards: [card1.name, card2.name],
  };

  const response = await fetch('https://tarot-master-worker.hatnim72.workers.dev/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(`라마 마스터 통신 실패 (상태: ${response.status})`);
  }

  const data = await response.json();
  if (!data || !data.response) {
    throw new Error('라마 마스터의 응답 형식이 올바르지 않습니다.');
  }

  return data.response;
};

export const buildLocalCardFallback = (question, card1, card2) => {
  const c1Deep = card1?.deep_interpretation || {};
  const c2Deep = card2?.deep_interpretation || {};
  const c1Ft = Array.isArray(card1?.fortune_telling) ? card1.fortune_telling[0] : '';
  const c2Ft = Array.isArray(card2?.fortune_telling) ? card2.fortune_telling[0] : '';

  const summary = c1Deep.oracle_message || c1Ft || '현재의 흐름을 고르면 미래의 향기가 열립니다.';
  const p1 = `질문하신 "${question}"에 대해 현재를 비추는 [${card1?.name || '첫 번째 카드'}]는 이렇게 말합니다. ${c1Deep.spiritual_insight || c1Ft || '지금은 마음을 정돈하며 방향을 살필 시기입니다.'}`;
  const p2 = `이어서 펼쳐진 [${card2?.name || '두 번째 카드'}]는 다가올 흐름의 열쇠입니다. ${c2Deep.spiritual_insight || c2Ft || '작은 실천이 쌓여 의미 있는 변화를 이끌 것입니다.'}`;
  const p3 = `오늘의 조언으로, ${c2Deep.special_caution || c1Deep.special_caution || '조급함을 내려놓고 한 걸음씩 차분히 나아가 보세요.'}`;

  const pairingObj = c2Deep.coffee_pairing || c1Deep.coffee_pairing;
  const coffeePairing = pairingObj?.name
    ? `${pairingObj.name} — ${pairingObj.desc || '오늘의 기운과 어울리는 아로마입니다.'}`
    : '에티오피아 예가체프 핸드드립 — 산뜻한 꽃향기가 생각을 맑게 정리해 줍니다.';

  return {
    mainFortune: summary,
    deepInsight: [p1, p2, p3].join('\n\n'),
    caution: c2Deep.special_caution || '신탁의 조언을 차분히 되새겨 보세요.',
    coffeePairing,
    generatedAt: new Date().toISOString(),
    engineVersion: 'Tarot-Synthesis (0원 안전 폴백)',
    cached: false,
    fallbackMode: 'local_synthesis',
  };
};

const callGeminiEdgeFunction = async ({
  question,
  card1,
  card2,
  readingType,
  presetCategory,
  guestDeviceId,
  unlockToken,
  previousContext,
}) => {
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
      question,
      card1: {
        name: card1.name,
        rank: card1.rank,
        suit: card1.suit,
        fortune_telling: card1.fortune_telling,
        deep_interpretation: card1.deep_interpretation,
      },
      card2: {
        name: card2.name,
        rank: card2.rank,
        suit: card2.suit,
        fortune_telling: card2.fortune_telling,
        deep_interpretation: card2.deep_interpretation,
      },
      readingType: readingType || 'o2o_full',
      presetCategory: presetCategory || null,
      deviceId: guestDeviceId || undefined,
      unlockToken: unlockToken || undefined,
      previousContext: previousContext || undefined,
    }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(payload?.error || `서버 응답 오류 (HTTP ${response.status})`);
    err.status = response.status;
    err.code = payload?.code || null;
    err.resetAtKst = payload?.resetAtKst || null;
    throw err;
  }

  if (!payload || !payload.interpretation) {
    throw new Error('마스터가 신탁 응답을 내려주지 않았습니다.');
  }

  return payload;
};

export const generateAIInterpretation = async (
  question,
  card1,
  card2,
  engine = 'gemini',
  options = {}
) => {
  if (!card1 || !card2) return null;
  const finalQuestion = question?.trim() || '오늘의 운세 알려줘';
  const {
    readingType = 'o2o_full',
    presetCategory = null,
    guestDeviceId = null,
    unlockToken = null,
    previousContext = null,
  } = options;

  try {
    if (engine === 'llama' && readingType === 'o2o_full') {
      const interpretation = await callLlamaEngine(finalQuestion, card1, card2);
      const summary = interpretation.includes('.')
        ? interpretation.split('.')[0].substring(0, 55)
        : '마스터의 깊은 신탁';
      return {
        mainFortune: summary,
        deepInsight: interpretation,
        caution: '신탁의 조언을 가슴 깊이 새기십시오.',
        coffeePairing: '오라클 하우스 블렌드 — 균형 잡힌 바디감이 오늘의 결정을 지지합니다.',
        generatedAt: new Date().toISOString(),
        engineVersion: 'Llama-3-Master',
        cached: false,
        readingType,
      };
    }

    const result = await callGeminiEdgeFunction({
      question: finalQuestion,
      card1,
      card2,
      readingType,
      presetCategory,
      guestDeviceId,
      unlockToken,
      previousContext,
    });

    return {
      mainFortune: result.summary || '운명의 요약문',
      deepInsight: result.interpretation,
      caution: card2?.deep_interpretation?.special_caution || '신탁의 조언을 가슴 깊이 새기십시오.',
      coffeePairing:
        result.coffeePairing ||
        "에티오피아 예가체프 핸드드립 — 산뜻한 아로마가 오늘의 통찰을 맑게 정리해 줍니다.",
      generatedAt: new Date().toISOString(),
      engineVersion: result.model || 'gemini-3.1-flash-lite',
      cached: Boolean(result.cached),
      readingType: result.readingType || readingType,
      fallbackMode: result.fallbackMode || null,
      freeRemaining: result.freeRemaining,
      resetAtKst: result.resetAtKst || null,
    };
  } catch (err) {
    // 🚨 무료 한도 소진(429) 및 보상 토큰 오류(403)는 절대 우회하지 않고 즉시 상위 UI로 전달!
    if (
      err?.code === 'DAILY_LIMIT_REACHED' ||
      err?.code === 'INVALID_REWARD_TOKEN' ||
      err?.code === 'REWARD_LIMIT_REACHED' ||
      err?.code === 'SHARE_LIMIT_REACHED' ||
      err?.status === 429 ||
      err?.status === 403
    ) {
      throw err;
    }

    console.warn('⚠️ Gemini Edge Function 오류 — 안전한 폴백으로 전환:', err.message);

    // 기존 O2O 모드에서는 라마 우회 → 실패 시 로컬 카드 합성 폴백
    if (readingType === 'o2o_full') {
      try {
        const interpretation = await callLlamaEngine(finalQuestion, card1, card2);
        const summary = interpretation.includes('.')
          ? interpretation.split('.')[0].substring(0, 55)
          : '마스터의 깊은 신탁';
        return {
          mainFortune: summary,
          deepInsight: interpretation,
          caution: '신탁의 조언을 가슴 깊이 새기십시오.',
          coffeePairing: '오라클 블렌드 — 차분한 여운으로 오늘의 통찰을 이어가 보세요.',
          generatedAt: new Date().toISOString(),
          engineVersion: 'Llama-3-Master (Emergency Fallback)',
          cached: false,
          readingType,
        };
      } catch {
        return buildLocalCardFallback(finalQuestion, card1, card2);
      }
    }

    return buildLocalCardFallback(finalQuestion, card1, card2);
  }
};

export const checkGuestQuota = async (deviceId) => {
  const { data, error } = await supabase.functions.invoke('gemini-oracle', {
    body: { action: 'check_quota', deviceId },
  });
  if (error) throw error;
  return data;
};
