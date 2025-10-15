import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { initPostHog, trackPageView } from '../../utils/analytics/posthog';
import { useStatsigEvents } from '../../hooks/useStatsigEvents';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { logPageView, isReady } = useStatsigEvents();

  useEffect(() => {
    // Initialize PostHog
    initPostHog();
  }, []);

  useEffect(() => {
    // Track page views in both PostHog and Statsig
    const pageUrl = location.pathname + location.search;
    trackPageView(pageUrl);
    
    console.log('AnalyticsProvider - Page changed:', {
      pathname: location.pathname,
      search: location.search,
      isReady,
      pageUrl
    });
    
    // Track in Statsig when ready
    if (isReady) {
      console.log('Logging page view to Statsig:', location.pathname);
      logPageView(location.pathname, { 
        search: location.search,
        fullUrl: pageUrl 
      });
    } else {
      console.log('Statsig not ready yet, skipping page view log');
    }
  }, [location, isReady, logPageView]);

  return <>{children}</>;
}