import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';

const DEVICE_STORAGE_KEY = 'tarot_guest_device_id';
const REF_STORAGE_KEY = 'tarot_referrer_code';

function createDeviceId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return 'gt_' + crypto.randomUUID();
  }
  return 'gt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
}

export function getOrCreateGuestDeviceId() {
  if (typeof window === 'undefined') return 'gt_ssr';
  try {
    let existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (!existing || existing.length < 6) {
      existing = createDeviceId();
      localStorage.setItem(DEVICE_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return createDeviceId();
  }
}

export const useGuestSession = () => {
  const [guestDeviceId] = useState(() => getOrCreateGuestDeviceId());
  const [freeRemaining, setFreeRemaining] = useState(1);
  const [shareRemaining, setShareRemaining] = useState(2);
  const [rewardRemaining, setRewardRemaining] = useState(5);
  const [resetAtKst, setResetAtKst] = useState(null);
  const [dailyCapReached, setDailyCapReached] = useState(false);
  const [quotaLoading, setQuotaLoading] = useState(false);
  const [referrerCode, setReferrerCode] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref && ref !== guestDeviceId) {
        localStorage.setItem(REF_STORAGE_KEY, ref.slice(0, 64));
        setReferrerCode(ref.slice(0, 64));
      } else {
        const savedRef = localStorage.getItem(REF_STORAGE_KEY);
        if (savedRef) setReferrerCode(savedRef);
      }
    } catch {
      // ignore storage errors
    }
  }, [guestDeviceId]);

  const refreshQuota = useCallback(async () => {
    if (!guestDeviceId) return null;
    setQuotaLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('gemini-oracle', {
        body: { action: 'check_quota', deviceId: guestDeviceId },
      });
      if (!error && data) {
        if (typeof data.freeRemaining === 'number') setFreeRemaining(data.freeRemaining);
        if (typeof data.shareRemaining === 'number') setShareRemaining(data.shareRemaining);
        if (typeof data.rewardRemaining === 'number') setRewardRemaining(data.rewardRemaining);
        if (data.resetAtKst) setResetAtKst(data.resetAtKst);
        setDailyCapReached(Boolean(data.dailyCapReached));
        return data;
      }
    } catch (err) {
      console.warn('Quota check failed (non-fatal):', err);
    } finally {
      setQuotaLoading(false);
    }
    return null;
  }, [guestDeviceId]);

  const logFunnelEvent = useCallback(
    (eventName, metadata = {}, entryChannel = 'guest') => {
      try {
        const referrer = typeof document !== 'undefined' ? document.referrer || null : null;
        supabase
          .from('tb_tarot_funnel_events')
          .insert([
            {
              event_name: eventName,
              entry_channel: entryChannel,
              referrer: referrer ? referrer.slice(0, 300) : null,
              device_id: guestDeviceId,
              metadata: { ...metadata, ref: referrerCode || undefined },
            },
          ])
          .then(() => {})
          .catch(() => {});
      } catch {
        // never block UX for analytics
      }
    },
    [guestDeviceId, referrerCode]
  );

  useEffect(() => {
    refreshQuota();
  }, [refreshQuota]);

  return {
    guestDeviceId,
    freeRemaining,
    setFreeRemaining,
    shareRemaining,
    setShareRemaining,
    rewardRemaining,
    setRewardRemaining,
    resetAtKst,
    dailyCapReached,
    quotaLoading,
    referrerCode,
    refreshQuota,
    logFunnelEvent,
  };
};
