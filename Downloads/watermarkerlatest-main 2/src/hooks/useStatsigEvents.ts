import { useStatsig } from '../components/providers/StatsigProvider';

export function useStatsigEvents() {
  const { client, isInitialized } = useStatsig();

  const logEvent = async (eventName: string, value?: string, metadata?: Record<string, any>) => {
    console.log('useStatsigEvents.logEvent called:', {
      eventName,
      value,
      metadata,
      hasClient: !!client,
      isInitialized
    });

    if (!client || !isInitialized) {
      console.warn('Statsig not initialized, event not logged:', eventName);
      return;
    }

    try {
      client.logEvent(eventName, value, metadata);
      console.log('Event logged to Statsig:', eventName);
      // Flush immediately for important events to ensure they're sent
      await client.flush();
      console.log('Statsig events flushed');
    } catch (error) {
      console.error('Failed to log Statsig event:', error);
    }
  };

  const logPageView = async (pageName: string, metadata?: Record<string, any>) => {
    await logEvent('page_view', pageName, metadata);
  };

  const logUserAction = async (action: string, metadata?: Record<string, any>) => {
    await logEvent('user_action', action, metadata);
  };

  return {
    logEvent,
    logPageView,
    logUserAction,
    isReady: isInitialized,
  };
}
