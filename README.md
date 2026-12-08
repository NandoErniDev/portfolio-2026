# Nando Erni — Portfolio

Persönliche Portfolio-Seite: Handwerk, ausgewählte Arbeiten und Kontakt.
Statische Seite, ohne Framework, mit einer Three.js-Szene: ein Memoji-Avatar, der beim Scrollen dreht.

**Live:** https://portfolio.naerdev.ch

## Stack

- HTML, CSS, Vanilla JS
- Three.js 0.180 (lokal in `vendor/`, `src/scene.js`)
- Inter Tight und Instrument Serif, selbst gehostet in `fonts/`
- Projektscreenshots als WebP in `shots/` (Hover-Vorschau, Mobile-Thumbnails)

## Lokal

Jeder statische Server funktioniert, zum Beispiel:

```bash
python3 -m http.server 3015
```

Dann http://localhost:3015 öffnen.

## Deploy

Cloudflare Pages baut mit `build.sh` und veröffentlicht `dist/`.
Der Build versieht CSS/JS/Screenshots/Schriften mit einem Inhalts-Hash, damit
der Zone-Cache keine alten Assets ausliefert.

## Struktur

```
index.html      Inhalt und Semantik
styles.css      Designsystem, Layout, Bewegung
src/main.js     Scroll, Reveals, Menü, Cursor, Vorschau
src/scene.js    Three.js-Szene, Licht und Scroll-Posen
src/avatar.js   Memoji-Avatar aus Primitiven (Kopf, Gesicht, Haare, Büste)
vendor/         Three.js 0.180, lokal und versioniert
fonts/          Selbst gehostete WOFF2-Dateien
shots/          Projektscreenshots (WebP)
og.jpg          Social-Preview 1200×630
404.html        Statische 404-Seite
sitemap.xml     Sitemap für Suchmaschinen
build.sh        Build für Cloudflare Pages
```
