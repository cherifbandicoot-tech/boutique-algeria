export const META_PIXEL_ID = '1667329445405996';

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackFbEvent(eventName: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  if (window.location.pathname.includes('/admin')) return;
  if (params) {
    window.fbq('track', eventName, params);
  } else {
    window.fbq('track', eventName);
  }
}