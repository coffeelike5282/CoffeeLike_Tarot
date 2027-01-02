import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Moon, Ticket } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { useGuestSession } from './hooks/useGuestSession';
import { useSeoMeta } from './hooks/useSeoMeta';
import BaristaDashboard from './components/BaristaDashboard';
import { supabase } from './lib/supabaseClient';
import AdminPinModal from './components/AdminPinModal';
import PhoneInputForm from './components/PhoneInputForm';
import OracleDrawSection from './components/OracleDrawSection';
import OracleWaitingRoom from './components/OracleWaitingRoom';
import TarotResultReport from './components/TarotResultReport';
import EntrySelector from './components/EntrySelector';
import ExchangeVerifier from './components/ExchangeVerifier';
import UnlockGateModal from './components/UnlockGateModal';
import SeoFaqSection from './components/SeoFaqSection';
import ThemeLandingPage from './pages/ThemeLandingPage';
import CardIndexPage from './pages/CardIndexPage';
import CardDetailPage from './pages/CardDetailPage';
import { generateAIInterpretation, buildLocalCardFallback } from './services/aiOracleService';
import staticTarotCards from './data/tarotCards.json';
import { THEME_CONFIGS } from './data/seoThemes';
import backImage from './assets/card_back.jpg';

function parseRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/cards') return { page: 'cards_index' };
  const cardMatch = clean.match(/^\/cards\/([a-z0-9-]+)$/i);
  if (cardMatch) return { page: 'card_detail', slug: cardMatch[1].toLowerCase() };
  const themeKey = clean.slice(1);
  if (THEME_CONFIGS[themeKey]) return { page: 'theme', theme: THEME_CONFIGS[themeKey] };
  return { page: 'home' };
}

function App() {
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [phonePart2, setPhonePart2] = useState('');
  const [phonePart3, setPhonePart3] = useState('');
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedCard2, setSelectedCard2] = useState(null);
  const [isCasting, setIsCasting] = useState(false);
  const [isCasting2, setIsCasting2] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null);
  const [requestId, setRequestId] = useState(null);
  const [waitNumber, setWaitNumber] = useState('');
  const [deepResult, setDeepResult] = useState(null);
  const [readingType, setReadingType] = useState('free_daily');
  const [cards, setCards] = useState(staticTarotCards);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAdminPinModalOpen, setIsAdminPinModalOpen] = useState(false);
  const [firstCardFlipped, setFirstCardFlipped] = useState(false);
  const [isResultCard1Flipped, setIsResultCard1Flipped] = useState(false);
  const [isResultCard2Flipped, setIsResultCard2Flipped] = useState(false);
  const [question, setQuestion] = useState('');
  const [presetCategory, setPresetCategory] = useState(null);
  const [countdown, setCountdown] = useState(60);
  const [isExtended, setIsExtended] = useState(false);
  const [pendingCountdown, setPendingCountdown] = useState(10);
  const [qrSerial, setQrSerial] = useState(null);
  const [entryMode, setEntryMode] = useState('guest'); // 기본값 'guest' (입장 장벽 철폐!)
  const [showO2OSelector, setShowO2OSelector] = useState(false);
  const [exchangeToken, setExchangeToken] = useState(null);
  const [isGateOpen, setIsGateOpen] = useState(false);
  const [gateMode, setGateMode] = useState('deep_upgrade');
  const [pendingUpgradeQuestion, setPendingUpgradeQuestion] = useState('');

  const { login, user, loading, logout: authLogout } = useAuth();
  const {
    guestDeviceId,
    freeRemaining,
    setFreeRemaining,
    shareRemaining,
    rewardRemaining,
    resetAtKst,
    refreshQuota,
    logFunnelEvent,
  } = useGuestSession();

  const route = useMemo(() => parseRoute(pathname), [pathname]);
  const isO2OQuery = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const p = new URLSearchParams(window.location.search);
    return Boolean(p.get('code') || p.get('mode') || p.get('token'));
  }, []);

  // 동적 SEO/GEO 메타 관리
  const seoMeta = useMemo(() => {
    if (isO2OQuery || isAdmin || entryMode === 'delivery' || entryMode === 'instore') {
      return {
        title: '달빛마루 AI 타로 | 매장·QR 전용',
        description: '달빛마루 매장 및 QR 전용 타로룸입니다.',
        path: '/',
        noindex: true,
      };
    }
    if (route.page === 'cards_index') {
      return {
        title: '타로 카드 78장 뜻 대백과 | 정방향·역방향·핵심 해석',
        description: '메이저 아르카나 22장과 마이너 56장 전체의 핵심 키워드, 정방향·역방향 의미, 주의사항과 심층 해석을 한눈에 확인하세요.',
        path: '/cards',
      };
    }
    if (route.page === 'card_detail') {
      const card = cards.find((c) => c.slug === route.slug);
      if (card) {
        return {
          title: card.seoTitle,
          description: card.seoDescription,
          path: `/cards/${card.slug}`,
          image: card.image_url,
        };
      }
    }
    if (route.page === 'theme' && route.theme) {
      return {
        title: route.theme.title,
        description: route.theme.description,
        path: route.theme.path,
      };
    }
    return {
      title: '달빛마루 AI 타로 | 로그인 없이 무료 1일 1회 AI 타로 리딩',
      description: '78장 라이더-웨이트 풀덱과 6,006가지 2카드 조합으로 오늘의 운세·연애운·재물운·직업운을 로그인 없이 즉시 무료로 확인하세요.',
      path: '/',
    };
  }, [isO2OQuery, isAdmin, entryMode, route, cards]);

  useSeoMeta(seoMeta);

  const navigate = useCallback((nextPath) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    setShowO2OSelector(false);
    setIsGateOpen(false);
    const nextRoute = parseRoute(nextPath);
    if (nextRoute.page === 'theme' && nextRoute.theme) {
      setPresetCategory(nextRoute.theme.slug === 'yes-no' ? 'yes-no' : nextRoute.theme.slug);
      setQuestion(nextRoute.theme.defaultPrompt);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // URL 쿼리 최우선 판별 (O2O 100% 하위 호환)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const mode = params.get('mode');
    const token = params.get('token');

    if (code) {
      setQrSerial(code);
      setEntryMode('delivery');
      if (code === 'CFLK-FREE-PASS') sessionStorage.setItem('isFreePassSession', 'true');
      logFunnelEvent('visit', { channel: 'delivery_qr' }, 'delivery');
    } else if (mode === 'store') {
      setEntryMode('instore');
      logFunnelEvent('visit', { channel: 'store_qr' }, 'instore');
    } else if (mode === 'admin') {
      setIsAdminPinModalOpen(true);
    } else if (token) {
      setExchangeToken(token);
    } else {
      setEntryMode('guest');
      logFunnelEvent('visit', { path: window.location.pathname }, 'guest');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 테마 랜딩 직접 진입 시 질문·프리셋 초기화
  useEffect(() => {
    if (route.page === 'theme' && route.theme && !selectedCard) {
      setPresetCategory(route.theme.slug);
      setQuestion(route.theme.defaultPrompt);
    }
  }, [route, selectedCard]);

  // Supabase에서 최신 카드 정보 동기화 (정적 JSON으로 0ms 즉시 렌더 후 백그라운드 갱신)
  useEffect(() => {
    const syncCards = async () => {
      try {
        const { data, error } = await supabase.from('tb_tarot_card').select('*');
        if (!error && Array.isArray(data) && data.length > 0) {
          const slugMap = new Map(staticTarotCards.map((c) => [c.name, c]));
          setCards(
            data.map((c) => {
              const base = slugMap.get(c.name) || {};
              return { ...base, ...c };
            })
          );
        }
      } catch {
        // 정적 JSON으로 계속 정상 동작
      }
    };
    syncCards();
  }, []);

  const isGuestMode = entryMode === 'guest' && !user && !isAdmin;

  const checkFreePassCooldown = () => {
    const match = document.cookie.match(new RegExp('(^| )freePassSessionTime=([^;]+)'));
    if (match) {
      const elapsed = Date.now() - parseInt(match[2], 10);
      if (elapsed < 60 * 60 * 1000) {
        const remain = Math.ceil((60 * 60 * 1000 - elapsed) / 60000);
        alert(`무분별한 사용을 방지하기 위해 1시간이 지나야 다시 타로를 볼 수 있습니다.\n${remain}분 뒤에 다시 시도해 주세요.`);
        return false;
      }
    }
    return true;
  };

  const clearTarotSession = () => {
    localStorage.removeItem('tarot_requestId');
    localStorage.removeItem('tarot_requestStatus');
    localStorage.removeItem('tarot_waitNumber');
    localStorage.removeItem('tarot_deepResult');
    localStorage.removeItem('tarot_selectedCard');
    localStorage.removeItem('tarot_selectedCard2');
    localStorage.removeItem('tarot_question');
  };

  const scrollToPageTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    const resetTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    };
    resetTop();
    window.requestAnimationFrame(() => {
      resetTop();
    });
  }, []);

  const handleLogout = () => {
    setIsAdmin(false);
    authLogout?.();
    handleStartNewConsultation(false);
    setEntryMode('guest');
  };

  const handleStartNewConsultation = (isFromButton = false) => {
    if (isFromButton === true && sessionStorage.getItem('isFreePassSession') === 'true') {
      if (!checkFreePassCooldown()) return;
    }
    setSelectedCard(null);
    setSelectedCard2(null);
    setRequestStatus(null);
    setFirstCardFlipped(false);
    setIsResultCard1Flipped(false);
    setIsResultCard2Flipped(false);
    setDeepResult(null);
    setRequestId(null);
    setWaitNumber('');
    if (route.page === 'theme' && route.theme) {
      setPresetCategory(route.theme.slug);
      setQuestion(route.theme.defaultPrompt);
    } else {
      setQuestion('');
      setPresetCategory(null);
    }
    setIsGateOpen(false);
    setPendingUpgradeQuestion('');
    clearTarotSession();
    scrollToPageTop();
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const fullPhone = `010${phonePart2}${phonePart3}`;
    if (fullPhone === '01000009999') {
      setIsAdminPinModalOpen(true);
      return;
    }
    if (phonePart2.length === 4 && phonePart3.length === 4) {
      if (qrSerial) {
        if (qrSerial === 'CFLK-FREE-PASS' && !checkFreePassCooldown()) return;
        if (isDataLoading) return;
        setIsDataLoading(true);
        try {
          const { data, error } = await supabase
            .from('tb_delivery_qr')
            .select('*')
            .eq('qr_serial', qrSerial)
            .single();
          if (error || !data) {
            alert('유효하지 않은 QR 코드입니다! 정상적인 경로로 접속해 주십시오.');
            return;
          }
          if (data.status === 1) {
            alert('이미 사용된 QR 코드입니다!');
            return;
          }
        } finally {
          setIsDataLoading(false);
        }
      }
      handleStartNewConsultation(false);
      login(fullPhone);
    } else {
      alert('휴대폰 번호 8자리를 모두 입력해주세요!');
    }
  };

  const shuffleAndDraw = () => {
    if (cards.length === 0) return;
    setIsGateOpen(false);
    setPendingUpgradeQuestion('');
    setIsCasting(true);
    setFirstCardFlipped(false);
    setTimeout(() => {
      const randomCard = cards[Math.floor(Math.random() * cards.length)];
      setSelectedCard(randomCard);
      setIsCasting(false);
      logFunnelEvent('card_drawn', { card: randomCard.name, route: pathname });
      setTimeout(() => setFirstCardFlipped(true), 1200);
    }, 900);
  };

  const handleDrawWithCard = (card) => {
    setSelectedCard(card);
    setFirstCardFlipped(true);
    setSelectedCard2(null);
    setDeepResult(null);
    setRequestStatus(null);
    setIsGateOpen(false);
    setPendingUpgradeQuestion('');
    navigate('/');
    logFunnelEvent('card_cta_clicked', { card: card.slug });
  };

  // ⚡ 게스트 즉시 AI 리딩 (로그인·전화번호·10초 바리스타 대기 완전 제거!)
  const startGuestReading = async (overrideReadingType = 'free_daily', unlockToken = null, customQuestion = null, existingCard2 = null) => {
    if (!selectedCard) return;

    let card2 = existingCard2;
    if (!card2) {
      do {
        card2 = cards[Math.floor(Math.random() * cards.length)];
      } while (card2.name === selectedCard.name);
      setSelectedCard2(card2);
    }

    const qText = (customQuestion ?? question ?? '').trim() || '오늘의 운세 알려줘';
    setQuestion(qText);
    setReadingType(overrideReadingType);
    setIsCasting2(false);
    setRequestStatus('processing');
    setIsResultCard1Flipped(false);
    setIsResultCard2Flipped(false);

    // 당일 무료 AI 쿼터 소진 상태에서는 유료 API 호출(0원 방어) 및 조기 해제 모달 노출 없이 0원 기본 카드 합성 리딩 결과(3단계)를 정상 제공
    if (overrideReadingType === 'free_daily' && freeRemaining <= 0) {
      await new Promise((resolve) => setTimeout(resolve, 420));
      const localResult = buildLocalCardFallback(qText, selectedCard, card2);
      setDeepResult(localResult);
      setRequestStatus('approved');
      logFunnelEvent('free_ai_done', {
        card1: selectedCard.name,
        card2: card2.name,
        cached: false,
        model: localResult.engineVersion,
        fallbackMode: 'daily_free_synthesis',
      });
      return;
    }

    try {
      const previousContext =
        overrideReadingType === 'reward_deep' && deepResult
          ? { summary: deepResult.mainFortune, question }
          : null;

      const aiResult = await generateAIInterpretation(qText, selectedCard, card2, 'gemini', {
        readingType: overrideReadingType,
        presetCategory: overrideReadingType === 'free_daily' ? presetCategory : null,
        guestDeviceId,
        unlockToken,
        previousContext,
      });

      setDeepResult(aiResult);
      setRequestStatus('approved');
      if (overrideReadingType === 'free_daily') {
        setFreeRemaining(0);
        logFunnelEvent('free_ai_done', {
          card1: selectedCard.name,
          card2: card2.name,
          cached: aiResult.cached,
          model: aiResult.engineVersion,
        });
      } else {
        logFunnelEvent('reward_deep_done', {
          card1: selectedCard.name,
          card2: card2.name,
          model: aiResult.engineVersion,
        });
      }
      refreshQuota();
    } catch (err) {
      if (
        overrideReadingType === 'free_daily' &&
        (err?.code === 'DAILY_LIMIT_REACHED' || err?.status === 429)
      ) {
        setFreeRemaining(0);
        const localResult = buildLocalCardFallback(qText, selectedCard, card2);
        setDeepResult(localResult);
        setRequestStatus('approved');
        logFunnelEvent('free_ai_done', {
          card1: selectedCard.name,
          card2: card2.name,
          cached: false,
          model: localResult.engineVersion,
          fallbackMode: 'server_429_synthesis',
        });
        return;
      }
      console.error('Guest Reading Error:', err);
      setRequestStatus('error');
    }
  };

  // O2O 기존 매장/배달 QR RPC 플로우 (100% 보존)
  const performDeepTarotRequest = async (c1, c2, ip = null, finalQuestion = null) => {
    if (!user || !c1 || !c2) return;
    const qText = (finalQuestion || question || '').trim() || '오늘의 운세 알려줘';
    try {
      const { data, error } = await supabase.rpc('process_deep_tarot_request_v2', {
        p_phone_number: user.phone_number,
        p_tarot_card1_name: c1.name,
        p_tarot_card2_name: c2.name,
        p_ip_address: ip,
        p_question: qText,
        p_qr_serial: qrSerial,
      });
      setIsCasting2(false);
      if (error || !data?.req_id) {
        setRequestStatus('error');
        return;
      }
      setRequestId(data.req_id);
      setWaitNumber(data.wait_number || '??');
      setQrSerial(null);

      if (Number(data.status) === 1) {
        setRequestStatus('processing');
        generateAIInterpretation(qText, c1, c2, 'gemini', { readingType: 'o2o_full' })
          .then(async (aiResult) => {
            if (aiResult) {
              await supabase
                .from('tb_tarot_request')
                .update({ ai_tarot_result: JSON.stringify(aiResult) })
                .eq('req_id', data.req_id);
            }
          })
          .catch(async (err) => {
            await supabase
              .from('tb_tarot_request')
              .update({ ai_tarot_result: JSON.stringify({ isError: true, message: err.message }) })
              .eq('req_id', data.req_id);
          });
      } else {
        setRequestStatus('pending');
      }
    } catch {
      setIsCasting2(false);
      setRequestStatus('error');
    }
  };

  const startDeepProcess = async () => {
    if (cards.length === 0 || !selectedCard) return;

    if (isGuestMode) {
      if (!presetCategory && !(question || '').trim()) {
        return;
      }
      await startGuestReading('free_daily', null, question, null);
      return;
    }

    setIsCasting2(true);
    setRequestStatus('processing_init');
    let randomCard;
    do {
      randomCard = cards[Math.floor(Math.random() * cards.length)];
    } while (randomCard.name === selectedCard.name);
    setSelectedCard2(randomCard);
    performDeepTarotRequest(selectedCard, randomCard, null, question);
  };

  const retryDeepProcess = async () => {
    if (!selectedCard) return;
    if (isGuestMode) {
      await startGuestReading(readingType === 'reward_deep' ? 'free_daily' : readingType, null, question, selectedCard2);
      return;
    }
    if (!selectedCard2) return;
    setIsCasting2(true);
    setRequestStatus('processing_init');
    performDeepTarotRequest(selectedCard, selectedCard2, null);
  };

  // O2O 상태 업데이트 핸들러
  const handleStatusUpdate = useCallback(
    (data) => {
      if (!data) return;
      const statusCode = Number(data.status);
      if (statusCode === 2) {
        setRequestStatus('rejected');
        return;
      }
      if (statusCode === 1) {
        if (!data.ai_tarot_result) {
          setRequestStatus((c) => (c !== 'processing' && c !== 'approved' ? 'processing' : c));
        } else {
          try {
            const resObj = typeof data.ai_tarot_result === 'string' ? JSON.parse(data.ai_tarot_result) : data.ai_tarot_result;
            if (resObj.isError) {
              setRequestStatus('error');
            } else {
              setDeepResult(resObj);
              setReadingType('o2o_full');
              setRequestStatus('approved');
              if (sessionStorage.getItem('isFreePassSession') === 'true') {
                document.cookie = `freePassSessionTime=${Date.now()}; path=/; max-age=3600`;
              }
            }
          } catch {
            // ignore parse error
          }
        }
      }
    },
    []
  );

  // O2O 카운트다운 및 자동 승인 (게스트 모드에서는 미실행)
  useEffect(() => {
    if (isGuestMode) return;
    let timer;
    if (requestStatus === 'processing' && requestId) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (!isExtended) {
              setIsExtended(true);
              return 60;
            }
            setRequestStatus((curr) => (curr === 'approved' ? curr : 'error'));
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isGuestMode, requestStatus, requestId, isExtended]);

  useEffect(() => {
    if (isGuestMode) return;
    let pendingInterval;
    if (requestStatus === 'pending' && requestId && selectedCard && selectedCard2) {
      setPendingCountdown(10);
      pendingInterval = setInterval(() => {
        setPendingCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(pendingInterval);
            setRequestStatus('processing');
            supabase
              .from('tb_tarot_request')
              .update({ status: 1, approved_at: new Date().toISOString() })
              .eq('req_id', requestId)
              .then(() => {});
            const qText = (question || '').trim() || '오늘의 운세 알려줘';
            generateAIInterpretation(qText, selectedCard, selectedCard2, 'gemini', { readingType: 'o2o_full' })
              .then(async (aiResult) => {
                if (aiResult) {
                  await supabase
                    .from('tb_tarot_request')
                    .update({ ai_tarot_result: JSON.stringify(aiResult) })
                    .eq('req_id', requestId);
                }
              })
              .catch(() => {});
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(pendingInterval);
  }, [isGuestMode, requestStatus, requestId, selectedCard, selectedCard2, question]);

  // O2O 폴링
  useEffect(() => {
    if (isGuestMode || !requestId || (requestStatus !== 'pending' && requestStatus !== 'processing')) return;
    const poll = setInterval(async () => {
      const { data } = await supabase
        .from('tb_tarot_request')
        .select('status, ai_tarot_result')
        .eq('req_id', requestId)
        .single();
      if (data) handleStatusUpdate(data);
    }, 5000);
    return () => clearInterval(poll);
  }, [isGuestMode, requestId, requestStatus, handleStatusUpdate]);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      (requestStatus === 'processing' ||
        requestStatus === 'processing_init' ||
        requestStatus === 'pending' ||
        requestStatus === 'approved') &&
      window.scrollY > 0
    ) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (requestStatus === 'approved') {
      const t1 = setTimeout(() => setIsResultCard1Flipped(true), 600);
      const t2 = setTimeout(() => setIsResultCard2Flipped(true), 1200);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [requestStatus]);

  const manualCheckStatus = async () => {
    if (!requestId) return;
    const { data } = await supabase
      .from('tb_tarot_request')
      .select('status, ai_tarot_result, req_id')
      .eq('req_id', requestId)
      .single();
    if (data) handleStatusUpdate(data);
  };

  // 스폰서 / 공유 보상 토큰 발급 완료 후 실행 (무료 리딩 결과 + 후속 질문 완료 단계에서만 진입)
  const handleUnlockWithToken = async (grantToken) => {
    if (!selectedCard) return;
    const qToUse =
      (pendingUpgradeQuestion || question || '').trim() ||
      '오늘의 운세와 앞으로의 흐름을 더 깊이 알려주세요.';
    setIsGateOpen(false);
    setPendingUpgradeQuestion('');
    await startGuestReading('reward_deep', grantToken, qToUse, selectedCard2);
  };

  const renderDrawOrResult = () => {
    if (
      requestStatus === 'pending' ||
      isCasting2 ||
      requestStatus === 'processing_init' ||
      requestStatus === 'error' ||
      requestStatus === 'processing'
    ) {
      return (
        <OracleWaitingRoom
          requestStatus={requestStatus}
          isCasting2={isCasting2}
          waitNumber={waitNumber}
          requestId={requestId}
          retryDeepProcess={retryDeepProcess}
          setRequestStatus={setRequestStatus}
          setSelectedCard={setSelectedCard}
          setSelectedCard2={setSelectedCard2}
          countdown={countdown}
          isExtended={isExtended}
          pendingCountdown={pendingCountdown}
          selectedCard={selectedCard}
          selectedCard2={selectedCard2}
          backImage={backImage}
          manualCheckStatus={manualCheckStatus}
          onResetConsultation={() => handleStartNewConsultation(false)}
        />
      );
    }

    if (requestStatus === 'approved' && deepResult) {
      return (
        <TarotResultReport
          selectedCard={selectedCard}
          selectedCard2={selectedCard2}
          deepResult={deepResult}
          isResultCard1Flipped={isResultCard1Flipped}
          isResultCard2Flipped={isResultCard2Flipped}
          backImage={backImage}
          handleStartNew={() => handleStartNewConsultation(true)}
          isGuestMode={isGuestMode}
          readingType={readingType}
          guestDeviceId={guestDeviceId}
          onLogEvent={logFunnelEvent}
          onRequestDeepUpgrade={(fq) => {
            const trimmed = (fq || '').trim();
            if (!trimmed) return;
            setPendingUpgradeQuestion(trimmed);
            setGateMode('deep_upgrade');
            setIsGateOpen(true);
            logFunnelEvent('gate_opened', { trigger: 'result_deep_upgrade' });
          }}
          onOpenVipPdfModal={() => {
            setGateMode('vip_pdf');
            setIsGateOpen(true);
          }}
        />
      );
    }

    return (
      <OracleDrawSection
        selectedCard={selectedCard}
        firstCardFlipped={firstCardFlipped}
        setFirstCardFlipped={setFirstCardFlipped}
        backImage={backImage}
        question={question}
        setQuestion={setQuestion}
        startDeepProcess={startDeepProcess}
        isCasting={isCasting}
        shuffleAndDraw={shuffleAndDraw}
        isDataLoading={isDataLoading}
        isGuestMode={isGuestMode}
        freeRemaining={freeRemaining}
        presetCategory={presetCategory}
        setPresetCategory={setPresetCategory}
      />
    );
  };

  // 카드 뽑기 이후 질문 선택·대기 구간에서는 하단 탐색 링크 및 보조 버튼이 시작 CTA와 시선 경쟁하지 않도록 집중 모드 적용
  const isInActiveReadingStep = Boolean(
    (route.page === 'home' || route.page === 'theme') &&
      ((selectedCard && requestStatus !== 'approved') ||
        requestStatus === 'pending' ||
        requestStatus === 'processing' ||
        requestStatus === 'processing_init' ||
        isCasting2)
  );

  // 해제 모달은 반드시 무료 리딩 결과 확인 이후(후속 질문 입력 완료 또는 VIP PDF 잠금 안내)에만 노출되도록 불변 가드 적용
  const canOpenGateModal = Boolean(
    isGateOpen &&
      selectedCard &&
      selectedCard2 &&
      requestStatus === 'approved' &&
      deepResult &&
      (gateMode === 'vip_pdf' ||
        (gateMode === 'deep_upgrade' && pendingUpgradeQuestion.trim().length > 0))
  );

  return (
    <div
      className={`min-h-screen w-full coffee-gradient-bg flex flex-col items-center ${
        isAdmin ? 'justify-start pt-6 overflow-y-auto' : 'justify-start py-3.5 sm:py-8 overflow-x-hidden'
      } px-4`}
    >
      <div className="max-w-[960px] w-full flex flex-col items-center gap-3.5 sm:gap-6 text-center relative mx-auto">
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-tech-blue/10 rounded-full blur-[80px] animate-pulse-subtle pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-tech-purple/10 rounded-full blur-[80px] animate-pulse-subtle pointer-events-none" />

        {/* 공통 상단 헤더 */}
        {!exchangeToken && !isAdmin && (entryMode === 'guest' || user) && (
          <header className="flex flex-col items-center gap-1 sm:gap-2 z-10 w-full">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleStartNewConsultation(false);
                setEntryMode('guest');
                navigate('/');
              }}
              className="flex items-center gap-2.5 sm:gap-3 group"
            >
              <div className="w-9 h-9 sm:w-12 sm:h-12 bg-coffee-dark rounded-full flex items-center justify-center border border-coffee-light/25 shadow-lg neon-shadow">
                <Moon className="text-coffee-light w-4 h-4 sm:w-6 sm:h-6" />
              </div>
              <span className="font-heading text-lg sm:text-2xl font-black tracking-tight text-white">
                DALBIT MARU <span className="text-tech-blue">TAROT</span>
              </span>
            </a>
            {route.page === 'home' && isGuestMode && !requestStatus && !selectedCard && (
              <h1 className="text-xs sm:text-base font-bold text-coffee-light/85 break-keep">
                로그인 없이 3초 만에 보는 무료 AI 타로 상담
              </h1>
            )}
          </header>
        )}

        <div className="w-full z-10 flex flex-col items-center mx-auto">
          {exchangeToken ? (
            <ExchangeVerifier token={exchangeToken} onComplete={() => setExchangeToken(null)} />
          ) : isAdmin ? (
            <BaristaDashboard onLogout={handleLogout} cards={cards} backImage={backImage} />
          ) : showO2OSelector ? (
            <div className="w-full flex flex-col items-center gap-4">
              <EntrySelector setEntryMode={(m) => { setEntryMode(m); setShowO2OSelector(false); }} />
              <button
                type="button"
                onClick={() => setShowO2OSelector(false)}
                className="text-xs font-bold text-white/60 hover:text-white underline underline-offset-4"
              >
                ← 무료 AI 타로로 돌아가기
              </button>
            </div>
          ) : (entryMode === 'delivery' || entryMode === 'instore') && !user ? (
            <div className="w-full flex flex-col items-center gap-4">
              <PhoneInputForm
                phonePart2={phonePart2}
                setPhonePart2={setPhonePart2}
                phonePart3={phonePart3}
                setPhonePart3={setPhonePart3}
                handleLogin={handleLogin}
                loading={loading}
                mode={entryMode}
              />
              <button
                type="button"
                onClick={() => setEntryMode('guest')}
                className="text-xs font-bold text-white/50 hover:text-white underline underline-offset-4"
              >
                로그인 없이 무료 체험으로 돌아가기
              </button>
            </div>
          ) : route.page === 'cards_index' ? (
            <CardIndexPage onNavigate={navigate} />
          ) : route.page === 'card_detail' ? (
            <CardDetailPage slug={route.slug} onNavigate={navigate} onDrawWithCard={handleDrawWithCard} />
          ) : route.page === 'theme' ? (
            <ThemeLandingPage
              theme={route.theme}
              onNavigate={navigate}
              isInActiveReadingStep={isInActiveReadingStep}
            >
              {renderDrawOrResult()}
            </ThemeLandingPage>
          ) : (
            <>
              {renderDrawOrResult()}
              {isGuestMode && !requestStatus && !isInActiveReadingStep && (
                <SeoFaqSection onNavigate={navigate} />
              )}
            </>
          )}
        </div>

        {/* 하단 O2O 보조 입장 버튼 (리딩 진행 구간에서는 시작 버튼과 시선 경쟁하지 않도록 숨김, 초기 탐색·결과 완료 화면에서는 보존) */}
        {!isAdmin && !exchangeToken && isGuestMode && !showO2OSelector && !isInActiveReadingStep && (
          <footer className="w-full max-w-[720px] pt-6 pb-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40 z-10">
            <span>© 2026 달빛마루(DALBIT MARU) · AI TAROT</span>
            <div className="flex items-center gap-4">
              <a
                href="/cards"
                onClick={(e) => { e.preventDefault(); navigate('/cards'); }}
                className="hover:text-white transition-colors"
              >
                78장 대백과
              </a>
              <button
                type="button"
                onClick={() => setShowO2OSelector(true)}
                className="inline-flex items-center gap-1 hover:text-coffee-light transition-colors"
              >
                <Ticket size={13} /> 매장·QR 쿠폰 입장
              </button>
            </div>
          </footer>
        )}
      </div>

      {/* 선택형 보상 광고 / 공유 해제 / VIP 예고 모달 */}
      {canOpenGateModal && (
        <UnlockGateModal
          key={gateMode}
          isOpen={true}
          mode={gateMode}
          deviceId={guestDeviceId}
          shareRemaining={shareRemaining}
          rewardRemaining={rewardRemaining}
          resetAtKst={resetAtKst}
          onClose={() => setIsGateOpen(false)}
          onUnlockWithToken={handleUnlockWithToken}
          onLogEvent={logFunnelEvent}
        />
      )}

      {/* 바리스타 이중 보안 PIN 모달 */}
      <AdminPinModal
        isOpen={isAdminPinModalOpen}
        onClose={() => setIsAdminPinModalOpen(false)}
        onSuccess={() => setIsAdmin(true)}
        adminPhone="01000009999"
      />
    </div>
  );
}

export default App;
