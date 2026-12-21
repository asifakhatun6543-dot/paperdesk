FROM denoland/deno:bin AS deno
FROM python:3.12-slim
COPY --from=deno /deno /usr/local/bin/deno
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/* \
 && pip install --no-cache-dir 'yt-dlp[default]>=2026.12.12' gunicorn \
 && useradd --create-home media
WORKDIR /app
COPY dist/video_helper.py services/media_server.py services/uvd_source.py services/uvd_sources.py services/Universal-Video-Downloader.LICENSE ./
USER media
CMD ["sh","-c","exec gunicorn --bind 0.0.0.0:${PORT:-8080} --workers 1 --threads 4 --timeout 150 media_server:app"]
