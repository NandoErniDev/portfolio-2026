#!/usr/bin/env bash
# Cloudflare Pages build: assemble the public site and fingerprint changed
# assets so a new deploy never serves stale cached CSS/JS/screenshots/fonts.
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist
cp index.html styles.css favicon.svg robots.txt _headers 404.html sitemap.xml og.jpg dist/
cp -R src shots fonts vendor dist/

VERSION=$( { sha256sum styles.css src/main.js src/scene.js src/avatar.js src/media.js src/scene-loader.js; sha256sum shots/*.webp fonts/*.woff2 vendor/*.js; } | sha256sum | cut -c1-10)
sed -i "s|/styles.css|/styles.css?v=$VERSION|g" dist/index.html
sed -i "s|/src/main.js|/src/main.js?v=$VERSION|g" dist/index.html
sed -i "s|/shots/\([a-z]*\)\.webp|/shots/\1.webp?v=$VERSION|g" dist/index.html
sed -i "s|'\./scene.js'|'./scene.js?v=$VERSION'|g" dist/src/main.js
sed -i "s|'\./avatar.js'|'./avatar.js?v=$VERSION'|g" dist/src/scene.js
sed -i "s|'\./media.js'|'./media.js?v=$VERSION'|g" dist/src/main.js dist/src/scene.js
sed -i "s|'\./scene-loader.js'|'./scene-loader.js?v=$VERSION'|g" dist/src/main.js
sed -i "s|'\./scene.js'|'./scene.js?v=$VERSION'|g" dist/src/scene-loader.js
sed -i "s|'\.\./vendor/three.module.min.js'|'../vendor/three.module.min.js?v=$VERSION'|g" dist/src/scene.js dist/src/avatar.js
sed -i "s|/fonts/inter-tight-latin.woff2|/fonts/inter-tight-latin.woff2?v=$VERSION|g" dist/styles.css dist/index.html dist/404.html
sed -i "s|/fonts/instrument-serif-italic-latin.woff2|/fonts/instrument-serif-italic-latin.woff2?v=$VERSION|g" dist/styles.css dist/index.html dist/404.html

echo "dist ready: $(find dist -type f | wc -l) files, version $VERSION"
