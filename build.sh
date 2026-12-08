#!/usr/bin/env bash
# Cloudflare Pages build: assemble the public site and fingerprint changed
# assets so a new deploy never serves stale cached CSS/JS/fonts.
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/src dist/fonts
cp index.html styles.css favicon.svg robots.txt _headers 404.html sitemap.xml og.jpg dist/
cp src/main.js dist/src/
cp fonts/inter-tight-latin.woff2 dist/fonts/

VERSION=$( { sha256sum index.html styles.css src/main.js 404.html; sha256sum fonts/*.woff2; } | sha256sum | cut -c1-10)
sed -i "s|/styles.css|/styles.css?v=$VERSION|g" dist/index.html dist/404.html
sed -i "s|/src/main.js|/src/main.js?v=$VERSION|g" dist/index.html
sed -i "s|/fonts/inter-tight-latin.woff2|/fonts/inter-tight-latin.woff2?v=$VERSION|g" dist/styles.css dist/index.html dist/404.html

echo "dist ready: $(find dist -type f | wc -l) files, version $VERSION"
