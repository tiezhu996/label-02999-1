#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
VERSION_FILE="$ROOT_DIR/version.json"
HISTORY_FILE="$ROOT_DIR/version-history.json"
SERVICES=("backend" "frontend-admin" "frontend-user")

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*"; exit 1; }

require_python3() {
  if ! command -v python3 &>/dev/null; then
    error "python3 is required"
  fi
}

bump_version() {
  local current="$1"
  local part="$2"
  local major minor patch
  IFS='.' read -r major minor patch <<< "$current"
  case "$part" in
    major) major=$((major + 1)); minor=0; patch=0 ;;
    minor) minor=$((minor + 1)); patch=0 ;;
    patch) patch=$((patch + 1)) ;;
    *)     error "Unknown bump type: $part. Use major|minor|patch" ;;
  esac
  echo "${major}.${minor}.${patch}"
}

validate_semver() {
  local v="$1"
  if [[ ! "$v" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    error "Invalid semver: $v"
  fi
}

current_version() {
  require_python3
  python3 -c "import json,sys; print(json.load(sys.stdin)['version'])" < "$VERSION_FILE"
}

set_version_json() {
  local new_ver="$1"
  python3 -c "
import json
with open('$VERSION_FILE','r') as f: data=json.load(f)
data['version']='$new_ver'
with open('$VERSION_FILE','w') as f: json.dump(data,f,indent=2); f.write('\n')
"
}

set_package_version() {
  local pkg_dir="$1"
  local new_ver="$2"
  local pkg_file="$ROOT_DIR/$pkg_dir/package.json"
  if [[ ! -f "$pkg_file" ]]; then
    warn "package.json not found: $pkg_file, skipping"
    return
  fi
  python3 -c "
import json
with open('$pkg_file','r') as f: data=json.load(f)
data['version']='$new_ver'
with open('$pkg_file','w') as f: json.dump(data,f,indent=2); f.write('\n')
"
  info "  $pkg_dir/package.json -> $new_ver"
}

update_docker_compose() {
  local new_ver="$1"
  local compose_file="$ROOT_DIR/docker-compose.yml"
  python3 -c "
import re
with open('$compose_file','r') as f: content=f.read()
for svc in ['backend','frontend-admin','frontend-user']:
    pattern = r'( +image:\s+product-' + svc.replace('-','[-]') + r':)\S+'
    content = re.sub(pattern, lambda m: m.group(1) + '$new_ver', content)
with open('$compose_file','w') as f: f.write(content)
"
  info "  docker-compose.yml image tags -> $new_ver"
}

append_history() {
  local new_ver="$1"
  local prev_ver="$2"
  local date_str
  date_str=$(date '+%Y-%m-%dT%H:%M:%S')
  python3 -c "
import json
with open('$HISTORY_FILE','r') as f: data=json.load(f)
data['current']='$new_ver'
data['releases'].insert(0, {
    'version': '$new_ver',
    'previous': '$prev_ver',
    'date': '$date_str',
    'services': ['backend', 'frontend-admin', 'frontend-user']
})
with open('$HISTORY_FILE','w') as f: json.dump(data,f,indent=2); f.write('\n')
"
  info "  version-history.json recorded v$new_ver"
}

sync_all_versions() {
  local target_ver="$1"
  info "Syncing all version references to $target_ver ..."
  set_version_json "$target_ver"
  info "  version.json -> $target_ver"
  for svc in "${SERVICES[@]}"; do
    set_package_version "$svc" "$target_ver"
  done
  update_docker_compose "$target_ver"
}

do_release() {
  local new_ver="$1"
  local cur_ver
  cur_ver=$(current_version)
  if [[ "$new_ver" == "$cur_ver" ]]; then
    warn "Version $new_ver is already current, nothing to do"
    exit 0
  fi
  info "Release: $cur_ver -> $new_ver"
  sync_all_versions "$new_ver"
  append_history "$new_ver" "$cur_ver"
  info ""
  info "========================================="
  info " Release v$new_ver complete!"
  info "========================================="
  info ""
  info " Build & deploy:"
  info "   APP_VERSION=$new_ver docker compose build"
  info "   APP_VERSION=$new_ver docker compose up -d"
  info ""
  info " Rollback:"
  info "   $0 rollback"
}

do_rollback() {
  local target_ver="$1"
  local cur_ver
  cur_ver=$(current_version)
  if [[ -z "$target_ver" ]]; then
    target_ver=$(python3 -c "
import json
with open('$HISTORY_FILE','r') as f: data=json.load(f)
if not data['releases']:
    print('')
else:
    print(data['releases'][0].get('previous',''))
")
    if [[ -z "$target_ver" ]]; then
      error "No previous version found in history"
    fi
  fi
  if [[ "$target_ver" == "$cur_ver" ]]; then
    warn "Version $target_ver is already current, nothing to do"
    exit 0
  fi
  validate_semver "$target_ver"
  local found
  found=$(python3 -c "
import json
with open('$HISTORY_FILE','r') as f: data=json.load(f)
versions = {r['version'] for r in data['releases']}
versions.add(data.get('current',''))
for r in data['releases']:
    prev = r.get('previous','')
    if prev:
        versions.add(prev)
if '$target_ver' in versions:
    print('yes')
else:
    print('no')
")
  if [[ "$found" != "yes" ]]; then
    error "Version $target_ver not found in release history"
  fi
  info "Rollback: $cur_ver -> $target_ver"
  sync_all_versions "$target_ver"
  append_history "$target_ver" "$cur_ver"
  info ""
  info "========================================="
  info " Rollback to v$target_ver complete!"
  info "========================================="
  info ""
  info " Rebuild & deploy:"
  info "   APP_VERSION=$target_ver docker compose build"
  info "   APP_VERSION=$target_ver docker compose up -d"
}

do_history() {
  python3 -c "
import json
with open('$HISTORY_FILE','r') as f: data=json.load(f)
print(f\"Current: v{data['current']}\")
print()
if not data['releases']:
    print('No releases recorded yet.')
else:
    for r in data['releases']:
        arrow = '<-' if r.get('previous') else ''
        print(f\"  v{r['version']}  {r['date']}  (from v{r.get('previous','-')})\")
"
}

usage() {
  cat <<EOF
Usage: $(basename "$0") <command> [options]

Commands:
  patch               Bump patch version (1.0.0 -> 1.0.1)
  minor               Bump minor version (1.0.0 -> 1.1.0)
  major               Bump major version (1.0.0 -> 2.0.0)
  set <version>       Set an explicit version (e.g. set 2.1.0)
  rollback [version]  Rollback to previous version (or a specific one)
  current             Print current version
  history             Print release history

Options:
  -h, --help          Show this help

Examples:
  $(basename "$0") patch
  $(basename "$0") set 1.2.3
  $(basename "$0") rollback
  $(basename "$0") rollback 1.0.0
EOF
}

CMD=""
EXPLICIT_VER=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    patch|minor|major) CMD="$1"; shift ;;
    set)               CMD="set"; shift; EXPLICIT_VER="${1:-}"; [[ $# -gt 0 ]] && shift ;;
    rollback)          CMD="rollback"; shift; EXPLICIT_VER="${1:-}"; [[ $# -gt 0 ]] && shift ;;
    current)           CMD="current"; shift ;;
    history)           CMD="history"; shift ;;
    -h|--help)         usage; exit 0 ;;
    *)                 error "Unknown argument: $1" ;;
  esac
done

if [[ -z "$CMD" ]]; then
  usage; exit 1
fi

case "$CMD" in
  current)
    current_version
    ;;
  history)
    do_history
    ;;
  set)
    if [[ -z "$EXPLICIT_VER" ]]; then
      error "Version required: set <version>"
    fi
    validate_semver "$EXPLICIT_VER"
    do_release "$EXPLICIT_VER"
    ;;
  rollback)
    do_rollback "$EXPLICIT_VER"
    ;;
  patch|minor|major)
    CUR_VER=$(current_version)
    NEW_VER=$(bump_version "$CUR_VER" "$CMD")
    do_release "$NEW_VER"
    ;;
esac
