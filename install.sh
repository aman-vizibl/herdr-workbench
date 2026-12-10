#!/bin/sh
# Installs the Workbench layout and its mods into Herdr's config folder.
# Existing mods/layouts are never overwritten: rerun with --force to back them up and replace.
set -eu

HERE=$(cd "$(dirname "$0")" && pwd)
HOME_DIR=${HERDR_APP_HOME:-"$HOME/.config/herdr-app"}
FORCE=0
[ "${1:-}" = "--force" ] && FORCE=1

if [ ! -d "$HOME_DIR" ]; then
  echo "Herdr config folder not found at $HOME_DIR. Install Herdr and start it once first." >&2
  exit 1
fi

STAMP=$(date +%Y%m%d-%H%M%S)
install_item() {
  src=$1 dst=$2
  if [ -e "$dst" ]; then
    if [ "$FORCE" -ne 1 ]; then
      echo "skip   $dst (exists; use --force to replace)"
      return
    fi
    mv "$dst" "$dst.backup-$STAMP"
    echo "backup $dst.backup-$STAMP"
  fi
  cp -R "$src" "$dst"
  echo "add    $dst"
}

mkdir -p "$HOME_DIR/mods" "$HOME_DIR/layouts"
for mod in "$HERE"/mods/*/; do
  name=$(basename "$mod")
  install_item "$HERE/mods/$name" "$HOME_DIR/mods/$name"
done
install_item "$HERE/layouts/workbench.json" "$HOME_DIR/layouts/workbench.json"

python3 - "$HOME_DIR/keys.json" "$HERE/keys.json" <<'EOF'
import json, os, shutil, sys, time
target, extra = sys.argv[1:]
keys = json.load(open(target)) if os.path.exists(target) else {}
if os.path.exists(target):
    shutil.copy(target, f"{target}.backup-{time.strftime('%Y%m%d-%H%M%S')}")
skipped = []
for section, binds in json.load(open(extra)).items():
    current = keys.setdefault(section, {})
    for key, action in binds.items():
        if key in current and current[key] != action:
            skipped.append(f"{section}: {key} is already '{current[key]}' (wanted '{action}')")
        else:
            current[key] = action
with open(target, "w") as f:
    json.dump(keys, f, indent=2)
print("keys   merged into", target)
for line in skipped:
    print("keys   kept yours ->", line)
EOF

if command -v herdr-app >/dev/null 2>&1; then
  herdr-app do layout.switch --name workbench >/dev/null 2>&1 && echo "Switched to the Workbench layout." \
    || echo "Open Herdr and press Cmd+Shift+L (Ctrl+Shift+L) to pick the Workbench layout."
fi
