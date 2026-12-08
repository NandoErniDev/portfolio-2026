# Nando Erni — Portfolio 2026

Persönliche Portfolio-Seite als Materialstudie: eine helle, editoriale Seite mit
zwei Echtzeit-3D-Bühnen — einem verchromten N-Monogramm im Hero und einem
Torusknoten im Kontakt —, einer horizontalen 3D-Projektgalerie und ruhiger,
präziser Typografie.

**Live:** https://portfolio.naerdev.ch

## Inspiration

- [Oryzo by Lusion](https://www.awwwards.com/oryzo.html) — ein einziges Objekt,
  mit echtem Material und Trägheit in Szene gesetzt; Scroll bewegt die Kamera in
  die Tiefe statt 2D-Layer zu schieben.
- [Lusion](https://lusion.co) — die 3D-Szene als gerahmte Bühne, DOM und
  Typografie bleiben lesbar darüber.
- [Bruno Simon](https://bruno-simon.com) — 3D als eigenständige Welt, mit klarer
  Interaktion und spielerischer Direktheit.

## Stack

- HTML, CSS, Vanilla JS — kein Framework.
- Three.js 0.180, lokal in `vendor/`.
- `src/stage.js`: zwei kleine WebGL-Bühnen (Monogramm, Torusknoten) mit
  prozeduralem Studio-Environment, PMREM, Chrome-Material, Drag-Trägheit,
  Scroll-Rotation, IntersectionObserver-Pause und Reduced-Motion-Standbild.
- `src/main.js`: Loader, Uhr, Navigation, Mobile-Menü, Reveals, Wort-für-Wort-
  Statement, 3D-Projektrail (Perspektive, Drag, Tastatur, Buttons), Tilt,
  magnetische Buttons, Custom Cursor und verzögertes Laden der 3D-Module.
- Inter Tight und Instrument Serif, selbst gehostet in `fonts/`.
- Projektscreenshots als WebP in `shots/`.

## Lokal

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
index.html      Inhalt, Semantik, zwei 3D-Bühnen
styles.css      Designsystem, Layout, 3D-Rail, Bewegung
src/main.js     Seite, Interaktion, Lazy-Load der 3D-Module
src/stage.js    Three.js-Bühnen (Monogramm und Kontakt-Objekt)
vendor/         Three.js 0.180, lokal und versioniert
fonts/          Selbst gehostete WOFF2-Dateien
shots/          Projektscreenshots (WebP)
og.jpg          Social-Preview 1200×630
404.html        Statische 404-Seite
sitemap.xml     Sitemap für Suchmaschinen
build.sh        Build für Cloudflare Pages
```
