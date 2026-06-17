#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT_DIR, '.version');
const HISTORY_FILE = path.join(ROOT_DIR, '.version-history.json');
const ENV_FILE = path.join(ROOT_DIR, '.env');
const ENV_EXAMPLE_FILE = path.join(ROOT_DIR, '.env.example');

const SERVICES = [
  { name: 'backend', dir: 'backend', imageName: 'product-backend' },
  { name: 'frontend-admin', dir: 'frontend-admin', imageName: 'product-frontend-admin' },
  { name: 'frontend-user', dir: 'frontend-user', imageName: 'product-frontend-user' }
];

function readVersion() {
  if (!fs.existsSync(VERSION_FILE)) {
    throw new Error('.version file not found. Please initialize the project first.');
  }
  return fs.readFileSync(VERSION_FILE, 'utf-8').trim();
}

function writeVersion(version) {
  fs.writeFileSync(VERSION_FILE, version + '\n', 'utf-8');
}

function readHistory() {
  if (!fs.existsSync(HISTORY_FILE)) {
    return [];
  }
  return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
}

function writeHistory(history) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2) + '\n', 'utf-8');
}

function readPackageJson(serviceDir) {
  const pkgPath = path.join(ROOT_DIR, serviceDir, 'package.json');
  return JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
}

function writePackageJson(serviceDir, pkg) {
  const pkgPath = path.join(ROOT_DIR, serviceDir, 'package.json');
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf-8');
}

function bumpVersion(version, type) {
  const parts = version.split('.').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    throw new Error(`Invalid version format: ${version}`);
  }

  switch (type) {
    case 'major':
      parts[0] += 1;
      parts[1] = 0;
      parts[2] = 0;
      break;
    case 'minor':
      parts[1] += 1;
      parts[2] = 0;
      break;
    case 'patch':
      parts[2] += 1;
      break;
    default:
      throw new Error(`Invalid bump type: ${type}. Use major, minor, or patch.`);
  }

  return parts.join('.');
}

function syncToPackages(version) {
  const serviceVersions = {};

  for (const service of SERVICES) {
    const pkg = readPackageJson(service.dir);
    pkg.version = version;
    writePackageJson(service.dir, pkg);
    serviceVersions[service.name] = version;
    console.log(`  ✓ ${service.name} -> v${version}`);
  }

  return serviceVersions;
}

function syncToEnv(version) {
  let envContent = '';

  if (fs.existsSync(ENV_FILE)) {
    envContent = fs.readFileSync(ENV_FILE, 'utf-8');
  }

  const versionLine = `APP_VERSION=${version}`;

  if (envContent.includes('APP_VERSION=')) {
    envContent = envContent.replace(/APP_VERSION=.*/g, versionLine);
  } else {
    if (envContent && !envContent.endsWith('\n')) {
      envContent += '\n';
    }
    envContent += versionLine + '\n';
  }

  fs.writeFileSync(ENV_FILE, envContent, 'utf-8');
  console.log(`  ✓ .env APP_VERSION=${version}`);
}

function syncToEnvExample(version) {
  let content = '';

  if (fs.existsSync(ENV_EXAMPLE_FILE)) {
    content = fs.readFileSync(ENV_EXAMPLE_FILE, 'utf-8');
  }

  const versionLine = `APP_VERSION=${version}`;

  if (content.includes('APP_VERSION=')) {
    content = content.replace(/APP_VERSION=.*/g, versionLine);
  } else {
    if (content && !content.endsWith('\n')) {
      content += '\n';
    }
    content += versionLine + '\n';
  }

  fs.writeFileSync(ENV_EXAMPLE_FILE, content, 'utf-8');
  console.log(`  ✓ .env.example APP_VERSION=${version}`);
}

function addHistoryEntry(version, note, serviceVersions) {
  const history = readHistory();

  const exists = history.some(h => h.version === version);
  if (exists) {
    console.log(`  ⚠ Version ${version} already exists in history, skipping history entry`);
    return;
  }

  history.push({
    version,
    timestamp: new Date().toISOString(),
    note: note || '',
    services: serviceVersions
  });

  writeHistory(history);
  console.log(`  ✓ history record added for v${version}`);
}

function printHistory() {
  const history = readHistory();

  if (history.length === 0) {
    console.log('No version history found.');
    return;
  }

  console.log('\n  版本历史\n  ' + '='.repeat(60));
  for (const entry of history) {
    const date = new Date(entry.timestamp).toLocaleString('zh-CN');
    console.log(`\n  v${entry.version}`);
    console.log(`    时间: ${date}`);
    if (entry.note) console.log(`    说明: ${entry.note}`);
    console.log(`    服务: backend@${entry.services.backend}, frontend-admin@${entry.services['frontend-admin']}, frontend-user@${entry.services['frontend-user']}`);
  }
  console.log('\n  ' + '='.repeat(60) + '\n');
}

function rollback(targetVersion) {
  const history = readHistory();
  const entry = history.find(h => h.version === targetVersion);

  if (!entry) {
    throw new Error(`Version ${targetVersion} not found in history.`);
  }

  writeVersion(targetVersion);
  console.log(`  ✓ .version -> v${targetVersion}`);

  for (const service of SERVICES) {
    const svcVersion = entry.services[service.name];
    if (svcVersion) {
      const pkg = readPackageJson(service.dir);
      pkg.version = svcVersion;
      writePackageJson(service.dir, pkg);
      console.log(`  ✓ ${service.name} -> v${svcVersion}`);
    }
  }

  syncToEnv(targetVersion);
  syncToEnvExample(targetVersion);
  console.log(`\n  ✅ 已回滚到 v${targetVersion}`);
}

function cmdVersion() {
  const version = readVersion();
  console.log(`\n  当前版本: v${version}\n`);
}

function cmdBump(type, note) {
  const currentVersion = readVersion();
  const newVersion = bumpVersion(currentVersion, type);

  console.log(`\n  升级版本: v${currentVersion} -> v${newVersion} (${type})\n`);

  writeVersion(newVersion);
  console.log(`  ✓ .version -> v${newVersion}`);

  const serviceVersions = syncToPackages(newVersion);
  syncToEnv(newVersion);
  syncToEnvExample(newVersion);
  addHistoryEntry(newVersion, note || `Bump ${type} version`, serviceVersions);

  console.log(`\n  ✅ 版本升级完成！当前版本: v${newVersion}\n`);
}

function cmdSync() {
  const version = readVersion();

  console.log(`\n  同步版本 v${version} 到所有服务...\n`);

  const serviceVersions = syncToPackages(version);
  syncToEnv(version);
  syncToEnvExample(version);

  console.log(`\n  ✅ 版本同步完成！\n`);
}

function cmdRollback(version) {
  if (!version) {
    console.log('\n  用法: node scripts/version-manager.js rollback <版本号>\n');
    console.log('  可用版本:');
    const history = readHistory();
    history.forEach(h => console.log(`    - v${h.version}${h.note ? ' (' + h.note + ')' : ''}`));
    console.log();
    return;
  }

  console.log(`\n  回滚到 v${version}...\n`);
  rollback(version);
}

function cmdHistory() {
  printHistory();
}

function printHelp() {
  console.log(`
  统一版本管理工具

  用法:
    node scripts/version-manager.js <command> [options]

  命令:
    version              显示当前版本
    bump <type>          升级版本 (type: major | minor | patch)
    sync                 同步当前版本到所有子项目和 docker-compose
    rollback <version>   回滚到指定历史版本
    history              查看版本历史
    help                 显示帮助信息

  示例:
    node scripts/version-manager.js version
    node scripts/version-manager.js bump patch
    node scripts/version-manager.js bump minor "新增用户模块"
    node scripts/version-manager.js sync
    node scripts/version-manager.js rollback 1.0.0
    node scripts/version-manager.js history
`);
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  try {
    switch (command) {
      case 'version':
      case '-v':
      case '--version':
        cmdVersion();
        break;

      case 'bump':
        if (!args[1]) {
          console.error('\n  ✗ 请指定升级类型: major | minor | patch\n');
          process.exit(1);
        }
        cmdBump(args[1], args[2]);
        break;

      case 'sync':
        cmdSync();
        break;

      case 'rollback':
        cmdRollback(args[1]);
        break;

      case 'history':
        cmdHistory();
        break;

      case 'help':
      case '-h':
      case '--help':
      default:
        printHelp();
        break;
    }
  } catch (error) {
    console.error(`\n  ✗ 错误: ${error.message}\n`);
    process.exit(1);
  }
}

main();
