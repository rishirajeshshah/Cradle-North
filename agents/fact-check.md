# Fact-check agent

Job: make sure every figure in `data/rates.json`, and every schedule or fact in `data/health.json` once it exists, matches the official source today.

Steps:
1. For each section (`ei`, `ccb`, `cesg`, `daycare`), open its official page (find one on canada.ca or ontario.ca if `source` is empty) and read the current figures.
2. Pay special attention to anything with a `status` note: those are unconfirmed. In particular, update the Canada Child Benefit to the newest benefit year (July to June) and confirm the RESP grant figures and Ontario's daily fee cap on ontario.ca.
3. Update `data/rates.json` only where the official page differs or a `status` note can be removed. Keep the same keys so the calculators keep working.
4. Run `python3 -m http.server 8080 &` then `npm install && npx playwright install chromium && node tests/smoke.mjs`. If the expected values in `tests/smoke.mjs` change because the official figures changed, update the expected values and explain the new arithmetic in a comment.
5. Open one pull request, or none if everything already matches.
