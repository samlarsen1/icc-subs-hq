#!/usr/bin/env bash
# Rebuilds stills/ and video/subs-demo.mp4 from the HTML mockups.
# Needs: node with the playwright package and its Chromium, and uv (for numpy and ffmpeg).
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"

node "$here/record.mjs" --stills "$here/../stills"
node "$here/record.mjs" "$work/frames" 30
uv run -q --with numpy python "$here/soundtrack.py" "$work/frames/timeline.json" "$work/soundtrack.wav"
ffmpeg="$(uv run -q --with imageio-ffmpeg python -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')"
mkdir -p "$here/../video"
"$ffmpeg" -y -loglevel error -framerate 30 -i "$work/frames/f%05d.jpg" -i "$work/soundtrack.wav" \
  -vf "scale=in_range=full:out_range=tv,format=yuv420p" -color_range tv \
  -c:v libx264 -preset slow -crf 20 -movflags +faststart -c:a aac -b:a 160k -shortest \
  "$here/../video/subs-demo.mp4"
echo "wrote video/subs-demo.mp4"
