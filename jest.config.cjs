module.exports = {
  coverageDirectory: '<rootDir>/coverage',
  coverageReporters: ['text', 'text-summary', 'html', 'lcov', 'json-summary'],
  collectCoverageFrom: [
    'frontend/src/**/*.{js,jsx}',
    '!frontend/src/main.jsx',
    '!frontend/src/tests/**',
    'backend/src/**/*.js',
    '!backend/src/server.js',
    '!backend/src/database/initialize.js',
  ],
  projects: [
    {
      displayName: 'frontend',
      testEnvironment: 'jsdom',
      extensionsToTreatAsEsm: ['.jsx'],
      testMatch: ['<rootDir>/frontend/src/tests/**/*.test.jsx', '<rootDir>/frontend/src/tests/**/*.test.js'],
      setupFilesAfterEnv: ['<rootDir>/frontend/src/tests/setup.cjs'],
      transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
      transformIgnorePatterns: ['/node_modules/(?!(axios|react-router|react-router-dom)/)'],
      moduleNameMapper: {
        '\\.(css|scss)$': '<rootDir>/frontend/src/tests/styleMock.cjs',
        '\\.(webp|png|svg|jpe?g)$': '<rootDir>/frontend/src/tests/assetMock.cjs',
      },
    },
    {
      displayName: 'backend',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/backend/**/*.test.js', '<rootDir>/backend/**/*.test.cjs'],
      transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
    },
  ],
};
