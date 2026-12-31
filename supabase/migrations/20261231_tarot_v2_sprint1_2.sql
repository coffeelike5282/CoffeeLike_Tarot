-- ☕ 커피라이크 AI 타로: Sprint 1·2 통합 스키마 마이그레이션
-- 1. tb_guest_quota: KST 기준 익명 기기(1일 1회) & IP 해시(일 5회 버스트 상한) 관리
-- 2. tb_tarot_reading_cache: 추천 질문 칩 4종 조합 결과 캐싱 (0원 · 0.1초)
-- 3. tb_reward_grant_log: 하우스 스폰서/보상형 광고/공유 보상 1회성 토큰 원장
-- 4. tb_tarot_funnel_events: 5단계 퍼널 계측 이벤트 원장
-- 5. tb_admin_config 확장: 전역 일일 유료 API 하드캡 (daily_gemini_cap)

-- 1. 익명 무료 체험 및 보상 횟수 관리
CREATE TABLE IF NOT EXISTS public.tb_guest_quota (
    quota_key text PRIMARY KEY,
    device_id text NOT NULL,
    ip_hash text NOT NULL,
    kst_date text NOT NULL,
    free_used_count int NOT NULL DEFAULT 0,
    reward_used_count int NOT NULL DEFAULT 0,
    share_used_count int NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_guest_quota_ip_date
    ON public.tb_guest_quota (ip_hash, kst_date);

CREATE INDEX IF NOT EXISTS idx_guest_quota_device_date
    ON public.tb_guest_quota (device_id, kst_date);

ALTER TABLE public.tb_guest_quota ENABLE ROW LEVEL SECURITY;
-- 퍼블릭 정책 미생성: Edge Function(service_role) 전용 접근

-- 2. 추천 질문 칩 조합 결과 캐시
CREATE TABLE IF NOT EXISTS public.tb_tarot_reading_cache (
    cache_key text PRIMARY KEY,
    card1_name text NOT NULL,
    card2_name text NOT NULL,
    category text NOT NULL,
    reading_type text NOT NULL DEFAULT 'free_daily',
    summary text NOT NULL,
    interpretation text NOT NULL,
    coffee_pairing text NOT NULL,
    model text NOT NULL DEFAULT 'gemini-3.1-flash-lite',
    hit_count int NOT NULL DEFAULT 0,
    expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tarot_cache_expires
    ON public.tb_tarot_reading_cache (expires_at);

ALTER TABLE public.tb_tarot_reading_cache ENABLE ROW LEVEL SECURITY;
-- 퍼블릭 정책 미생성: Edge Function(service_role) 전용 접근

-- 3. 보상형 광고 / 하우스 스폰서 / 친구 공유 1회성 토큰 원장
CREATE TABLE IF NOT EXISTS public.tb_reward_grant_log (
    grant_token text PRIMARY KEY,
    device_id text NOT NULL,
    ip_hash text NOT NULL,
    source text NOT NULL CHECK (source IN ('house_sponsor', 'reward_ad', 'share_referral')),
    kst_date text NOT NULL,
    status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'consumed', 'expired')),
    expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
    consumed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reward_grant_device_date_source
    ON public.tb_reward_grant_log (device_id, kst_date, source);

ALTER TABLE public.tb_reward_grant_log ENABLE ROW LEVEL SECURITY;
-- 퍼블릭 정책 미생성: Edge Function(service_role) 전용 접근

-- 4. 5단계 퍼널 계측 이벤트 원장
CREATE TABLE IF NOT EXISTS public.tb_tarot_funnel_events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_name text NOT NULL,
    entry_channel text NOT NULL DEFAULT 'guest',
    referrer text,
    device_id text,
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_funnel_events_name_created
    ON public.tb_tarot_funnel_events (event_name, created_at DESC);

ALTER TABLE public.tb_tarot_funnel_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon insert funnel events" ON public.tb_tarot_funnel_events;
CREATE POLICY "Allow anon insert funnel events"
    ON public.tb_tarot_funnel_events
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- 5. 전역 일일 유료 API 하드캡 컬럼 추가 (기존 권한/보안 회수 정책 100% 유지)
ALTER TABLE public.tb_admin_config
    ADD COLUMN IF NOT EXISTS daily_gemini_cap int NOT NULL DEFAULT 500,
    ADD COLUMN IF NOT EXISTS daily_gemini_used int NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS daily_cap_kst_date text;
