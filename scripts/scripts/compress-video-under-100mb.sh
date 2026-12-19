#!/usr/bin/env bash

set -euo pipefail

TARGET_MB="${3:-95}"

usage() {
  local cmd
  cmd="${COMPRESS_VIDEO_CMD:-$(basename "$0")}"

  awk -v cmd="$cmd" '
    {
      gsub(/CMD/, cmd)
      print
    }
  ' <<'EOF'
Usage: CMD <input-video> [output-video] [target-mb]

Examples:
  CMD input.mov
  CMD input.mov output.mp4
  CMD input.mov output.mp4 95

Notes:
  - Requires ffmpeg and ffprobe.
  - Defaults to a 95 MB target to leave room under 100 MB.
EOF
}

if [ "$#" -lt 1 ] || [ "$#" -gt 3 ]; then
  usage
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  printf 'Error: ffmpeg is not installed or not on PATH.\n' >&2
  exit 1
fi

if ! command -v ffprobe >/dev/null 2>&1; then
  printf 'Error: ffprobe is not installed or not on PATH.\n' >&2
  exit 1
fi

INPUT="$1"

if [ ! -f "$INPUT" ]; then
  printf 'Error: input file not found: %s\n' "$INPUT" >&2
  exit 1
fi

if [ -n "${2:-}" ]; then
  OUTPUT="$2"
else
  INPUT_DIR="$(dirname "$INPUT")"
  INPUT_BASE="$(basename "$INPUT")"
  INPUT_NAME="${INPUT_BASE%.*}"
  OUTPUT="${INPUT_DIR}/${INPUT_NAME}-compressed.mp4"
fi

if [ -e "$OUTPUT" ]; then
  printf 'Error: output file already exists: %s\n' "$OUTPUT" >&2
  exit 1
fi

DURATION_RAW="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$INPUT")"

if [ -z "$DURATION_RAW" ] || [ "$DURATION_RAW" = "N/A" ]; then
  printf 'Error: could not read video duration from %s\n' "$INPUT" >&2
  exit 1
fi

DURATION_SECONDS="$(printf '%.0f\n' "$DURATION_RAW")"

if [ "$DURATION_SECONDS" -le 0 ]; then
  printf 'Error: invalid video duration: %s\n' "$DURATION_RAW" >&2
  exit 1
fi

# Leave some buffer for container overhead so the result stays below the requested limit.
TOTAL_KBITS=$((TARGET_MB * 8192 * 98 / 100))
TOTAL_BITRATE_KBPS=$((TOTAL_KBITS / DURATION_SECONDS))

if [ "$TOTAL_BITRATE_KBPS" -lt 48 ]; then
  printf 'Error: target size is too small for a %s second video.\n' "$DURATION_SECONDS" >&2
  exit 1
fi

AUDIO_BITRATE_KBPS=96

if [ "$TOTAL_BITRATE_KBPS" -lt 160 ]; then
  AUDIO_BITRATE_KBPS=64
fi

if [ "$TOTAL_BITRATE_KBPS" -lt 96 ]; then
  AUDIO_BITRATE_KBPS=32
fi

VIDEO_BITRATE_KBPS=$((TOTAL_BITRATE_KBPS - AUDIO_BITRATE_KBPS))

if [ "$VIDEO_BITRATE_KBPS" -lt 16 ]; then
  printf 'Error: computed video bitrate is too low (%sk). Try a larger target size.\n' "$VIDEO_BITRATE_KBPS" >&2
  exit 1
fi

PASS_LOG="${TMPDIR:-/tmp}/compress-video-$$"

cleanup() {
  rm -f "${PASS_LOG}"* 2>/dev/null || true
}

trap cleanup EXIT

printf 'Input: %s\n' "$INPUT"
printf 'Output: %s\n' "$OUTPUT"
printf 'Duration: %ss\n' "$DURATION_SECONDS"
printf 'Target size: %s MB\n' "$TARGET_MB"
printf 'Target video bitrate: %sk\n' "$VIDEO_BITRATE_KBPS"
printf 'Target audio bitrate: %sk\n' "$AUDIO_BITRATE_KBPS"

ffmpeg -y -i "$INPUT" \
  -c:v libx264 \
  -preset medium \
  -b:v "${VIDEO_BITRATE_KBPS}k" \
  -maxrate "${VIDEO_BITRATE_KBPS}k" \
  -bufsize "$((VIDEO_BITRATE_KBPS * 2))k" \
  -pass 1 \
  -passlogfile "$PASS_LOG" \
  -an \
  -f mp4 \
  /dev/null

ffmpeg -i "$INPUT" \
  -c:v libx264 \
  -preset medium \
  -b:v "${VIDEO_BITRATE_KBPS}k" \
  -maxrate "${VIDEO_BITRATE_KBPS}k" \
  -bufsize "$((VIDEO_BITRATE_KBPS * 2))k" \
  -pass 2 \
  -passlogfile "$PASS_LOG" \
  -c:a aac \
  -b:a "${AUDIO_BITRATE_KBPS}k" \
  -movflags +faststart \
  "$OUTPUT"

FILE_SIZE_BYTES="$(stat -f '%z' "$OUTPUT")"
FILE_SIZE_MB="$(awk "BEGIN { printf \"%.2f\", ${FILE_SIZE_BYTES} / 1024 / 1024 }")"

printf 'Created: %s (%s MB)\n' "$OUTPUT" "$FILE_SIZE_MB"
