// QR rules shared by the public link, the admin API and the admin page.
export const QR_LINK_BASE = 'https://iamnamang.in/qr/';
export const QR_LINK_MAX_LENGTH = 26;
export const NO_CODE = 'none';
export const FALLBACK_DESTINATION = '/store';

// Where a code goes when the database can't answer. Codes not listed use FALLBACK_DESTINATION.
export const OFFLINE_DESTINATIONS = { s1: '/free-skill' };

const CODE_PATTERN = /^[a-z0-9-]{1,20}$/;
const PLACEHOLDER_ORIGIN = 'https://site.invalid';

export function normalizeCode(rawCode) {
  const code = String(rawCode ?? '').toLowerCase();
  return CODE_PATTERN.test(code) ? code : NO_CODE;
}

/**
 * Returns a clean path on this site, or null if the destination could leave the site
 * or loop back into a QR link.
 */
export function parseDestination(rawDestination) {
  const destination = String(rawDestination ?? '').trim();
  // Browsers read "\" as "/" and drop control characters, so "/\evil.com" would leave the site.
  if (!/^\/(?!\/)[^\\\s\p{Cc}]*$/u.test(destination) || destination.length > 300) return null;

  let url;
  try {
    url = new URL(destination, PLACEHOLDER_ORIGIN);
  } catch {
    return null;
  }
  // "/.//evil.com" only turns into "//evil.com" once the path is resolved.
  if (url.origin !== PLACEHOLDER_ORIGIN || url.pathname.startsWith('//')) return null;
  if (/^\/qr(\/|$)/i.test(url.pathname)) return null;

  return `${url.pathname}${url.search}${url.hash}`;
}

export function buildRedirectPath(rawDestination, code) {
  const url = new URL(parseDestination(rawDestination) ?? FALLBACK_DESTINATION, PLACEHOLDER_ORIGIN);
  url.searchParams.set('utm_source', 'qr');
  url.searchParams.set('utm_medium', 'video');
  url.searchParams.set('utm_campaign', code);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function detectDevice(userAgent) {
  if (/iPhone|iPod/i.test(userAgent)) return 'iPhone';
  if (/Android/i.test(userAgent)) return 'Android';
  if (/iPad/i.test(userAgent)) return 'other';
  if (/Windows NT|Macintosh|X11|CrOS/i.test(userAgent)) return 'desktop';
  return 'other';
}

// Order matters: most browsers also claim to be Chrome or Safari.
const BROWSERS = [
  { name: 'Instagram', pattern: /Instagram/i },
  { name: 'Facebook', pattern: /FBAN|FBAV/i },
  { name: 'Google app', pattern: /GSA\//i },
  { name: 'Edge', pattern: /Edg(e|A|iOS)?\//i },
  { name: 'Opera', pattern: /OPR\/|Opera/i },
  { name: 'Samsung Internet', pattern: /SamsungBrowser/i },
  { name: 'Firefox', pattern: /Firefox|FxiOS/i },
  { name: 'Chrome', pattern: /Chrome|CriOS/i },
  { name: 'Safari', pattern: /Safari/i },
];

export function detectBrowser(userAgent) {
  return BROWSERS.find(({ pattern }) => pattern.test(userAgent))?.name ?? 'other';
}
