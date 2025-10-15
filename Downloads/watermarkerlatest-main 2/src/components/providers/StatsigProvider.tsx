import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { StatsigClient } from '@statsig/js-client';
import { StatsigSessionReplayPlugin } from '@statsig/session-replay';
import { StatsigAutoCapturePlugin } from '@statsig/web-analytics';

interface StatsigContextType {
  client: StatsigClient | null;
  isInitialized: boolean;
}

const StatsigContext = createContext<StatsigContextType>({
  client: null,
  isInitialized: false,
});

export const useStatsig = () => {
  const context = useContext(StatsigContext);
  if (!context) {
    throw new Error('useStatsig must be used within a StatsigProvider');
  }
  return context;
};

interface StatsigProviderProps {
  children: ReactNode;
}

export function StatsigProvider({ children }: StatsigProviderProps) {
  const [client, setClient] = useState<StatsigClient | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initializeStatsig = async () => {
      try {
        // Get client key from environment variable
        const clientKey = import.meta.env.VITE_STATSIG_CLIENT_KEY;
        
        console.log('Environment variables check:', {
          hasClientKey: !!clientKey,
          clientKeyLength: clientKey?.length || 0,
          allEnvVars: Object.keys(import.meta.env)
        });
        
        if (!clientKey) {
          console.warn('VITE_STATSIG_CLIENT_KEY not found in environment variables');
          console.log('Available env vars:', Object.keys(import.meta.env));
          return;
        }

        // Generate a unique user ID for this session
        const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        console.log('Initializing Statsig with:', {
          clientKey: clientKey.substring(0, 20) + '...',
          userId
        });

        const statsigClient = new StatsigClient(
          clientKey,
          { userID: userId },
          {
            plugins: [
              new StatsigSessionReplayPlugin(),
              new StatsigAutoCapturePlugin(),
            ],
          }
        );

        await statsigClient.initializeAsync();
        
        setClient(statsigClient);
        setIsInitialized(true);
        
        console.log('Statsig initialized successfully with user:', userId);
        
        // Log a test event to verify everything is working
        statsigClient.logEvent('statsig_initialized', 'test', {
          timestamp: new Date().toISOString(),
          userId
        });
        await statsigClient.flush();
        console.log('Test event logged to Statsig');
        
      } catch (error) {
        console.error('Failed to initialize Statsig:', error);
      }
    };

    initializeStatsig();

    // Cleanup function
    return () => {
      if (client) {
        client.shutdown();
      }
    };
  }, []);

  const value: StatsigContextType = {
    client,
    isInitialized,
  };

  return (
    <StatsigContext.Provider value={value}>
      {children}
    </StatsigContext.Provider>
  );
}
