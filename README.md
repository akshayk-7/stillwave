# STILLWAVE

*Your music. Your space.*

**Stillwave** is a personal, local-first offline music player built as a Progressive Web App (PWA) with React, TypeScript, Vite, IndexedDB (Dexie.js), and the Web Audio API.

## Features
- **100% Local & Private:** Audio files, artwork, playlists, favourites, and playback state stay on your device in IndexedDB.
- **Studio Mist & Graphite Teal Themes:** Calm warm-light default palette with an optional low-light graphite theme.
- **Audio-Reactive Flowing Waves:** Real-time frequency and time-domain Web Audio visualizer paired with circular progress artwork.
- **Interactive Discovery:** Horizontal 3D Coverflow carousel and switchable Standard List / Curved Vertical song browsing.
- **Offline PWA:** Installable on Android, iOS, and desktop with Service Worker app-shell caching and Media Session lock-screen controls.

## Development
```powershell
npm install
npm run dev
```

## Production Build
```powershell
npm run build
npm run preview -- --host
```
