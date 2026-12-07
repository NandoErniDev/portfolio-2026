#!/usr/bin/env bash
# Cloudflare Pages build: copy only the public site into dist/.
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist
cp index.html styles.css favicon.svg robots.txt _headers dist/
cp -R src covers dist/

echo "dist ready: $(find dist -type f | wc -l) files"
