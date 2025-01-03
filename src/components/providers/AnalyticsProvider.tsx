import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { initPostHog, trackPageView } from '../../utils/analytics/posthog';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  useEffect(() => {
    // Initialize PostHog
    initPostHog();
  }, []);

  useEffect(() => {
    // Track page views
    trackPageView(location.pathname + location.search);
  }, [location]);

  return <>{children}</>;
}