import posthog from 'posthog-js';

export function initPostHog() {
  posthog.init('phc_g6atyEJ4i8eCrw8Z4L4Lmpq9hjZ47zGDqdkgVeMY6LR', {
    api_host: 'https://us.i.posthog.com',
    person_profiles: 'identified_only',
    capture_pageview: false // We'll handle this manually
  });
}

export function trackPageView(url: string) {
  posthog.capture('$pageview', {
    $current_url: url
  });
}

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  posthog.capture(eventName, properties);
}