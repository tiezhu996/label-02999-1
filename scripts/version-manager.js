const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT_DIR, 'version.json');
const HISTORY_FILE = path.join(ROOT_DIR, '.version-history.json');
const ENV_FILE = path.join(ROOT_DIR, '.env');
const SERVICES = ['backend', 'frontend-admin', 'frontend-user'];

function readJson(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function getCurrentVersion() {
  const data = readJson(VERSION_FILE);
  return data ? data.version : '0.0.0';
}

function bumpVersion(version, type) {
  const parts = version.split('.').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    throw new Error(`无效的版本号格式: ${version}`);
  }
  const [major, minor, patch] = parts;
  switch (type) {
    case 'major': return `${major + 1}.0.0`;
    case 'minor': return `${major}.${minor + 1}.0`;
    case 'patch': return `${major}.${minor}.${patch + 1}`;
    default: throw new Error(`未知的版本递增类型: ${type}`);
  }
}

function updateServiceVersion(serviceDir, version) {
  const pkgPath = path.join(ROOT_DIR, serviceDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    console.warn(`  跳过 ${serviceDir}: package.json 不存在`);
    return false;
  }
  const pkg = readJson(pkgPath);
  const oldVersion = pkg.version;
  pkg.version = version;
  writeJson(pkgPath, pkg);
  console.log(`  ${serviceDir}: ${oldVersion} -> ${version}`);
  return true;
}

function updateEnvFile(version) {
  let content = '';
  if (fs.existsSync(ENV_FILE)) {
    content = fs.readFileSync(ENV_FILE, 'utf8');
    const lines = content.split('\n');
    let found = false;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('APP_VERSION=')) {
        lines[i] = `APP_VERSION=${version}`;
        found = true;
        break;
      }
    }
    if (!found) {
      if (content && !content.endsWith('\n')) content += '\n';
      content += `APP_VERSION=${version}\n`;
    } else {
      content = lines.join('\n');
    }
  } else {
    content = `APP_VERSION=${version}\n`;
  }
  fs.writeFileSync(ENV_FILE, content, 'utf8');
  console.log('  .env 已同步 APP_VERSION');
}

function recordHistory(oldVersion, newVersion, note) {
  let history = readJson(HISTORY_FILE);
  if (!history) history = { records: [] };
  history.records.unshift({
    version: newVersion,
    previousVersion: oldVersion,
    timestamp: new Date().toISOString(),
    note: note || ''
  });
  if (history.records.length > 50) history.records = history.records.slice(0, 50);
  writeJson(HISTORY_FILE, history);
}

function setVersion(newVersion, note) {
  const oldVersion = getCurrentVersion();
  if (oldVersion === newVersion) {
    console.log(`版本号未变化: ${oldVersion}`);
    return;
  }

  let history = readJson(HISTORY_FILE);
  if (!history || !history.records || history.records.length === 0) {
    history = { records: [] };
    history.records.push({
      version: oldVersion,
      previousVersion: null,
      timestamp: new Date().toISOString(),
      note: '初始版本'
    });
    writeJson(HISTORY_FILE, history);
  }

  console.log(`设置版本: ${oldVersion} -> ${newVersion}`);

  const versionData = readJson(VERSION_FILE) || { version: '', name: '', services: SERVICES };
  versionData.version = newVersion;
  writeJson(VERSION_FILE, versionData);
  console.log('  version.json 已更新');

  for (const service of SERVICES) {
    updateServiceVersion(service, newVersion);
  }

  updateEnvFile(newVersion);
  recordHistory(oldVersion, newVersion, note);
  console.log(`\n版本设置完成！当前版本: ${newVersion}`);
}

function bump(type, note) {
  const current = getCurrentVersion();
  const newVersion = bumpVersion(current, type);
  setVersion(newVersion, note || `${type} 版本递增`);
}

function showStatus() {
  const version = getCurrentVersion();
  console.log('========== 版本状态 ==========');
  console.log(`当前统一版本: ${version}`);
  console.log('\n各服务版本:');
  for (const service of SERVICES) {
    const pkgPath = path.join(ROOT_DIR, service, 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = readJson(pkgPath);
      const match = pkg.version === version ? '✓' : '✗';
      console.log(`  ${match} ${service}: ${pkg.version}`);
    }
  }
  console.log('\n镜像标签:');
  for (const service of SERVICES) {
    const imageName = service === 'backend' ? 'product-backend' : `product-${service}`;
    console.log(`  ${imageName}:${version}`);
  }
  console.log('==============================');
}

function showHistory(limit) {
  const history = readJson(HISTORY_FILE);
  if (!history || !history.records || history.records.length === 0) {
    console.log('暂无版本历史记录');
    return;
  }
  const records = history.records.slice(0, limit || 10);
  console.log('========== 版本历史 ==========');
  records.forEach((r, i) => {
    const prev = r.previousVersion ? `由 v${r.previousVersion} 升级` : '初始版本';
    console.log(`${i + 1}. v${r.version}  (${prev})`);
    console.log(`   时间: ${r.timestamp}`);
    if (r.note) console.log(`   说明: ${r.note}`);
    console.log('');
  });
  console.log(`共 ${history.records.length} 条记录`);
  console.log('==============================');
}

function rollback(targetVersion) {
  const history = readJson(HISTORY_FILE);
  if (!history || !history.records || history.records.length === 0) {
    console.error('没有版本历史记录，无法回滚');
    process.exit(1);
  }

  let versionToRollback = targetVersion;
  if (!versionToRollback) {
    if (history.records.length < 2) {
      console.error('历史记录不足，无法回滚到上一个版本');
      process.exit(1);
    }
    versionToRollback = history.records[1].version;
    console.log(`回滚到上一个版本: v${versionToRollback}`);
  } else {
    const exists = history.records.some(r => r.version === versionToRollback);
    if (!exists) {
      console.error(`版本 v${versionToRollback} 不存在于历史记录中`);
      console.log('可用版本:');
      history.records.forEach(r => console.log(`  v${r.version}`));
      process.exit(1);
    }
  }

  const currentVersion = getCurrentVersion();
  console.log(`回滚: v${currentVersion} -> v${versionToRollback}`);

  const versionData = readJson(VERSION_FILE);
  versionData.version = versionToRollback;
  writeJson(VERSION_FILE, versionData);
  console.log('  version.json 已更新');

  for (const service of SERVICES) {
    updateServiceVersion(service, versionToRollback);
  }

  updateEnvFile(versionToRollback);
  recordHistory(currentVersion, versionToRollback, `回滚到 v${versionToRollback}`);
  console.log(`\n回滚完成！当前版本: v${versionToRollback}`);
}

function sync() {
  const version = getCurrentVersion();
  console.log(`同步版本 v${version} 到各服务...`);
  for (const service of SERVICES) {
    const pkgPath = path.join(ROOT_DIR, service, 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = readJson(pkgPath);
      if (pkg.version !== version) {
        pkg.version = version;
        writeJson(pkgPath, pkg);
        console.log(`  ${service}: 已同步为 ${version}`);
      } else {
        console.log(`  ${service}: 已是 ${version}，无需同步`);
      }
    }
  }
  updateEnvFile(version);
  console.log('同步完成');
}

function printUsage() {
  console.log(`
商品信息管理系统 - 统一版本管理工具

用法:
  node scripts/version-manager.js <command> [options]

命令:
  status              显示当前版本状态
  set <version>       设置指定版本号
  bump [type]         递增版本号 (patch/minor/major，默认 patch)
  history [n]         显示版本历史 (默认最近10条)
  rollback [version]  回滚到指定版本 (默认回滚到上一个版本)
  sync                将 version.json 的版本同步到各服务

示例:
  node scripts/version-manager.js status
  node scripts/version-manager.js set 1.2.0
  node scripts/version-manager.js bump minor
  node scripts/version-manager.js bump patch "修复登录bug"
  node scripts/version-manager.js history 5
  node scripts/version-manager.js rollback 1.0.0
  node scripts/version-manager.js rollback
`);
}

const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case 'status':
  case undefined:
    showStatus();
    break;
  case 'set':
    if (!args[1]) {
      console.error('请指定版本号，例如: set 1.2.0');
      process.exit(1);
    }
    setVersion(args[1], args.slice(2).join(' '));
    break;
  case 'bump':
    bump(args[1] || 'patch', args.slice(2).join(' '));
    break;
  case 'history':
    showHistory(args[1] ? parseInt(args[1], 10) : 10);
    break;
  case 'rollback':
    rollback(args[1]);
    break;
  case 'sync':
    sync();
    break;
  case '-h':
  case '--help':
  case 'help':
    printUsage();
    break;
  default:
    console.error(`未知命令: ${command}`);
    printUsage();
    process.exit(1);
}
