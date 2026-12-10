#!/bin/sh
# Joins each hand-off film's frames (written by tests/e2e/look.spec.ts, "hand-off
# films", one numbered PNG each) into an mp4 beside them. ffmpeg is a dev tool,
# not a dependency, so the end-to-end run does not need it: run the film test,
# then this. 30 frames a second, the frames being every second step of the
# director (60 a second). Frame sizes are made even, which yuv420p needs.
#   npx playwright test look.spec.ts -g "hand-off films"
#   sh scripts/films.sh
set -eu
FFMPEG="${FFMPEG:-/opt/homebrew/bin/ffmpeg}"
cd "$(dirname "$0")/.."
count=0
for dir in test-results/look/film-*/; do
  [ -d "$dir" ] || continue
  name="${dir%/}"
  "$FFMPEG" -y -loglevel error -framerate 30 -i "$dir/%04d.png" \
    -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -pix_fmt yuv420p "$name.mp4"
  echo "$name.mp4"
  count=$((count + 1))
done
[ "$count" -gt 0 ] || { echo "no film frames in test-results/look: run the hand-off films test first" >&2; exit 1; }
