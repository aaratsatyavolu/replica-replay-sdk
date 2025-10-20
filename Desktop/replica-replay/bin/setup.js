#!/usr/bin/env node

const inquirer = require('inquirer');
const chalk = require('chalk');
const ora = require('ora');
const fs = require('fs');
const path = require('path');

async function setup() {
  console.log(chalk.blue.bold('\n🎬 Session Replay Setup\n'));
  
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'projectKey',
      message: 'Enter your Project Key:',
      validate: input => {
        if (!input || input.trim().length === 0) {
          return 'Project Key is required';
        }
        if (input.length < 2) {
          return 'Project Key should be at least 2 characters';
        }
        return true;
      }
    },
    {
      type: 'input',
      name: 'secretKey',
      message: 'Enter your Secret Key:',
      validate: input => {
        if (!input || input.trim().length === 0) {
          return 'Secret Key is required';
        }
        if (input.length < 2) {
          return 'Secret Key should be at least 2 characters';
        }
        return true;
      }
    },
    {
      type: 'list',
      name: 'framework',
      message: 'What framework are you using?',
      choices: [
        { name: 'React', value: 'react' },
        { name: 'Vue.js', value: 'vue' },
        { name: 'Next.js', value: 'nextjs' },
        { name: 'Vanilla JavaScript', value: 'vanilla' }
      ]
    },
    {
      type: 'confirm',
      name: 'autoInstall',
      message: 'Would you like to generate integration code?',
      default: true
    }
  ]);

  const spinner = ora('Setting up session replay...').start();
  
  try {
    // Generate configuration
    const config = {
      projectKey: answers.projectKey.trim(),
      secretKey: answers.secretKey.trim(),
      serverUrl: 'https://rrweb-ingest-825071668012.us-central1.run.app',
      framework: answers.framework,
      timestamp: new Date().toISOString()
    };

    // Create config file
    fs.writeFileSync('.replay-config.json', JSON.stringify(config, null, 2));
    
    spinner.succeed('Configuration saved!');
    
    if (answers.autoInstall) {
      // Generate integration code based on framework
      const template = generateTemplate(answers.framework, config);
      
      console.log(chalk.green('\n✅ Setup Complete!'));
      console.log(chalk.yellow('\n📋 Add this code to your application:\n'));
      console.log(chalk.cyan(template));
      
      console.log(chalk.gray('\n📚 Next Steps:'));
      console.log(chalk.gray('1. Copy the code above into your application'));
      console.log(chalk.gray('2. Test your integration by visiting your website'));
      console.log(chalk.gray('3. Check your dashboard for session data'));
      console.log(chalk.gray('4. Visit: https://rrweb-ingest-825071668012.us-central1.run.app/view/' + config.projectKey + '/[sessionId]'));
      
    } else {
      console.log(chalk.green('\n✅ Configuration saved!'));
      console.log(chalk.yellow('\n📋 To integrate session replay:'));
      console.log(chalk.gray('1. Import initSessionReplay from @replica-replay/core'));
      console.log(chalk.gray('2. Call initSessionReplay with your config'));
      console.log(chalk.gray('3. See README.md for framework-specific examples'));
    }
    
    console.log(chalk.blue('\n🎉 Session replay is ready to use!'));
    
  } catch (error) {
    spinner.fail('Setup failed: ' + error.message);
    console.error(chalk.red('\n❌ Error:'), error.message);
    process.exit(1);
  }
}

function generateTemplate(framework, config) {
  const templates = {
    react: `// Add to your main App.js or index.js
import { initSessionReplay } from '@replica-replay/core';
import { useEffect } from 'react';

export default function App() {
  useEffect(() => {
    initSessionReplay({
      projectKey: '${config.projectKey}',
      secretKey: '${config.secretKey}'
    });
  }, []);
  
  return (
    <div>
      {/* Your app content */}
    </div>
  );
}`,
    
    vue: `// Add to your main.js
import { createApp } from 'vue';
import { initSessionReplay } from '@replica-replay/core';
import App from './App.vue';

const app = createApp(App);

// Initialize session replay
initSessionReplay({
  projectKey: '${config.projectKey}',
  secretKey: '${config.secretKey}'
});

app.mount('#app');`,
    
    nextjs: `// Add to pages/_app.js
import { useEffect } from 'react';
import { initSessionReplay } from '@replica-replay/core';

export default function App({ Component, pageProps }) {
  useEffect(() => {
    initSessionReplay({
      projectKey: '${config.projectKey}',
      secretKey: '${config.secretKey}'
    });
  }, []);

  return <Component {...pageProps} />;
}`,
    
    vanilla: `<!-- Add to your HTML head -->
<script type="module">
  import { initSessionReplay } from '@replica-replay/core';
  
  initSessionReplay({
    projectKey: '${config.projectKey}',
    secretKey: '${config.secretKey}'
  });
</script>

<!-- Or as a regular script tag -->
<script>
  // Load the module first
  import('@replica-replay/core').then(({ initSessionReplay }) => {
    initSessionReplay({
      projectKey: '${config.projectKey}',
      secretKey: '${config.secretKey}'
    });
  });
</script>`
  };
  
  return templates[framework];
}

// Handle errors gracefully
process.on('uncaughtException', (error) => {
  console.error(chalk.red('\n❌ Unexpected error:'), error.message);
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  console.error(chalk.red('\n❌ Unexpected error:'), error.message);
  process.exit(1);
});

// Run setup if this file is executed directly
if (require.main === module) {
  setup();
}

module.exports = { setup };
