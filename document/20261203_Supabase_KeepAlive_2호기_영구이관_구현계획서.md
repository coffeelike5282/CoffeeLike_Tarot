# 20261203 CoffeeLike Tarot Supabase Keep-Alive 2호기 영구 이관 구현 계획서

## 1. 배경 및 문제 정의
- **현황**: `coffeelike5282/CoffeeLike_Tarot` 리포지토리의 마지막 커밋(`2026-10-09`) 이후 약 55일이 경과하여, GitHub 정책(60일 커밋 비활성 시 예약 워크플로우 자동 비활성화)에 따라 [supabase-keep-alive.yml](file:///d:/AI/Antigravity/an-bon/CoffeeLike_Tarot/.github/workflows/supabase-keep-alive.yml)의 자동 중지 사전 경고 메일이 수신됨.
- **위험**: 예약 Keep-Alive가 중지된 뒤 7일간 DB 활동이 없으면 무료 플랜 Supabase 프로젝트가 자동 일시 정지(`Paused`)되어 서비스 DB 연결이 중단될 수 있음.
- **해결 방향**: 24시간 상시 가동 중인 오라클 클라우드 2호기(`132.145.123.229`, KST, `ops-monitor`)의 시스템 Crontab으로 Keep-Alive를 영구 이관하여 GitHub 60일 비활성 정책과 무관하게 무중단 DB 활성을 보장함.

---

## 2. 이관 아키텍처 및 호출 사양

### 2.1 실행 스케줄 및 환경
- **실행 서버**: OCI 2호기 (`132.145.123.229`, Timezone: `Asia/Seoul`)
- **Crontab 주기**: `0 9,21 * * * /home/ubuntu/ops-monitor/supabase_keepalive.sh >> /home/ubuntu/ops-monitor/logs/cron_keepalive.log 2>&1` (매일 KST 09:00, 21:00 — 12시간 간격)
- **환경변수 보관**: `/home/ubuntu/ops-monitor/.env.supabase` (`chmod 600`)에 `frontend/.env`의 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`를 `TAROT_SUPABASE_URL`, `TAROT_SUPABASE_ANON_KEY`로 분리 저장 (저장소 커밋 금지).

### 2.2 3중 핑(Keep-Alive) 호출 사양 (기존 GitHub Actions 100% 동일 유지)
1. **Core RPC Ping**: `POST ${TAROT_SUPABASE_URL}/rest/v1/rpc/keep_alive` (`apikey`, `Authorization: Bearer ...`, `Content-Type: application/json`)
2. **Table Query Ping**: `GET ${TAROT_SUPABASE_URL}/rest/v1/tb_customer?select=cust_id&limit=1` (`Cache-Control: no-cache`)
3. **Auth Health Check**: `GET ${TAROT_SUPABASE_URL}/auth/v1/health`
- **성공 판정**: 1번(RPC) 또는 2번(Table 조회) 중 1개 이상 HTTP `2xx` 응답 시 성공.
- **장애 경보 연동**: 실패 시 기존 `/home/ubuntu/ops-monitor/.env`의 `OPS_TELEGRAM_BOT_TOKEN` / `OPS_TELEGRAM_CHAT_ID`를 통해 즉시 텔레그램 경보 발송.

---

## 3. 단계별 이행 및 검증 계획
1. **환경변수 및 스크립트 배포**: 2호기에 `.env.supabase`(`chmod 600`) 및 `supabase_keepalive.sh`(`chmod +x`) 배치 (`Today-s-Manna-native`와 통합 운영).
2. **실전 테스트**: 2호기에서 `supabase_keepalive.sh` 수동 1회 실행 후 RPC·Table·Auth 모두 `200 OK` 로그 확인.
3. **Crontab 등록 및 GitHub 정리**: 2호기 Crontab 등록 완료 후, 중복 실행·메일 경고를 막기 위해 기존 GitHub Actions 스케줄 워크플로우는 비활성화 또는 수동 전용(`workflow_dispatch`) 전환 검토.
4. **롤백 방안**: 문제 발생 시 GitHub Actions `Manage workflow` → `Enable workflow`로 즉시 복귀 가능.
