import { useEffect } from 'react';

const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://tarot.dalbitai.com').replace(/\/$/, '');

function upsertMeta(selector, attr, key, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const useSeoMeta = ({
  title = '달빛마루 AI 타로 | 로그인 없이 무료 1일 1회 AI 타로 리딩',
  description = '78장 라이더-웨이트 풀덱과 6,006가지 2카드 조합으로 오늘의 운세·연애운·재물운·직업운을 로그인 없이 즉시 무료로 확인하세요.',
  path = '/',
  image = '/og-image.png',
  noindex = false,
}) => {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const rawPath = path.startsWith('/') ? path : '/' + path;
    const cleanPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '') + '/';
    const canonicalUrl = `${SITE_URL}${cleanPath}`;
    const ogImageUrl = image.startsWith('http') ? image : `${SITE_URL}${image}`;

    document.title = title;
    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    upsertCanonical(canonicalUrl);

    upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', ogImageUrl);

    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImageUrl);
  }, [title, description, path, image, noindex]);
};
