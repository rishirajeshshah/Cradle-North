# Cradle North

Free tools for new parents in Ontario. Static site, no build step.

- `/` landing page
- `/tracker/` baby tracker (installable web app). Diapers, feeds, sleep. Data is stored only in the browser (`localStorage` key `cradlenorth.tracker.v1`); nothing is sent to a server. Works offline via `tracker/sw.js` (bump `VERSION` there when files change).

## Hosting
Any static host works. Planned: Cloudflare Pages connected to this repo, build command none, output directory `/`.
