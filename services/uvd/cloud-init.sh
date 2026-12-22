#!/bin/bash
# OCI initialization script for a fresh Ubuntu 24.04 instance.
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cd "$dir"
base=https://raw.githubusercontent.com/asifakhatun6543-dot/paperdesk/f8e494c70207ab22518de1c95d3ee8dfb4508832/services/uvd
for file in worker.py bridge.py Caddyfile install.sh requirements.txt pwl-video.service; do
    curl -fsS --proto '=https' --retry 4 --max-time 45 "$base/$file" -o "$file"
done
sha256sum --check <<'HASHES'
d315f7b342346d06c7ac059a6c66c5576d8663f406c64f26214c7dbe9c82f13c  worker.py
faf97a46d322b0fc992cccd689b8c375e9131efa7fbeb564f13649f370b5ddb8  bridge.py
f3301f2cdc83def3386b29f53a224f13c9398a0fb742a46f7917b7b6d73f83f9  Caddyfile
cc0f5517c705dbdfbe58d816347633cc631c1020552f8c4f2917c0c595e3a36b  install.sh
030a7223aed1567126bff80a3ce098e05341acbbcb643b89678b861d7a472b32  requirements.txt
aa01c1c7675bbf3ba51d83557bec8e2ba1c75befee6141f66e352f73fc6b24cc  pwl-video.service
HASHES
bash install.sh
