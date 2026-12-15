const { getDefaultConfig } = require('expo/metro-config');
const fs = require('fs');
const path = require('path');

// Keep the drive letter Metro was launched with. fs.realpathSync would unwrap the
// X: subst onto C:\Users\rishi\Desktop\A4-app and hide the local thermal-printer module.
function resolveProjectRoot() {
  const substRoot = 'X:\\A4-app';
  const cwd = path.resolve(process.cwd());
  const fromCwd = path.basename(cwd).toLowerCase() === 'android' ? path.dirname(cwd) : cwd;
  const gradleHome = process.env.GRADLE_USER_HOME || '';
  const launchedFromSubst =
    cwd.toUpperCase().startsWith('X:\\') ||
    __dirname.toUpperCase().startsWith('X:\\') ||
    /^X:\\A4-app(\\|$)/i.test(gradleHome);

  if (launchedFromSubst && fs.existsSync(path.join(substRoot, 'package.json'))) {
    return substRoot;
  }
  if (fs.existsSync(path.join(fromCwd, 'package.json'))) {
    return fromCwd;
  }
  return path.resolve(__dirname);
}

const projectRoot = resolveProjectRoot();
const modulesDir = path.join(projectRoot, 'modules');
const thermalPrinter = path.join(modulesDir, 'thermal-printer');

const config = getDefaultConfig(projectRoot);

config.watchFolders = Array.from(new Set([...(config.watchFolders ?? []), modulesDir]));
config.resolver.unstable_enableSymlinks = true;
// The web app (A4 web/) has its own node_modules and build; keep Metro out of it.
config.resolver.blockList = [
  ...[].concat(config.resolver.blockList ?? []),
  new RegExp(`${path.join(projectRoot, 'A4 web').replace(/[\\/]/g, '[\\\\/]').replace(/[.*+?^${}()|]/g, '\\$&')}[\\\\/].*`),
];
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  'thermal-printer': thermalPrinter,
};

module.exports = config;
