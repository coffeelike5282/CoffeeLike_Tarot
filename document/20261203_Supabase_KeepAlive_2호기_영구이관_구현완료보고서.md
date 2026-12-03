# 20261203 CoffeeLike Tarot Supabase Keep-Alive 2호기 영구 이관 구현 완료 보고서

## 1. 작업 개요
- **관련 계획서**: [20261203_Supabase_KeepAlive_2호기_영구이관_구현계획서.md](file:///d:/AI/Antigravity/an-bon/CoffeeLike_Tarot/document/20261203_Supabase_KeepAlive_2호기_영구이관_구현계획서.md)
- **이관 대상**: `CoffeeLike Tarot` Supabase 3중 핑 Keep-Alive 스케줄
- **이전 서버**: 오라클 클라우드 2호기 (`132.145.123.229`, KST, `/home/ubuntu/ops-monitor/`)

---

## 2. 구현 및 변경 내역
1. **2호기 보안 환경변수 및 통합 스크립트 배포**:
   - `/home/ubuntu/ops-monitor/.env.supabase` (`chmod 600`)에 `TAROT_SUPABASE_URL`, `TAROT_SUPABASE_ANON_KEY` 분리 보관 (저장소 비포함).
   - `/home/ubuntu/ops-monitor/supabase_keepalive.sh` (`chmod +x`) 작성: `POST /rest/v1/rpc/keep_alive`, `GET /rest/v1/tb_customer?select=cust_id&limit=1`, `GET /auth/v1/health` 3중 핑 수행 및 실패 시 기존 `ops-monitor` 텔레그램 봇 즉시 경보 발송.
2. **2호기 KST Crontab 등록**:
   - `0 9,21 * * * /home/ubuntu/ops-monitor/supabase_keepalive.sh >> /home/ubuntu/ops-monitor/logs/cron_keepalive.log 2>&1` (매일 KST 09:00 / 21:00).
3. **GitHub Actions 스케줄 정리**:
   - [supabase-keep-alive.yml](file:///d:/AI/Antigravity/an-bon/CoffeeLike_Tarot/.github/workflows/supabase-keep-alive.yml)의 `schedule` 블록을 주석 처리해 60일 비활성 경고 메일 원천 차단, 비상 수동 실행(`workflow_dispatch`)은 유지.

---

## 3. 실전 검증 결과
- **2호기 수동 1회 실전 실행 (`2026-12-03 12:44:26 KST`)**:
  - `[CoffeeLike Tarot] OK | rpc=200 | db=200 | auth=200` (3중 핑 모두 HTTP 200 OK 확인)
- **2호기 크론 & `ops-monitor` 헬스체크**:
  - `crontab -l` 총 7개 스케줄 정상 등록 및 `health_check.py` `OK` 확인.
