const { defineConfig } = require('cypress');

module.exports = defineConfig({
  viewportWidth: 1440,
  viewportHeight: 960,
  video: false,
  screenshotOnRunFailure: true,
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL || 'http://127.0.0.1:4273',
    specPattern: 'cypress/e2e/**/*.cy.cjs',
    supportFile: false,
    env: { apiUrl: process.env.CYPRESS_API_URL || 'http://127.0.0.1:3101/api' },
    setupNodeEvents(on) {
      on('before:browser:launch', (browser, options) => {
        if (browser.name === 'electron') {
          options.preferences.width = 1920;
          options.preferences.height = 1080;
        }
        return options;
      });
    },
  },
});
