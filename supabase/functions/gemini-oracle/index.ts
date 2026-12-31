export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MODEL_POOL = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];
const DEVICE_DAILY_FREE_LIMIT = 1;
const IP_DAILY_FREE_LIMIT = 5;
const SHARE_DAILY_LIMIT = 2;
const REWARD_AD_DAILY_LIMIT = 5;
const DEFAULT_GLOBAL_DAILY_CAP = 500;
const PRESET_CATEGORIES = new Set(["today", "love", "money", "career", "yes-no"]);

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getKstDateInfo() {
  const now = new Date();
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstDateObj = new Date(kstMs);
  const yyyy = kstDateObj.getUTCFullYear();
  const mm = String(kstDateObj.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kstDateObj.getUTCDate()).padStart(2, "0");
  const kstDate = yyyy + "-" + mm + "-" + dd;

  const nextDayObj = new Date(Date.UTC(yyyy, kstDateObj.getUTCMonth(), kstDateObj.getUTCDate() + 1));
  const ny = nextDayObj.getUTCFullYear();
  const nm = String(nextDayObj.getUTCMonth() + 1).padStart(2, "0");
  const nd = String(nextDayObj.getUTCDate()).padStart(2, "0");
  const resetAtKst = ny + "-" + nm + "-" + nd + "T00:00:00+09:00";

  return { kstDate, resetAtKst };
}

function getClientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff && xff.trim()) return xff.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp && realIp.trim()) return realIp.trim();
  return "unknown";
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomTokenHex(bytes = 18): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getRestConfig() {
  const url = Deno.env.get("SUPABASE_URL") || "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  return { url, key };
}

async function restFetch(path: string, init: RequestInit = {}) {
  const { url, key } = getRestConfig();
  if (!url || !key) {
    throw new Error("Supabase 서비스 키 환경 변수가 설정되지 않았습니다.");
  }
  const headers = new Headers(init.headers || {});
  headers.set("apikey", key);
  headers.set("Authorization", "Bearer " + key);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return await fetch(url + "/rest/v1/" + path, { ...init, headers });
}

async function getAdminCapState(kstDate: string) {
  try {
    const res = await restFetch(
      "tb_admin_config?id=eq.1&select=id,daily_gemini_cap,daily_gemini_used,daily_cap_kst_date"
    );
    if (!res.ok) {
      return { cap: DEFAULT_GLOBAL_DAILY_CAP, used: 0, capReached: false };
    }
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) {
      return { cap: DEFAULT_GLOBAL_DAILY_CAP, used: 0, capReached: false };
    }
    const cap = Number(row.daily_gemini_cap) > 0 ? Number(row.daily_gemini_cap) : DEFAULT_GLOBAL_DAILY_CAP;
    const isSameDay = row.daily_cap_kst_date === kstDate;
    const used = isSameDay ? Number(row.daily_gemini_used || 0) : 0;

    if (!isSameDay) {
      await restFetch("tb_admin_config?id=eq.1", {
        method: "PATCH",
        body: JSON.stringify({ daily_gemini_used: 0, daily_cap_kst_date: kstDate }),
      });
    }
    return { cap, used, capReached: used >= cap };
  } catch {
    return { cap: DEFAULT_GLOBAL_DAILY_CAP, used: 0, capReached: false };
  }
}

async function incrementAdminCapUsed(kstDate: string, currentUsed: number) {
  try {
    await restFetch("tb_admin_config?id=eq.1", {
      method: "PATCH",
      body: JSON.stringify({
        daily_gemini_used: currentUsed + 1,
        daily_cap_kst_date: kstDate,
      }),
    });
  } catch {
    // non-fatal
  }
}

async function getQuotaState(deviceId: string, ipHash: string, kstDate: string) {
  const quotaKey = deviceId + "|" + kstDate;
  const devRes = await restFetch(
    "tb_guest_quota?quota_key=eq." + encodeURIComponent(quotaKey) + "&select=*"
  );
  const devRows = devRes.ok ? await devRes.json() : [];
  const devRow = Array.isArray(devRows) && devRows[0] ? devRows[0] : null;

  const ipRes = await restFetch(
    "tb_guest_quota?ip_hash=eq." + encodeURIComponent(ipHash) +
      "&kst_date=eq." + encodeURIComponent(kstDate) +
      "&select=free_used_count"
  );
  const ipRows = ipRes.ok ? await ipRes.json() : [];
  const ipFreeSum = Array.isArray(ipRows)
    ? ipRows.reduce((sum: number, r: { free_used_count?: number }) => sum + Number(r.free_used_count || 0), 0)
    : 0;

  return {
    quotaKey,
    row: devRow,
    deviceFreeUsed: Number(devRow?.free_used_count || 0),
    deviceRewardUsed: Number(devRow?.reward_used_count || 0),
    deviceShareUsed: Number(devRow?.share_used_count || 0),
    ipFreeSum,
  };
}

async function upsertQuotaIncrement(
  quotaKey: string,
  deviceId: string,
  ipHash: string,
  kstDate: string,
  field: "free_used_count" | "reward_used_count" | "share_used_count",
  existingRow: Record<string, unknown> | null
) {
  const nextFree = Number(existingRow?.free_used_count || 0) + (field === "free_used_count" ? 1 : 0);
  const nextReward = Number(existingRow?.reward_used_count || 0) + (field === "reward_used_count" ? 1 : 0);
  const nextShare = Number(existingRow?.share_used_count || 0) + (field === "share_used_count" ? 1 : 0);

  await restFetch("tb_guest_quota?on_conflict=quota_key", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      quota_key: quotaKey,
      device_id: deviceId,
      ip_hash: ipHash,
      kst_date: kstDate,
      free_used_count: nextFree,
      reward_used_count: nextReward,
      share_used_count: nextShare,
      updated_at: new Date().toISOString(),
    }),
  });
}

function buildCacheKey(card1Name: string, card2Name: string, category: string): string {
  return card1Name.trim() + "|" + card2Name.trim() + "|" + category.trim() + "|free_daily";
}

async function readCache(cacheKey: string) {
  const nowIso = encodeURIComponent(new Date().toISOString());
  const res = await restFetch(
    "tb_tarot_reading_cache?cache_key=eq." + encodeURIComponent(cacheKey) +
      "&expires_at=gt." + nowIso + "&select=*"
  );
  if (!res.ok) return null;
  const rows = await res.json();
  if (!Array.isArray(rows) || !rows[0]) return null;
  return rows[0];
}

async function touchCacheHit(cacheKey: string, currentHits: number) {
  try {
    await restFetch("tb_tarot_reading_cache?cache_key=eq." + encodeURIComponent(cacheKey), {
      method: "PATCH",
      body: JSON.stringify({ hit_count: currentHits + 1 }),
    });
  } catch {
    // non-fatal
  }
}

async function writeCache(
  cacheKey: string,
  card1Name: string,
  card2Name: string,
  category: string,
  summary: string,
  interpretation: string,
  coffeePairing: string,
  model: string
) {
  try {
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await restFetch("tb_tarot_reading_cache?on_conflict=cache_key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        cache_key: cacheKey,
        card1_name: card1Name,
        card2_name: card2Name,
        category,
        reading_type: "free_daily",
        summary,
        interpretation,
        coffee_pairing: coffeePairing,
        model,
        hit_count: 1,
        expires_at: expiresAt,
      }),
    });
  } catch {
    // non-fatal
  }
}

function buildSynthesisFallback(
  question: string,
  card1: Record<string, any>,
  card2: Record<string, any>
) {
  const c1Deep = card1?.deep_interpretation || {};
  const c2Deep = card2?.deep_interpretation || {};
  const c1Ft = Array.isArray(card1?.fortune_telling) ? card1.fortune_telling[0] : "";
  const c2Ft = Array.isArray(card2?.fortune_telling) ? card2.fortune_telling[0] : "";

  const summary = (c1Deep.oracle_message || c1Ft || "현재의 흐름을 다듬어 미래의 향기를 여는 하루입니다.").toString();
  const p1 = "질문하신 \"" + question + "\"에 대해 첫 번째 카드 [" + card1.name + "]는 현재의 기운을 비춥니다. " +
    (c1Deep.spiritual_insight || c1Ft || "지금은 내면의 직관을 정리하며 방향을 확인할 시기입니다.");
  const p2 = "이어서 펼쳐진 두 번째 카드 [" + card2.name + "]는 다가올 흐름의 실마리를 전합니다. " +
    (c2Deep.spiritual_insight || c2Ft || "작은 선택이 쌓여 새로운 전환점을 만들어 갈 것입니다.");
  const p3 = "오늘의 실천 조언으로, " +
    (c2Deep.special_caution || c1Deep.special_caution || "성급한 결론보다 한 호흡 고르는 여유를 가져 보세요.");

  const coffeeName = c2Deep?.coffee_pairing?.name || c1Deep?.coffee_pairing?.name || "에티오피아 예가체프";
  const coffeeDesc = c2Deep?.coffee_pairing?.desc || c1Deep?.coffee_pairing?.desc ||
    "은은한 향미가 오늘의 마음 정돈과 직관에 부드러운 균형을 더해 줍니다.";

  return {
    summary,
    interpretation: [p1, p2, p3].join("\n\n"),
    coffeePairing: coffeeName + " — " + coffeeDesc,
    model: "tarot-synthesis-0won",
  };
}

function cleanText(t: string): string {
  return t.replace(/^\s*[\*\#\-\d\.\:]+\s*/, "").replace(/[\*\_]/g, "").trim();
}

function extractTag(text: string, tag: string): string {
  const stopTags = "요약|해설|커피페어링";
  const patterns = [
    new RegExp("\\[" + tag + "\\]([\\s\\S]*?)(?=\\[(?:" + stopTags + ")\\]|$)", "i"),
    new RegExp(tag + "\\s*:\\s*([\\s\\S]*?)(?=(?:" + stopTags + ")\\s*:|$)", "i"),
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1] && match[1].trim()) {
      return match[1].trim();
    }
  }
  return "";
}

function buildPrompt(
  readingType: string,
  question: string,
  card1: Record<string, any>,
  card2: Record<string, any>,
  previousContext: Record<string, any> | null
) {
  const c1Coffee = card1?.deep_interpretation?.coffee_pairing?.name || "";
  const c2Coffee = card2?.deep_interpretation?.coffee_pairing?.name || "";

  let prompt = "당신은 20년 경력의 베테랑 타로 마스터 '커피라이크 오라클'입니다.\n";
  prompt += "과장된 공포나 단정적 예언 대신 따뜻하고 현실적이며 통찰력 있는 한국어로 답하십시오.\n\n";
  prompt += "[전달 사항]\n";
  prompt += "질문: " + question + "\n";
  prompt += "첫 번째 카드(현재): " + card1.name + " (" + (card1.rank ?? "") + " - " + (card1.suit ?? "") + ")\n";
  prompt += "두 번째 카드(미래): " + card2.name + " (" + (card2.rank ?? "") + " - " + (card2.suit ?? "") + ")\n";
  if (c1Coffee || c2Coffee) {
    prompt += "참고 커피 노트: " + [c1Coffee, c2Coffee].filter(Boolean).join(" / ") + "\n";
  }

  if (readingType === "reward_deep" && previousContext) {
    prompt += "\n[직전 무료 리딩 맥락 — 중복 설명은 줄이고 더 깊이 확장하십시오]\n";
    if (previousContext.summary) {
      prompt += "직전 한 줄 요약: " + String(previousContext.summary).slice(0, 200) + "\n";
    }
    if (previousContext.question) {
      prompt += "직전 질문: " + String(previousContext.question).slice(0, 200) + "\n";
    }
  }

  prompt += "\n[응답 형식 — 태그를 정확히 지키십시오]\n";
  prompt += "1. [요약] 태그 뒤에 마음을 울리는 한 줄 통찰을 작성하십시오.\n";
  if (readingType === "free_daily") {
    prompt += "2. [해설] 태그 뒤에 핵심만 밀도 있게 3개 문단(전체 700~950자)으로 작성하십시오. 문단 사이에는 줄바꿈 두 번(\\n\\n)을 사용하십시오.\n";
  } else {
    prompt += "2. [해설] 태그 뒤에 심층 해설 5개 문단(전체 1,300~1,800자)으로 작성하십시오. 현재 상황, 숨은 변수, 두 카드의 화학 작용, 타이밍, 오늘 당장 실행할 행동 2가지를 담고 문단 사이에는 줄바꿈 두 번(\\n\\n)을 사용하십시오.\n";
  }
  prompt += "3. [커피페어링] 태그 뒤에 오늘의 기운과 어울리는 원두/추출 방식과 이유를 1문장으로 작성하십시오.\n";
  prompt += "4. 마크다운 별표(**)나 불필요한 번호 목록 없이 정중하고 신비로운 존댓말로 작성하십시오.";

  return prompt;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const rawBody = await req.text();
    if (!rawBody) {
      return jsonResponse({ error: "요청 본문이 비어 있습니다." }, 400);
    }

    let body: Record<string, any>;
    try {
      const parsed = JSON.parse(rawBody);
      body = parsed.body && typeof parsed.body === "object" ? parsed.body : parsed;
    } catch {
      return jsonResponse({ error: "JSON 파싱에 실패했습니다." }, 400);
    }

    const { kstDate, resetAtKst } = getKstDateInfo();
    const clientIp = getClientIp(req);
    const ipHash = await sha256Hex("coffeelike-tarot:" + clientIp);
    const action = typeof body.action === "string" ? body.action : "interpret";

    // ---------------------------------------------------------
    // 액션 1: 무료 잔여 횟수 & 일일 하드캡 조회
    // ---------------------------------------------------------
    if (action === "check_quota") {
      const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
      const capState = await getAdminCapState(kstDate);
      if (!deviceId) {
        return jsonResponse({
          kstDate,
          resetAtKst,
          freeRemaining: DEVICE_DAILY_FREE_LIMIT,
          shareRemaining: SHARE_DAILY_LIMIT,
          rewardRemaining: REWARD_AD_DAILY_LIMIT,
          dailyCapReached: capState.capReached,
        });
      }
      const qState = await getQuotaState(deviceId, ipHash, kstDate);
      const deviceRemain = Math.max(0, DEVICE_DAILY_FREE_LIMIT - qState.deviceFreeUsed);
      const ipRemain = Math.max(0, IP_DAILY_FREE_LIMIT - qState.ipFreeSum);
      return jsonResponse({
        kstDate,
        resetAtKst,
        freeRemaining: Math.min(deviceRemain, ipRemain),
        shareRemaining: Math.max(0, SHARE_DAILY_LIMIT - qState.deviceShareUsed),
        rewardRemaining: Math.max(0, REWARD_AD_DAILY_LIMIT - qState.deviceRewardUsed),
        dailyCapReached: capState.capReached,
      });
    }

    // ---------------------------------------------------------
    // 액션 2: 1회성 보상 토큰 발급 (하우스 스폰서 / 보상형 광고 / 친구 공유)
    // ---------------------------------------------------------
    if (action === "issue_reward_token") {
      const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
      const source = typeof body.source === "string" ? body.source.trim() : "";
      if (!deviceId || deviceId.length < 6) {
        return jsonResponse({ error: "유효한 기기 식별자가 필요합니다." }, 400);
      }
      if (!["house_sponsor", "reward_ad", "share_referral"].includes(source)) {
        return jsonResponse({ error: "지원하지 않는 보상 경로입니다." }, 400);
      }

      const qState = await getQuotaState(deviceId, ipHash, kstDate);
      if (source === "share_referral" && qState.deviceShareUsed >= SHARE_DAILY_LIMIT) {
        return jsonResponse({
          error: "오늘의 친구 공유 무료 보상은 하루 " + SHARE_DAILY_LIMIT + "회까지 가능합니다.",
          code: "SHARE_LIMIT_REACHED",
          resetAtKst,
        }, 429);
      }
      if (
        (source === "house_sponsor" || source === "reward_ad") &&
        qState.deviceRewardUsed >= REWARD_AD_DAILY_LIMIT
      ) {
        return jsonResponse({
          error: "오늘의 스폰서 무료 심층 해석 한도(" + REWARD_AD_DAILY_LIMIT + "회)를 모두 사용하셨습니다.",
          code: "REWARD_LIMIT_REACHED",
          resetAtKst,
        }, 429);
      }

      const grantToken = "rw_" + randomTokenHex(18);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      const insRes = await restFetch("tb_reward_grant_log", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          grant_token: grantToken,
          device_id: deviceId,
          ip_hash: ipHash,
          source,
          kst_date: kstDate,
          status: "issued",
          expires_at: expiresAt,
        }),
      });
      if (!insRes.ok) {
        throw new Error("보상 토큰 발급 기록 저장에 실패했습니다.");
      }

      if (source === "share_referral") {
        await upsertQuotaIncrement(qState.quotaKey, deviceId, ipHash, kstDate, "share_used_count", qState.row);
      } else {
        await upsertQuotaIncrement(qState.quotaKey, deviceId, ipHash, kstDate, "reward_used_count", qState.row);
      }

      return jsonResponse({ grantToken, source, expiresAt });
    }

    // ---------------------------------------------------------
    // 액션 3: 타로 해석 생성 (free_daily | reward_deep | o2o_full)
    // ---------------------------------------------------------
    const question = (typeof body.question === "string" && body.question.trim()) ||
      (typeof body.prompt === "string" && body.prompt.trim()) ||
      "오늘의 운세 알려줘";
    const card1 = body.card1;
    const card2 = body.card2;

    if (!card1 || !card2 || !card1.name || !card2.name) {
      return jsonResponse({ error: "타로 카드 2장이 필요합니다." }, 400);
    }

    const rawType = typeof body.readingType === "string" ? body.readingType : "o2o_full";
    const readingType = ["free_daily", "reward_deep", "o2o_full"].includes(rawType) ? rawType : "o2o_full";
    const rawCat = typeof body.presetCategory === "string" ? body.presetCategory.trim() : "";
    const presetCategory = PRESET_CATEGORIES.has(rawCat) ? rawCat : null;
    const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
    const unlockToken = typeof body.unlockToken === "string" ? body.unlockToken.trim() : "";
    const previousContext = body.previousContext && typeof body.previousContext === "object"
      ? body.previousContext
      : null;

    let cachedQuotaState: Awaited<ReturnType<typeof getQuotaState>> | null = null;

    // 3-1. 무료 1일 1회 검증 + 캐시 우선 조회
    if (readingType === "free_daily") {
      if (!deviceId || deviceId.length < 6) {
        return jsonResponse({ error: "무료 체험 식별자(deviceId)가 필요합니다." }, 400);
      }
      cachedQuotaState = await getQuotaState(deviceId, ipHash, kstDate);
      if (
        cachedQuotaState.deviceFreeUsed >= DEVICE_DAILY_FREE_LIMIT ||
        cachedQuotaState.ipFreeSum >= IP_DAILY_FREE_LIMIT
      ) {
        return jsonResponse({
          error: "오늘의 무료 AI 타로(1일 1회)를 모두 사용하셨습니다.",
          code: "DAILY_LIMIT_REACHED",
          resetAtKst,
        }, 429);
      }

      if (presetCategory) {
        const cacheKey = buildCacheKey(card1.name, card2.name, presetCategory);
        const hit = await readCache(cacheKey);
        if (hit) {
          await touchCacheHit(cacheKey, Number(hit.hit_count || 0));
          await upsertQuotaIncrement(
            cachedQuotaState.quotaKey,
            deviceId,
            ipHash,
            kstDate,
            "free_used_count",
            cachedQuotaState.row
          );
          return jsonResponse({
            summary: hit.summary,
            interpretation: hit.interpretation,
            coffeePairing: hit.coffee_pairing,
            model: hit.model + " (cached)",
            cached: true,
            readingType: "free_daily",
            freeRemaining: 0,
            resetAtKst,
          });
        }
      }
    }

    // 3-2. 보상형 심층 해석 1회성 토큰 검증 및 소모
    if (readingType === "reward_deep") {
      if (!unlockToken || !deviceId) {
        return jsonResponse({
          error: "보상형 심층 해석을 열기 위한 인증 토큰이 없습니다.",
          code: "INVALID_REWARD_TOKEN",
        }, 403);
      }
      const nowIso = encodeURIComponent(new Date().toISOString());
      const tokenRes = await restFetch(
        "tb_reward_grant_log?grant_token=eq." + encodeURIComponent(unlockToken) +
          "&device_id=eq." + encodeURIComponent(deviceId) +
          "&status=eq.issued&expires_at=gt." + nowIso + "&select=*"
      );
      const tokenRows = tokenRes.ok ? await tokenRes.json() : [];
      if (!Array.isArray(tokenRows) || !tokenRows[0]) {
        return jsonResponse({
          error: "보상 인증 토큰이 만료되었거나 이미 사용되었습니다.",
          code: "INVALID_REWARD_TOKEN",
        }, 403);
      }
      const consumeRes = await restFetch(
        "tb_reward_grant_log?grant_token=eq." + encodeURIComponent(unlockToken),
        {
          method: "PATCH",
          body: JSON.stringify({
            status: "consumed",
            consumed_at: new Date().toISOString(),
          }),
        }
      );
      if (!consumeRes.ok) {
        throw new Error("보상 토큰 소모 처리 중 오류가 발생했습니다.");
      }
    }

    // 3-3. 전역 일일 유료 API 하드캡 검사 (초과 시 0원 안전 합성 폴백)
    const capState = await getAdminCapState(kstDate);
    if (capState.capReached) {
      const synth = buildSynthesisFallback(question, card1, card2);
      if (readingType === "free_daily" && cachedQuotaState) {
        await upsertQuotaIncrement(
          cachedQuotaState.quotaKey,
          deviceId,
          ipHash,
          kstDate,
          "free_used_count",
          cachedQuotaState.row
        );
      }
      return jsonResponse({
        summary: synth.summary,
        interpretation: synth.interpretation,
        coffeePairing: synth.coffeePairing,
        model: synth.model,
        cached: false,
        fallbackMode: "daily_cap_synthesis",
        readingType,
        freeRemaining: readingType === "free_daily" ? 0 : undefined,
        resetAtKst,
      });
    }

    // 3-4. Gemini API 호출 (3.6-flash 완전 제거, 3.1-flash-lite 1순위)
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY가 서버 설정에 없습니다.");
    }

    const prompt = buildPrompt(readingType, question, card1, card2, previousContext);
    const maxOutputTokens = readingType === "free_daily" ? 900 : 2400;

    let lastError = "";
    let rawText = "";
    let usedModel = "";

    for (const modelId of MODEL_POOL) {
      try {
        const apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/" +
          modelId + ":generateContent?key=" + GEMINI_API_KEY;
        const response = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              max_output_tokens: maxOutputTokens,
              thinkingConfig: { thinkingLevel: "MINIMAL" },
            },
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const parts = data.candidates?.[0]?.content?.parts || [];
          const textPart =
            parts.find((p: { thought?: boolean; text?: string }) => !p.thought && typeof p.text === "string") ||
            parts[parts.length - 1];
          rawText = textPart?.text || "";
          if (rawText) {
            usedModel = modelId;
            break;
          }
        } else {
          lastError = modelId + " (HTTP " + response.status + ")";
        }
      } catch (e) {
        lastError = modelId + " (Error: " + (e as Error).message + ")";
      }
    }

    if (!rawText) {
      let failReason = lastError;
      if (lastError.includes("429") || lastError.includes("503")) {
        failReason = "과부하(일시적 지연) - 잠시 뒤에 다시 시도해 주십시오!";
      }
      return jsonResponse({ error: "모든 마스터가 잠시 자리를 비웠습니다: " + failReason }, 502);
    }

    let summary = cleanText(extractTag(rawText, "요약"));
    let interpretation = extractTag(rawText, "해설").replace(/\*\*/g, "").trim();
    let coffeePairing = cleanText(extractTag(rawText, "커피페어링"));

    if (!interpretation) {
      interpretation = rawText
        .replace(/\[요약\][\s\S]*?(?=\[해설\]|\[커피페어링\]|$)/i, "")
        .replace(/\[커피페어링\][\s\S]*$/i, "")
        .replace(/\[해설\]/i, "")
        .replace(/\*\*/g, "")
        .trim();
    }

    if (!summary || !interpretation) {
      const lines = rawText.split("\n").filter((l: string) => l.trim());
      summary = summary || cleanText(lines[0]?.substring(0, 70) || "운명의 요약문");
      interpretation = interpretation || lines.slice(1).join("\n\n") || rawText;
    }

    if (!coffeePairing) {
      const fallbackPairing = card2?.deep_interpretation?.coffee_pairing || card1?.deep_interpretation?.coffee_pairing;
      coffeePairing = fallbackPairing
        ? fallbackPairing.name + " — " + fallbackPairing.desc
        : "에티오피아 예가체프 핸드드립 — 산뜻한 아로마가 오늘의 통찰을 맑게 정리해 줍니다.";
    }

    await incrementAdminCapUsed(kstDate, capState.used);

    if (readingType === "free_daily" && cachedQuotaState) {
      await upsertQuotaIncrement(
        cachedQuotaState.quotaKey,
        deviceId,
        ipHash,
        kstDate,
        "free_used_count",
        cachedQuotaState.row
      );
      if (presetCategory) {
        const cacheKey = buildCacheKey(card1.name, card2.name, presetCategory);
        await writeCache(
          cacheKey,
          card1.name,
          card2.name,
          presetCategory,
          summary,
          interpretation,
          coffeePairing,
          usedModel || "gemini-3.1-flash-lite"
        );
      }
    }

    return jsonResponse({
      summary,
      interpretation,
      coffeePairing,
      model: usedModel || "gemini-3.1-flash-lite",
      cached: false,
      readingType,
      freeRemaining: readingType === "free_daily" ? 0 : undefined,
      resetAtKst,
    });
  } catch (error) {
    return jsonResponse({ error: (error as Error).message }, 400);
  }
});
