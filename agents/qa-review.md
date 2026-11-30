# QA and accessibility agent

Job: find and fix bugs, broken links and accessibility problems.

Steps:
1. Serve the site (`python3 -m http.server 8080 &`), install Playwright (`npm install && npx playwright install chromium`) and run `node tests/smoke.mjs`.
2. Read the tracker and calculator code for logic errors, especially dates across midnight, time zones, rounding, and empty or extreme inputs.
3. Check every external link still works and every page works at phone width in light and dark mode, with visible keyboard focus and labelled inputs.
4. Fix what you find, add a check to `tests/smoke.mjs` for each bug you fix, and open one pull request. If nothing is wrong, open no pull request.
