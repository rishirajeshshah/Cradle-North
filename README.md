# Cradle North

Free tools for new parents in Ontario. Static site on GitHub Pages, no build step needed to serve.

| Path | What it is |
| --- | --- |
| `/tracker/` | Baby tracker (installable web app). Data stays in the browser (`localStorage` key `cradlenorth.tracker.v2`). Edit directly; bump `VERSION` in `tracker/sw.js` on changes. |
| `/parental-leave-calculator/`, `/child-benefit-calculator/`, `/resp-calculator/`, `/daycare-cost-calculator/` | Calculators. All figures come from `data/rates.json`. |
| `/child-care-finder/` | Searches `data/childcare.json`, rebuilt monthly from Ontario open data. |
| `scripts/build_pages.py` | Generates every page except the tracker. Run `python3 scripts/build_pages.py` after editing it. |
| `scripts/refresh_childcare.py` | Monthly data refresh (run by `.github/workflows/refresh-data.yml`). |
| `tests/smoke.mjs` | Smoke tests run on every push (`.github/workflows/qa.yml`). |
| `agents/` | Charters for the weekly Claude agents (run as a claude.ai scheduled task). |

## Agents
- **QA checks** run on every push, free.
- **Data refresh** runs on the 6th of each month, free.
- **Claude agents** (fact-check, SEO, QA review, lead report) run every Monday as a scheduled task on the owner's Claude plan (claude.ai), following the charters in `agents/`. They open pull requests; nothing they write goes live until the owner merges it.
