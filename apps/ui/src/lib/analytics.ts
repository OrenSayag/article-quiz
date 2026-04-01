declare global {
  interface Window {
    umami?: {
      track: (event: string, data?: Record<string, string | number | boolean>) => void;
    };
  }
}

const UMAMI_URL = import.meta.env.VITE_UMAMI_URL as string | undefined;
const UMAMI_WEBSITE_ID = import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined;

let initialized = false;

export function initAnalytics() {
  if (initialized || !UMAMI_URL || !UMAMI_WEBSITE_ID) return;
  initialized = true;

  const script = document.createElement('script');
  script.defer = true;
  script.src = `${UMAMI_URL}/script.js`;
  script.dataset.websiteId = UMAMI_WEBSITE_ID;
  document.head.appendChild(script);
}

export function trackEvent(event: string, data?: Record<string, string | number | boolean>) {
  window.umami?.track(event, data);
}
