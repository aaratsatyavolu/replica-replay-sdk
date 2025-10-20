/**
 * @replica-replay/core - Session Replay SDK
 * 
 * Main entry point for the session replay package.
 * Provides framework-agnostic session recording functionality.
 */

/**
 * Load configuration from .replay-config.json
 * @returns {Promise<Object|null>}
 */
async function loadConfig() {
  if (typeof window === 'undefined') return null;
  
  try {
    const response = await fetch('/.replay-config.json');
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    console.warn('Could not load .replay-config.json:', error.message);
  }
  
  return null;
}

/**
 * Initialize session replay with optional configuration
 * @param {Object} [config] - Optional configuration object (overrides auto-loaded config)
 * @param {string} [config.projectKey] - Project key for identification
 * @param {string} [config.secretKey] - Secret key for authentication
 * @param {string} [config.serverUrl] - Server URL (defaults to production)
 * @returns {Promise<void>}
 */
export async function initSessionReplay(config = {}) {
  // Try to load configuration from .replay-config.json
  const loadedConfig = await loadConfig();
  
  // Merge loaded config with passed config (passed config takes precedence)
  const finalConfig = {
    ...loadedConfig,
    ...config
  };
  
  // Validate final configuration
  if (!finalConfig.projectKey || typeof finalConfig.projectKey !== 'string') {
    throw new Error('projectKey is required. Run "npx replay-setup" to configure your credentials.');
  }
  
  if (!finalConfig.secretKey || typeof finalConfig.secretKey !== 'string') {
    throw new Error('secretKey is required. Run "npx replay-setup" to configure your credentials.');
  }
  
  // Set default server URL
  const serverUrl = finalConfig.serverUrl || 'https://rrweb-ingest-825071668012.us-central1.run.app';
  
  // Create and load the stealth script
  const script = document.createElement('script');
  script.src = `${serverUrl}/s/${finalConfig.projectKey}/${finalConfig.secretKey}/init.js`;
  script.async = true;
  script.defer = true;
  
  // Add error handling
  script.onerror = (error) => {
    console.error('Failed to load session replay script:', error);
  };
  
  script.onload = () => {
    console.log('✅ Session replay initialized successfully');
  };
  
  // Append to head
  document.head.appendChild(script);
  
  return Promise.resolve();
}


/**
 * Vue plugin for session replay
 */
export const SessionReplayPlugin = {
  async install(app, config = {}) {
    // Initialize session replay when plugin is installed
    try {
      await initSessionReplay(config);
      app.config.globalProperties.$replay = {
        initialized: true,
        config
      };
    } catch (error) {
      console.error('Failed to initialize session replay plugin:', error);
      app.config.globalProperties.$replay = {
        initialized: false,
        error: error.message
      };
    }
  }
};

/**
 * Check if session replay is available in the current environment
 * @returns {boolean}
 */
export function isSessionReplayAvailable() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/**
 * Get the current session replay configuration
 * @returns {Object|null}
 */
export function getSessionReplayConfig() {
  try {
    const configScript = document.querySelector('script[src*="/s/"]');
    if (configScript && configScript.src) {
      const url = new URL(configScript.src);
      const pathParts = url.pathname.split('/');
      const projectKey = pathParts[2];
      const secretKey = pathParts[3];
      
      return {
        projectKey,
        secretKey,
        serverUrl: url.origin
      };
    }
  } catch (error) {
    console.warn('Could not extract session replay config:', error);
  }
  
  return null;
}

// Default export for convenience
export default {
  initSessionReplay,
  SessionReplayPlugin,
  isSessionReplayAvailable,
  getSessionReplayConfig
};
