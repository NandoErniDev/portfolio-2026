# Nando Erni — Portfolio

Persönliche Portfolio-Seite: Handwerk, ausgewählte Arbeiten und Kontakt.
Statische Seite, ohne Framework, mit einer Three.js-Szene, die auf den Scroll reagiert.

**Live:** https://portfolio.naerdev.ch

## Stack

- HTML, CSS, Vanilla JS
- Three.js 0.180 (CDN, `src/scene.js`)
- Inter Tight und Instrument Serif (Google Fonts)
- Projekthüllen als eigene SVG-Serie (`covers/`)

## Lokal

Jeder statische Server funktioniert, zum Beispiel:

```bash
python3 -m http.server 3015
```

Dann http://localhost:3015 öffnen.

## Deploy

Cloudflare Pages baut mit `build.sh` und veröffentlicht `dist/`.

## Struktur

```
index.html      Inhalt und Semantik
styles.css      Designsystem, Layout, Bewegung
src/main.js     Scroll, Reveals, Cursor, Vorschau
src/scene.js    Three.js-Szene
covers/         Sechs Projekthüllen
build.sh        Build für Cloudflare Pages
```
