# Pseudo 3D

Interactive 3D human anatomy atlas. Installable PWA (iOS, Android, desktop) and Telegram Mini App (full screen). Works offline after the first launch.

- 2,234 individually selectable meshes, 15 anatomical systems, 3,432 searchable names
- Install prompt (Android/Chrome/desktop) and guided "Add to Home Screen" (iOS)
- Offline: app shell and all 3D geometry stored on the device
- Telegram Mini App: auto full screen on mobile, safe-area aware, back button, haptics
- Recovers automatically if the phone drops the WebGL context (no black screen)

## Run locally
Node.js 22.13+.
```sh
npm ci
npm run dev      # http://localhost:3016
npm run build    # output in dist/
```
Service worker and install prompt are active only in the production build.

## Deploy (GitHub Pages)
Push to `main`. `.github/workflows/deploy.yml` builds and publishes. In the repo: Settings, Pages, Source = GitHub Actions. Arabic step-by-step: `DEPLOY-AR.md`.

## Telegram
Host over HTTPS, then in @BotFather: `/newapp` (or `/setmenubutton`) and give it the site URL. See `DEPLOY-AR.md`.

## License
Application code: MIT. Anatomy data: BodyParts3D, CC BY 4.0, see `public/ATTRIBUTION.md`. Keep the attribution when redistributing.
Educational use only, not a diagnostic or surgical tool.
