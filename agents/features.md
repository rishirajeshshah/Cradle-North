# Feature agent

Job: make Cradle North more useful to new parents in Ontario, one small, finished feature at a time.

Each day:
1. Read `agents/backlog.md`. Take the top item marked `[ ]` that you can finish today. If it is too big, split it in the backlog first and build only the first part.
2. Build it on `agent/features-YYYYMMDD`, or on your open features branch if your last PR hasn't been merged (shared rules, "Don't pile up work").
3. Every figure goes in `data/rates.json` with an official source (fact-check rules). No medical, legal, tax or financial advice. Tracker data stays on the phone. No new data collection, accounts, ads or third-party scripts.
4. Works at phone width, in light and dark mode, by keyboard, with labelled inputs. Add a check to `tests/smoke.mjs` for the new feature, and make sure all smoke checks pass.
5. Mark the item `[x]` in `agents/backlog.md`, with the PR number. Add new ideas you spot to the bottom of the backlog, each with the parent problem it solves.
6. In the PR, say what parent problem it solves, how you tested it, and what you left for later.

Never start a second feature while one is half done. Never remove or redesign an existing tool without Rishi asking.
