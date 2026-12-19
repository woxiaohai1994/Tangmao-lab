#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
url=http://127.0.0.1:4190/
if curl -fsS --max-time 2 "$url" 2>/dev/null | cmp -s - voice/index.html; then
  open "$url"
  exit 0
fi
[[ -x node_modules/.bin/vite ]] || npm ci
echo "配音室仅在本机开放。退出请按 Control+C，不影响已打包的游戏。"
node voice/server.js &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for attempt in {1..40}; do
  if curl -fsS --max-time 1 "$url" 2>/dev/null | cmp -s - voice/index.html; then
    open "$url"
    wait "$server"
    exit
  fi
  kill -0 "$server" 2>/dev/null || break
  sleep .25
done
echo "配音室未启动，请检查本机 4190 端口。"
exit 1
