#!/usr/bin/env bash
# Cloudflare Pages build: copy the public site into dist/ and fingerprint
# CSS/JS/covers so a new deploy never serves stale cached assets.
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist
cp index.html styles.css favicon.svg robots.txt _headers dist/
cp -R src covers dist/

VERSION=$(sha256sum styles.css src/main.js src/scene.js | sha256sum | cut -c1-10)
sed -i "s|/styles.css|/styles.css?v=$VERSION|g" dist/index.html
sed -i "s|/src/main.js|/src/main.js?v=$VERSION|g" dist/index.html
sed -i "s|/covers/\([a-z]*\)\.svg|/covers/\1.svg?v=$VERSION|g" dist/index.html
sed -i "s|'\./scene.js'|'./scene.js?v=$VERSION'|g" dist/src/main.js

echo "dist ready: $(find dist -type f | wc -l) files, version $VERSION"
