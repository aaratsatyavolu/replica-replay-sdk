import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

// Initialize dataLayer
window.dataLayer = window.dataLayer || [];

// Initialize gtag
function gtag(...args: any[]) {
  window.dataLayer.push(arguments);
}

// Track page views
export function usePageTracking() {
  const location = useLocation();

  useEffect(() => {
    if (typeof window.gtag !== 'undefined') {
      window.gtag('config', 'G-X6S0T7DQQN', {
        page_path: location.pathname + location.search
      });
    }
  }, [location]);
}

// Helper function to track custom events
export function trackEvent(
  eventName: string,
  eventParams?: { [key: string]: any }
) {
  if (typeof window.gtag !== 'undefined') {
    window.gtag('event', eventName, eventParams);
  }
}