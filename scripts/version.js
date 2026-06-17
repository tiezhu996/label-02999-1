#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT_DIR, 'version.json');
const HISTORY_FILE = path.join(ROOT_DIR, 'version-history.json');
const DOCKER_COMPOSE_FILE = path.join(ROOT_DIR, 'docker-compose.yml');

const SERVICES = ['backend', 'frontend-admin', 'frontend-user'];

const SERVICE_IMAGE_MAP = {
  'backend': 'product-backend',
  'frontend-admin': 'product-frontend-admin',
  'frontend-user': 'product-frontend-user'
};

function readJson(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

function getCurrentVersion() {
  const versionData = readJson(VERSION_FILE);
  return versionData ? versionData.currentVersion : '0.0.0';
}

function bumpVersion(version, type) {
  const parts = version.split('.').map(Number);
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
      throw new Error(`Unknown version bump type: ${type}`);
  }
  return parts.join('.');
}

function updatePackageVersion(serviceDir, version) {
  const pkgPath = path.join(ROOT_DIR, serviceDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    console.warn(`Warning: package.json not found for ${serviceDir}`);
    return;
  }
  const pkg = readJson(pkgPath);
  pkg.version = version;
  writeJson(pkgPath, pkg);
  console.log(`  Updated ${serviceDir}/package.json to v${version}`);
}

function updateDockerComposeVersion(version) {
  if (!fs.existsSync(DOCKER_COMPOSE_FILE)) {
    console.warn('Warning: docker-compose.yml not found');
    return;
  }

  let content = fs.readFileSync(DOCKER_COMPOSE_FILE, 'utf-8');

  SERVICES.forEach(service => {
    const imageName = SERVICE_IMAGE_MAP[service];
    const imageLine = `    image: ${imageName}:v${version}`;
    
    const buildSectionPattern = new RegExp(
      `(  ${service}:\\n)((?:    .*\\n)*?)(    build:\\n(?:      .*\\n)+)`,
      'm'
    );

    if (content.match(buildSectionPattern)) {
      content = content.replace(buildSectionPattern, (match, header, between, buildSection) => {
        if (between.includes('image:')) {
          const updatedBetween = between.replace(
            /    image:.*\n/,
            imageLine + '\n'
          );
          return header + updatedBetween + buildSection;
        } else {
          return header + imageLine + '\n' + between + buildSection;
        }
      });
    }
  });

  fs.writeFileSync(DOCKER_COMPOSE_FILE, content, 'utf-8');
  console.log(`  Updated docker-compose.yml with image tags v${version}`);
}

function recordVersionHistory(version, description = '') {
  const history = readJson(HISTORY_FILE) || { history: [] };
  const serviceVersions = {};
  SERVICES.forEach(service => {
    const pkgPath = path.join(ROOT_DIR, service, 'package.json');
    const pkg = readJson(pkgPath);
    serviceVersions[service] = pkg ? pkg.version : version;
  });

  history.history.unshift({
    version,
    timestamp: new Date().toISOString(),
    description: description || '版本更新',
    services: serviceVersions
  });

  if (history.history.length > 50) {
    history.history = history.history.slice(0, 50);
  }

  writeJson(HISTORY_FILE, history);
  console.log(`  Recorded version v${version} in history`);
}

function updateRootVersion(version) {
  const versionData = readJson(VERSION_FILE) || {
    currentVersion: '0.0.0',
    projectName: 'jupiter-product-system',
    services: SERVICES
  };
  versionData.currentVersion = version;
  writeJson(VERSION_FILE, versionData);
  console.log(`  Updated version.json to v${version}`);

  const rootPkgPath = path.join(ROOT_DIR, 'package.json');
  if (fs.existsSync(rootPkgPath)) {
    const rootPkg = readJson(rootPkgPath);
    rootPkg.version = version;
    writeJson(rootPkgPath, rootPkg);
    console.log(`  Updated root package.json to v${version}`);
  }
}

function showCurrentVersion() {
  const version = getCurrentVersion();
  console.log(`\n当前版本: v${version}\n`);
  console.log('各服务版本:');
  SERVICES.forEach(service => {
    const pkgPath = path.join(ROOT_DIR, service, 'package.json');
    const pkg = readJson(pkgPath);
    if (pkg) {
      console.log(`  ${service}: v${pkg.version}`);
    }
  });
  console.log('');
}

function showHistory(count = 10) {
  const history = readJson(HISTORY_FILE);
  if (!history || !history.history || history.history.length === 0) {
    console.log('暂无版本历史记录');
    return;
  }

  const recent = history.history.slice(0, count);
  console.log('\n版本历史:');
  console.log('-' .repeat(60));
  recent.forEach((record, index) => {
    const date = new Date(record.timestamp).toLocaleString('zh-CN');
    console.log(`${index + 1}. v${record.version}  -  ${date}`);
    console.log(`   说明: ${record.description}`);
  });
  console.log('-' .repeat(60));
  console.log(`共 ${history.history.length} 条记录\n`);
}

function release(type = 'patch', description = '') {
  const currentVersion = getCurrentVersion();
  const newVersion = bumpVersion(currentVersion, type);

  console.log(`\n发布新版本 v${currentVersion} → v${newVersion}`);
  console.log('=' .repeat(50));

  updateRootVersion(newVersion);

  SERVICES.forEach(service => {
    updatePackageVersion(service, newVersion);
  });

  updateDockerComposeVersion(newVersion);
  recordVersionHistory(newVersion, description);

  console.log('=' .repeat(50));
  console.log(`版本发布完成! 当前版本: v${newVersion}\n`);
}

function rollback(targetVersion) {
  const history = readJson(HISTORY_FILE);
  if (!history || !history.history || history.history.length === 0) {
    console.error('错误: 没有版本历史记录，无法回滚');
    process.exit(1);
  }

  const record = history.history.find(h => h.version === targetVersion);
  if (!record) {
    console.error(`错误: 找不到版本 v${targetVersion} 的历史记录`);
    console.log('可用版本:');
    history.history.forEach(h => console.log(`  v${h.version}`));
    process.exit(1);
  }

  console.log(`\n回滚到版本 v${targetVersion}`);
  console.log('=' .repeat(50));

  updateRootVersion(targetVersion);

  SERVICES.forEach(service => {
    const serviceVersion = record.services[service] || targetVersion;
    updatePackageVersion(service, serviceVersion);
  });

  updateDockerComposeVersion(targetVersion);

  console.log('=' .repeat(50));
  console.log(`回滚完成! 当前版本: v${targetVersion}\n`);
}

function sync() {
  const currentVersion = getCurrentVersion();
  console.log(`\n同步所有服务到 v${currentVersion}`);
  console.log('=' .repeat(50));

  updateRootVersion(currentVersion);

  SERVICES.forEach(service => {
    updatePackageVersion(service, currentVersion);
  });

  updateDockerComposeVersion(currentVersion);

  console.log('=' .repeat(50));
  console.log('版本同步完成!\n');
}

function printUsage() {
  console.log(`
用法: node scripts/version.js <命令> [选项]

命令:
  current              显示当前版本
  history [数量]       显示版本历史（默认显示最近10条）
  release [类型] [说明] 发布新版本
                       类型: patch (默认) | minor | major
  rollback <版本号>    回滚到指定版本
  sync                 将所有服务版本同步到 version.json 中的版本

示例:
  node scripts/version.js current
  node scripts/version.js history 20
  node scripts/version.js release patch "修复登录bug"
  node scripts/version.js release minor "新增商品收藏功能"
  node scripts/version.js rollback 1.0.0
  node scripts/version.js sync
`);
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'current':
      showCurrentVersion();
      break;
    case 'history':
      showHistory(parseInt(args[1]) || 10);
      break;
    case 'release':
      release(args[1] || 'patch', args.slice(2).join(' '));
      break;
    case 'rollback':
      if (!args[1]) {
        console.error('错误: 请指定要回滚的版本号');
        printUsage();
        process.exit(1);
      }
      rollback(args[1]);
      break;
    case 'sync':
      sync();
      break;
    case '--help':
    case '-h':
    default:
      printUsage();
      break;
  }
}

main();
