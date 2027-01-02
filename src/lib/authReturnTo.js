/**
 * Helpers for returning users to the route that opened authentication.
 */

export const AUTH_RETURN_TO_KEY = 'clover:auth-return-to';

const AUTH_ROUTES =
  /^\/(?:login|register|forgot-password|reset-password)(?:\/|[?#]|$)/;

export function authLocationToReturnTo(location) {
  if (!location?.pathname) return '/browse';
  const returnTo = `${location.pathname}${location.search ?? ''}${location.hash ?? ''}`;
  return normalizeAuthReturnTo(returnTo);
}

export function normalizeAuthReturnTo(value) {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    AUTH_ROUTES.test(value)
  ) {
    return '/browse';
  }
  return value;
}

export function saveAuthReturnTo(returnTo) {
  const safeReturnTo = normalizeAuthReturnTo(returnTo);
  try {
    globalThis.localStorage?.setItem(AUTH_RETURN_TO_KEY, safeReturnTo);
    globalThis.sessionStorage?.setItem(AUTH_RETURN_TO_KEY, safeReturnTo);
  } catch {
    // Authentication can still continue when storage is unavailable.
  }
  return safeReturnTo;
}

export function readAuthReturnTo() {
  try {
    const saved =
      globalThis.localStorage?.getItem(AUTH_RETURN_TO_KEY) ??
      globalThis.sessionStorage?.getItem(AUTH_RETURN_TO_KEY);
    return normalizeAuthReturnTo(saved);
  } catch {
    return '/browse';
  }
}

export function clearAuthReturnTo() {
  try {
    globalThis.localStorage?.removeItem(AUTH_RETURN_TO_KEY);
    globalThis.sessionStorage?.removeItem(AUTH_RETURN_TO_KEY);
  } catch {
    // Storage may be unavailable in privacy modes.
  }
}

export function authRedirectUrl(returnTo) {
  const safeReturnTo = normalizeAuthReturnTo(returnTo);
  const base = import.meta.env.BASE_URL;
  const baseUrl = `${window.location.origin}${base}`;
  return new URL(safeReturnTo.replace(/^\/+/, ''), baseUrl).toString();
}
