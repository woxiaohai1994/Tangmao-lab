#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
url=http://127.0.0.1:4188/
[[ -x node_modules/.bin/vite ]] || npm ci
[[ -f play/index.html ]] || npm run build:site
if ! curl -fsS --max-time 2 http://127.0.0.1:4190/ 2>/dev/null | cmp -s - voice/index.html; then
  node voice/server.js &
  studio=$!
  trap 'kill "$studio" 2>/dev/null || true' EXIT
fi
if curl -fsS --max-time 3 "$url" 2>/dev/null | cmp -s - play/index.html; then
  open "$url"
  if [[ -n "${studio:-}" ]]; then wait "$studio"; fi
  exit 0
fi
echo "爪爪岛和配音室仅在本机开放。保留此窗口即可继续玩，按 Control+C 停止服务。"
npm run preview -- --outDir play --port 4188 --strictPort --open
