# @replica-replay/core

Session replay and user behavior analytics for web applications.

## Installation

Install the package directly from Git:

```bash
npm install git+https://github.com/aaratsatyavolu/replica-replay-sdk.git
```

## Quick Start

### 1. Run the setup wizard

```bash
npx replay-setup
```

The setup wizard will guide you through:
- Entering your project key and secret key
- Selecting your framework (React, Vue, Next.js, or Vanilla JS)
- Generating integration code

### 2. Add the generated code to your application

The setup wizard will provide framework-specific integration code that you can copy and paste into your application.

## Framework Integration

### React

```javascript
import { useEffect } from 'react';
import { initSessionReplay } from '@replica-replay/core';

function App() {
  useEffect(() => {
    initSessionReplay({
      projectKey: 'your-project-key',
      secretKey: 'your-secret-key'
    });
  }, []);

  return <div>Your app content</div>;
}
```

### Vue.js

```javascript
import { createApp } from 'vue';
import { initSessionReplay } from '@replica-replay/core';
import App from './App.vue';

const app = createApp(App);

initSessionReplay({
  projectKey: 'your-project-key',
  secretKey: 'your-secret-key'
});

app.mount('#app');
```

### Next.js

```javascript
// pages/_app.js
import { useEffect } from 'react';
import { initSessionReplay } from '@replica-replay/core';

export default function App({ Component, pageProps }) {
  useEffect(() => {
    initSessionReplay({
      projectKey: 'your-project-key',
      secretKey: 'your-secret-key'
    });
  }, []);

  return <Component {...pageProps} />;
}
```

### Vanilla JavaScript

```html
<script type="module">
  import { initSessionReplay } from '@replica-replay/core';
  
  initSessionReplay({
    projectKey: 'your-project-key',
    secretKey: 'your-secret-key'
  });
</script>
```

## API Reference

### `initSessionReplay(config)`

Initialize session replay with the given configuration.

**Parameters:**
- `config.projectKey` (string, required): Your project key
- `config.secretKey` (string, required): Your secret key
- `config.serverUrl` (string, optional): Server URL (defaults to production)

**Example:**
```javascript
import { initSessionReplay } from '@replica-replay/core';

initSessionReplay({
  projectKey: 'your-project-key',
  secretKey: 'your-secret-key'
});
```

### `useSessionReplay(config)` (React Hook)

React hook for session replay integration.

**Parameters:**
- `config` (object): Same as `initSessionReplay`

**Returns:**
- `isInitialized` (boolean): Whether session replay is initialized
- `error` (string|null): Any initialization error

**Example:**
```javascript
import { useSessionReplay } from '@replica-replay/core';

function App() {
  const { isInitialized, error } = useSessionReplay({
    projectKey: 'your-project-key',
    secretKey: 'your-secret-key'
  });

  if (error) {
    console.error('Session replay error:', error);
  }

  return <div>Session replay: {isInitialized ? 'Active' : 'Inactive'}</div>;
}
```

### `SessionReplayPlugin` (Vue Plugin)

Vue plugin for session replay integration.

**Example:**
```javascript
import { createApp } from 'vue';
import { SessionReplayPlugin } from '@replica-replay/core';

const app = createApp(App);

app.use(SessionReplayPlugin, {
  projectKey: 'your-project-key',
  secretKey: 'your-secret-key'
});
```

## Configuration

### Environment Variables

For production deployments, you can use environment variables:

```bash
# React
REACT_APP_REPLAY_PROJECT_KEY=your-project-key
REACT_APP_REPLAY_SECRET_KEY=your-secret-key

# Next.js
NEXT_PUBLIC_REPLAY_PROJECT_KEY=your-project-key
NEXT_PUBLIC_REPLAY_SECRET_KEY=your-secret-key

# Vue (Vite)
VITE_REPLAY_PROJECT_KEY=your-project-key
VITE_REPLAY_SECRET_KEY=your-secret-key
```

### Conditional Loading

You can conditionally load session replay based on environment:

```javascript
// Only load in production
if (process.env.NODE_ENV === 'production') {
  initSessionReplay({
    projectKey: process.env.REACT_APP_REPLAY_PROJECT_KEY,
    secretKey: process.env.REACT_APP_REPLAY_SECRET_KEY
  });
}
```

## What Gets Recorded

Session replay automatically captures:

- **Page navigation** and URL changes
- **Mouse clicks** and touch interactions
- **Scrolling** behavior
- **Form inputs** and interactions
- **DOM changes** and mutations
- **Console errors** and warnings
- **Network requests** (optional)

## Data Privacy

- **No sensitive data** is recorded by default
- **Input masking** is applied to password fields
- **Custom masking** can be configured for sensitive elements
- **Data is encrypted** in transit and at rest
- **GDPR compliant** with opt-out capabilities

## Troubleshooting

### Common Issues

**Session replay not initializing:**
- Check that your project key and secret key are correct
- Ensure the script is loaded after the DOM is ready
- Check browser console for error messages

**No data appearing in dashboard:**
- Verify your keys are valid
- Check that your website is receiving traffic
- Ensure ad blockers aren't blocking the script

**Performance concerns:**
- Session replay is designed to be lightweight
- Recording only occurs on user interactions
- Data is batched and sent efficiently

### Debug Mode

Enable debug logging:

```javascript
initSessionReplay({
  projectKey: 'your-project-key',
  secretKey: 'your-secret-key',
  debug: true
});
```

## Migration from Script Tag

If you're currently using the script tag method:

```html
<!-- Old method -->
<script src="https://rrweb-ingest-825071668012.us-central1.run.app/s/002/0002/init.js"></script>
```

You can migrate to the npm package:

```bash
npm install git+https://github.com/aaratsatyavolu/replica-replay-sdk.git
npx replay-setup
```

The npm package provides the same functionality with better integration and framework support.

## Support

- **Documentation**: [GitHub Repository](https://github.com/aaratsatyavolu/replica-replay-sdk)
- **Issues**: [GitHub Issues](https://github.com/aaratsatyavolu/replica-replay-sdk/issues)
- **Email**: support@replica-replay.com

## License

MIT License - see [LICENSE](LICENSE) file for details.