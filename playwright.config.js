// Tests de bout en bout (Webapp Testing) : npm test
const { defineConfig, devices } = require('@playwright/test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = 3210;
const MOCK = 3211;
const dataDir = path.join(os.tmpdir(), `ortho-tests-${process.pid}`);
const exe = process.env.PW_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

module.exports = defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'off', launchOptions: exe ? { executablePath: exe } : {} },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 } }, testIgnore: /mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile/ },
  ],
  webServer: [
    { command: `node tests/mock-groq.js ${MOCK}`, port: MOCK, reuseExistingServer: false },
    {
      command: 'node server.js',
      url: `http://localhost:${PORT}/`,
      timeout: 240_000,
      reuseExistingServer: false,
      env: {
        PORT: String(PORT), DATA_DIR: dataDir, NODE_ENV: 'test',
        GROQ_API_KEY: 'test-key', GROQ_API_BASE: `http://127.0.0.1:${MOCK}/v1`,
        // Anciens noms de modèles retirés par Groq : le serveur doit trouver seul un modèle disponible
        GROQ_MODEL: 'llama-3.3-70b-versatile', GROQ_FALLBACK_MODEL: 'llama-3.1-8b-instant',
        ADMIN_EMAIL: 'admin@exemple.fr', ADMIN_INITIAL_PASSWORD: 'motdepasse-test',
        CHAT_PER_IP_HOURLY: '1000',
        STATS_ALLOW_HEADLESS: '1',
      },
    },
  ],
});
