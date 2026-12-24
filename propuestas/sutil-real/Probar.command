#!/bin/zsh
cd "$(dirname "$0")" || exit 1
url=http://127.0.0.1:4186/
if curl -fsS "$url" | grep -q 'Chat real · Hornero Labs'; then
  open "$url"
  exit
fi
if ! command -v node >/dev/null; then
  source "$HOME/.nvm/nvm.sh"
fi
node servidor.cjs &
pid=$!
trap 'kill "$pid" 2>/dev/null' EXIT
for n in {1..40}; do
  if curl -fs "$url" | grep -q 'Chat real · Hornero Labs'; then
    open "$url"
    wait "$pid"
    exit
  fi
  sleep .25
done
echo "No se pudo iniciar el boceto."
