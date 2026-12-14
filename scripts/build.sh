#!/usr/bin/env bash
# Build the Jekyll site in Docker (system Ruby is too old for the github-pages gem).
# Usage: bash scripts/build.sh                    -> builds into _site/
#        DEST=$PWD/_site_x bash scripts/build.sh  -> builds into DEST (must be inside the repo: Docker
#                                                    Desktop can't mount every host folder)
# Exits non-zero if the build fails; stale output is removed first so checks never read an old build.
set -euo pipefail
cd "$(dirname "$0")/.."
out="${DEST:-$PWD/_site}"
rm -rf "$out"
mkdir -p "$out"
set +e
docker run --rm -v "$PWD":/site -v "$out":/site-out -v violaris-gems:/usr/local/bundle -w /site ruby:3.3 \
  sh -c "bundle install -j4 --quiet && bundle exec jekyll build -q -d /site-out" 2>&1 \
  | { grep -v "faraday-retry" || true; }
status=${PIPESTATUS[0]}
set -e
if [ "$status" -ne 0 ]; then echo "build failed (exit $status)" >&2; exit "$status"; fi
test -f "$out/index.html"
