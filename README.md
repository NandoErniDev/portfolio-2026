# Nando Erni — Portfolio 2026

Produktseite im Stil einer Apple-Produktseite: ein iPhone aus HTML und CSS,
davor die eigenen Apps. Vierzehn Produkte, sechs davon mit eigenem Screen im
Scroll-Showcase, alle im App-Store-Verzeichnis.

**Live:** https://portfolio.naerdev.ch

## Konzept

- **Ein Gerät als Bühne.** Das iPhone ist keine Bildaufnahme, sondern Markup:
  Titanrahmen, Dynamic Island, Kamera, Tasten und Display in CSS 3D.
- **Apps als Mockups.** APEX GP, LENS, SCOPE, REQUEST, SCHEMA und Folder Studio
  haben je einen eigenen, in HTML gebauten Screen. Der Home-Screen zeigt alle
  vierzehn Apps.
- **Scroll als Regie.** Im Showcase bleibt das Gerät stehen, während die Seiten
  wechseln und das iPhone sich pro App leicht dreht. Die Rückseite lässt sich
  im Design-Abschnitt per Schalter umdrehen.
- **Ruhige Typografie.** Inter Tight, grosse Headlines, viel Weiss, ein
  einziger Akzent: das Orange der Marke.

## Stack

- HTML, CSS, Vanilla JS — kein Framework, kein Bundler, kein WebGL.
- `styles.css`: Designsystem, CSS-3D-Gehäuse, sechs iOS-Mockups, Responsive.
- `src/main.js`: Phone-Skalierung, Reveals, Scroll-Showcase, Geräte-Flip,
  Zeiger-Tilt, Uhr.
- Inter Tight, selbst gehostet in `fonts/`.
- `build.sh`: kopiert die öffentlichen Dateien nach `dist/` und versioniert
  CSS, JS und Schrift mit einem Inhalts-Hash.

## Lokal

```bash
python3 -m http.server 3015
```

Dann http://localhost:3015 öffnen. Der Build ist für Cloudflare Pages:
`bash build.sh` erzeugt `dist/`.

## Struktur

```
index.html      Inhalt, iPhone-Gehäuse, App-Screens, Verzeichnis
styles.css      Designsystem, 3D-Gerät, iOS-Mockups, Responsive
src/main.js     Interaktion und Scroll-Choreografie
fonts/          Inter Tight (WOFF2)
favicon.svg     Icon
og.jpg          Social-Preview 1200×630
404.html        Statische 404-Seite
build.sh        Build für Cloudflare Pages
```

## Inspiration

Die Struktur folgt Apples Produktseiten: globale Navigation, lokale Produktnav,
grosse Produktbühne, Scroll-Showcase, App-Verzeichnis, Fussnoten. Gerät und
Screens sind Eigenbau.
