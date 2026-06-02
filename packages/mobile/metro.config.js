const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Find the project and workspace directories
const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

// Add workspace packages to Metro's watch folders so changes
// to the shared package trigger rebuilds
config.watchFolders = [
  ...(config.watchFolders || []),
  path.join(workspaceRoot, 'packages/shared'),
];

// Allow Metro to resolve modules from the workspace root
config.resolver = {
  ...config.resolver,
  nodeModulesPaths: [
    path.resolve(projectRoot, 'node_modules'),
    path.resolve(workspaceRoot, 'node_modules'),
  ],
  // Support importing .ts/.tsx files from workspace packages
  sourceExts: [...(config.resolver?.sourceExts || []), 'ts', 'tsx'],
};

module.exports = config;
