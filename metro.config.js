const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Make Metro use "react-native", then "browser", then "main"
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];

// Explicit aliases – has higher priority than blockList
config.resolver.alias = {
  'ws': path.resolve(__dirname, 'src/shims/empty.js'),
  'stream': path.resolve(__dirname, 'src/shims/empty.js'),
  'buffer': path.resolve(__dirname, 'src/shims/buffer.js'),
  'crypto': path.resolve(__dirname, 'src/shims/empty.js'),
  'util': path.resolve(__dirname, 'src/shims/util.js'),
  'events': path.resolve(__dirname, 'src/shims/events.js'),
  'process': path.resolve(__dirname, 'src/shims/process.js'),
  'path': path.resolve(__dirname, 'src/shims/empty.js'),
  'fs': path.resolve(__dirname, 'src/shims/empty.js'),
  'os': path.resolve(__dirname, 'src/shims/empty.js'),
  'url': path.resolve(__dirname, 'src/shims/empty.js'),
  'querystring': path.resolve(__dirname, 'src/shims/empty.js'),
  'http': path.resolve(__dirname, 'src/shims/empty.js'),
  'https': path.resolve(__dirname, 'src/shims/empty.js'),
  'net': path.resolve(__dirname, 'src/shims/empty.js'),
  'tls': path.resolve(__dirname, 'src/shims/empty.js'),
  'zlib': path.resolve(__dirname, 'src/shims/empty.js'),
  'assert': path.resolve(__dirname, 'src/shims/empty.js'),
};

module.exports = config;
