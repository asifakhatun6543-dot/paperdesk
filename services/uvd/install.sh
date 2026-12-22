#!/bin/bash
# For a fresh, dedicated Ubuntu 24.04 OCI instance only.
set -euo pipefail
cd "$(dirname "$0")"
test "$(id -u)" = 0
. /etc/os-release
test "$ID-$VERSION_ID" = ubuntu-24.04
test ! -e /etc/caddy/Caddyfile || test -e /opt/pwl-video/pwl-installed
export DEBIAN_FRONTEND=noninteractive
apt-get -o Acquire::Retries=3 update
apt-get -o Acquire::Retries=3 install -y python3-venv ffmpeg caddy iptables
if ! id pwl-video >/dev/null 2>&1; then
    useradd --system --no-create-home --shell /usr/sbin/nologin pwl-video
fi
install -d -m 755 /opt/pwl-video
touch /opt/pwl-video/pwl-installed
python3 -m venv /opt/pwl-video/env
/opt/pwl-video/env/bin/pip install --no-cache-dir -r requirements.txt
/opt/pwl-video/env/bin/node --version
install -m 644 worker.py bridge.py /opt/pwl-video/
install -m 644 pwl-video.service /etc/systemd/system/
install -m 644 Caddyfile /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable pwl-video caddy
systemctl restart pwl-video
curl --fail --retry 10 --retry-all-errors --retry-delay 2 --unix-socket /run/pwl-video/http.sock http://localhost/health
systemctl restart caddy
# Preserve the Oracle image's existing instance-service and SSH rules.
for port in 80 443; do
    iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null ||
        iptables -I INPUT -p tcp --dport "$port" -j ACCEPT
done
if command -v netfilter-persistent >/dev/null; then
    netfilter-persistent save
else
    cat >/etc/systemd/system/pwl-web-ports.service <<'UNIT'
[Unit]
Description=Allow HTTP and HTTPS on the dedicated PDFWITHLOVE VM
After=network-online.target
[Service]
Type=oneshot
ExecStart=/bin/sh -c 'for port in 80 443; do /usr/sbin/iptables -C INPUT -p tcp --dport "$$port" -j ACCEPT 2>/dev/null || /usr/sbin/iptables -I INPUT -p tcp --dport "$$port" -j ACCEPT; done'
[Install]
WantedBy=multi-user.target
UNIT
    systemctl daemon-reload
    systemctl enable pwl-web-ports
fi
