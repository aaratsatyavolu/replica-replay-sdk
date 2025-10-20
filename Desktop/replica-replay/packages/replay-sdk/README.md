# @replica-replay/core

**Zero-config session replay and user behavior analytics - no exposed credentials**

## 🚀 Quick Start

### 1. Install

```bash
npm install git+https://github.com/aaratsatyavolu/replica-replay-sdk.git
```

### 2. Setup (One-time)

```bash
npx replay-setup
```

Enter your Project Key and Secret Key when prompted. Your credentials will be stored securely in `.replay-config.json` (automatically gitignored).

### 3. Add to Your App

**React:**
```javascript
import { initSessionReplay } from '@replica-replay/core';
import { useEffect } from 'react';

export default function App() {
  useEffect(() => {
    initSessionReplay(); // No keys needed!
  }, []);
  
  return <div>Your app content</div>;
}
```

**Vue:**
```javascript
import { createApp } from 'vue';
import { SessionReplayPlugin } from '@replica-replay/core';
import App from './App.vue';

const app = createApp(App);
app.use(SessionReplayPlugin); // No keys needed!
app.mount('#app');
```

**Next.js:**
```javascript
// pages/_app.js
import { useEffect } from 'react';
import { initSessionReplay } from '@replica-replay/core';

export default function App({ Component, pageProps }) {
  useEffect(() => {
    initSessionReplay(); // No keys needed!
  }, []);

  return <Component {...pageProps} />;
}
```

**Vanilla JS:**
```html
<script type="module">
  import { initSessionReplay } from '@replica-replay/core';
  initSessionReplay(); // No keys needed!
</script>
```

## 🔒 Security Features

- ✅ **No exposed credentials** in client-side code
- ✅ **Automatic configuration loading** from secure local file
- ✅ **Gitignored config file** prevents accidental commits
- ✅ **Environment variable support** for production deployments
- ✅ **Backward compatibility** with existing script tag integrations

## 📁 Configuration File

The setup wizard creates `.replay-config.json` in your project root:

```json
{
  "projectKey": "your-project-key",
  "secretKey": "your-secret-key",
  "serverUrl": "https://rrweb-ingest-825071668012.us-central1.run.app",
  "framework": "react",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

This file is automatically added to `.gitignore` to keep your credentials secure.

## 🛠️ Advanced Configuration

### Environment Variables (Production)

For production deployments, you can use environment variables instead:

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

### Override Configuration

You can still pass configuration directly if needed:

```javascript
import { initSessionReplay } from '@replica-replay/core';

initSessionReplay({
  projectKey: 'override-key',
  secretKey: 'override-secret'
});
```

## 📊 What Gets Recorded

Session replay automatically captures:

- **Page navigation** and URL changes
- **Mouse clicks** and touch interactions  
- **Scrolling** behavior
- **Form inputs** and interactions
- **DOM changes** and mutations
- **Console errors** and warnings

## 🔧 Troubleshooting

### "projectKey is required" Error

Run the setup wizard to configure your credentials:

```bash
npx replay-setup
```

### Configuration Not Loading

1. Ensure `.replay-config.json` exists in your project root
2. Check that the file is accessible by your web server
3. Verify the file contains valid JSON

### No Data in Dashboard

1. Verify your Project Key and Secret Key are correct
2. Check browser console for error messages
3. Ensure ad blockers aren't blocking the script
4. Test with the [bypass methods](https://github.com/aaratsatyavolu/replica-replay/blob/main/ADBLOCKER_BYPASS_GUIDE.md)

## 🔄 Migration from Script Tag

If you're currently using the script tag method:

```html
<!-- Old method -->
<script src="https://rrweb-ingest-825071668012.us-central1.run.app/s/002/0002/init.js"></script>
```

Migrate to the npm package:

```bash
npm install git+https://github.com/aaratsatyavolu/replica-replay-sdk.git
npx replay-setup
```

The npm package provides the same functionality with better security and framework support.

## 📚 API Reference

### `initSessionReplay(config?)`

Initialize session replay with optional configuration.

**Parameters:**
- `config` (object, optional): Configuration object that overrides auto-loaded config
  - `projectKey` (string): Project key for identification
  - `secretKey` (string): Secret key for authentication  
  - `serverUrl` (string): Server URL (defaults to production)

**Example:**
```javascript
import { initSessionReplay } from '@replica-replay/core';

// Auto-load from .replay-config.json
initSessionReplay();

// Or override with custom config
initSessionReplay({
  projectKey: 'custom-key',
  secretKey: 'custom-secret'
});
```

### `SessionReplayPlugin` (Vue)

Vue plugin for session replay integration.

**Example:**
```javascript
import { createApp } from 'vue';
import { SessionReplayPlugin } from '@replica-replay/core';

const app = createApp(App);

// Auto-load from .replay-config.json
app.use(SessionReplayPlugin);

// Or with custom config
app.use(SessionReplayPlugin, {
  projectKey: 'custom-key',
  secretKey: 'custom-secret'
});
```

## 🆘 Support

- **Documentation**: [GitHub Repository](https://github.com/aaratsatyavolu/replica-replay-sdk)
- **Issues**: [GitHub Issues](https://github.com/aaratsatyavolu/replica-replay-sdk/issues)
- **Ad Blocker Bypass**: [Bypass Guide](https://github.com/aaratsatyavolu/replica-replay/blob/main/ADBLOCKER_BYPASS_GUIDE.md)

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.