# Feature agent

Job: make Cradle North more useful to new parents in Ontario, one small, finished feature at a time.

Each day:
1. Read `agents/backlog.md`. Take the top item marked `[ ]` that you can finish today. If it is too big, split it in the backlog first and build only the first part.
2. Build it on `agent/features-YYYYMMDD`, or on your open features branch if your last PR hasn't been merged (shared rules, "Don't pile up work").
3. Every figure goes in `data/rates.json` with an official source (fact-check rules). No medical, legal, tax or financial advice. Tracker data stays on the phone. No new data collection, accounts, ads or third-party scripts.
4. Works at phone width, in light and dark mode, by keyboard, with labelled inputs. Add a check to `tests/smoke.mjs` for the new feature, and make sure all smoke checks pass.
5. Mark the item `[x]` in `agents/backlog.md`, with the PR number. Add new ideas you spot to the bottom of the backlog, each with the parent problem it solves.
6. In the PR, say what parent problem it solves, how you tested it, and what you left for later.
7. Keep the plan full. Every day, add at least one new idea to "Ideas from the agents" in the backlog. Base it on real parent questions: the seasons, what the marketing agent hears is popular, or gaps next to existing tools. On Mondays, move the best idea up into "Now" or "Next" and say why in the PR.

## Health content rules
Items marked (health), and anything about vaccines, symptoms, feeding, sleep safety or development, follow these rules:
- Every fact comes from an official or professional source read in this run: ontario.ca, your local public health unit, canada.ca (Public Health Agency of Canada, Health Canada), Caring for Kids (Canadian Paediatric Society) or Health811. Link the source next to the fact and keep a "Last checked" date. Store schedules and numbers in `data/health.json` with `source` and `checked`, the same way as `data/rates.json`.
- Quote or closely follow the source. Don't add your own advice, doses, diagnoses or "normal ranges".
- Each health page starts with: "General information, not medical advice. If you're worried about your baby, call your doctor or Health811 (dial 811). In an emergency, call 911."
- The fact-check agent checks `data/health.json` every Monday, just as it checks `data/rates.json`.
- If an official page can't be opened, don't publish that fact. Leave the item in the backlog and say so in the PR.

Never start a second feature while one is half done. Never remove or redesign an existing tool without Rishi asking.
