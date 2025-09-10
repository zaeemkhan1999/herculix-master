// Process polyfill for React Native
// Preserve the real React Native process.env but provide Node.js compatibility methods

// Get the real process from global scope if it exists
const realProcess = (typeof global !== 'undefined' && global.process) || (typeof process !== 'undefined' && process);

// Create a process object that preserves environment variables but adds Node.js compatibility
const processPolyfill = {
  env: realProcess && realProcess.env ? realProcess.env : {
    NODE_ENV: __DEV__ ? 'development' : 'production'
  },
  version: '16.0.0',
  versions: {
    node: '16.0.0'
  },
  platform: 'react-native',
  argv: [],
  cwd: () => '/',
  nextTick: (fn) => setTimeout(fn, 0),
  browser: true,
  __dirname: '/',
  __filename: 'index.js',
  pid: 1,
  title: 'react-native',
  stdout: { write: () => {} },
  stderr: { write: () => {} },
  stdin: { read: () => null }
};

module.exports = processPolyfill;
