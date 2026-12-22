# PDFWITHLOVE video service on Oracle Cloud

The website on this branch posts supported YouTube, Instagram and Facebook links to `https://api.pdfwithlove.in`. Keep it off the production branch until the live checks below pass. Other video sources stay in the browser. There is no Render dependency.

## Provisioning

1. Use an eligible Oracle Cloud account in its home region. Check the **Always Free** allowance and existing usage before creating anything. Stop if capacity is unavailable, a paid upgrade is required or an estimate shows a charge. Trial credit alone does not establish ongoing free eligibility.
2. On a dedicated new VM choose Ubuntu 24.04, Ampere A1 Flex with 1 OCPU, 6 GB RAM and a 50 GB boot disk, subject to the account's remaining free allowances. Use a public subnet with an internet gateway and public IPv4. Keep the private SSH key private. Restrict SSH to an authorized administrator and permit incoming TCP 80 and 443 on this VM. Leave metadata protection enabled.
3. Paste the full raw contents of [cloud-init.sh](./cloud-init.sh) into **Initialization script** before launch. The script retrieves a fixed revision and verifies each service file. A fresh Ubuntu image with curl and the default systemd-resolved stub is expected. It installs packages, a dedicated system service and Caddy. Do not use on a shared web server.
4. In the DNS zone for pdfwithlove.in, check for existing records at `api`. If unused, add an A record named `api` pointing to the VM's public IPv4. Leave the apex, www, mail and GitHub Pages settings alone. Caddy handles HTTPS after DNS resolves.
5. Verify cloud-init completion, the public health check, TLS and a permitted public clip before publishing the website change. If the VM is retired, remove the matching DNS entry before releasing its IP address.

## Checks

On the VM, check service health and outbound network restrictions. The API uses a Unix socket. The Caddy proxy supplies the client IP used for throttling. Keep systemd IP filtering active so the service cannot reach private networks or instance metadata.

```sh
sudo cloud-init status --wait
sudo systemctl status pwl-video caddy --no-pager
sudo journalctl -u pwl-video -u caddy -n 40 --no-pager
curl -fsS https://api.pdfwithlove.in/health
curl -i -X OPTIONS -H 'Origin: https://pdfwithlove.in' https://api.pdfwithlove.in/api/extract
```

Expect an OK JSON response and a 204 preflight response with the PDFWITHLOVE origin. With a public clip you own, POST JSON containing only `url` to `/api/extract`. POST the same URL and a returned `format_id` to `/api/file`. Both requests require the same Origin and JSON content type. Confirm sound, picture, file type and temporary file cleanup. Check a direct WebM sample separately.

## Operating limits

The service adapts the MIT-licensed [Universal Video Downloader](https://github.com/manishmakwana94/universal-video-downloader/tree/68d1daf4a101715be68cab78e5cf8392a790b5ce) format and download flow. See the [license](../Universal-Video-Downloader.LICENSE). It deliberately omits the desktop queue, cookies, account settings and user-selected filesystem paths. It only handles unrestricted, authorized public clips with compatible HTTPS media tracks. Availability depends on each platform and may change.

Keep one Uvicorn worker. Two jobs can run at once. Per minute it admits up to 8 requests per client and 24 total. Origin validation helps browsers but is not authentication. Temporary files use bounded memory-backed storage. Extraction times out at 40 seconds and preparation at 150 seconds. The service limits output to 256 MiB per file and reserves up to 200 GiB of file responses per UTC day. Its persistent ledger stores the date and byte count only. This does not limit every network byte or guarantee free usage. Monitor provider usage, maintain packages and stop the service if needed with `sudo systemctl disable --now pwl-video`.

## Local tests

Use Linux, Python 3.12, FFmpeg and a dedicated environment with the requirements and httpx installed. From the repository root run `python -B tests/uvd_smoke.py`, `node --test tests/*.test.mjs` and `node scripts/refresh-assets.mjs --check`. Fixtures exercise the API, real yt-dlp file handling and FFmpeg merging without accessing third-party videos. Rebuild the initialization script with an updated immutable revision and checksums whenever the service files change.
