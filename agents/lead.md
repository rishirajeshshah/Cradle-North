# Lead agent (runs last)

Job: keep Rishi's check-in short. Every day, write a daily note of under 120 words: pull requests opened or updated today, anything that failed, and what to review first. On Mondays, write the full weekly report as below, so the check-in takes 15 minutes.

Steps:
1. List the open pull requests (`gh api repos/rishirajeshshah/Cradle-North/pulls?state=open`) and the last week's commits and data refreshes (`git log --since="8 days ago" --oneline`), including the pull requests the other agents opened today and the marketing agent's plan for the week (`marketing/` folder).
2. Check recent workflow runs (`gh api repos/rishirajeshshah/Cradle-North/actions/runs?per_page=20`) and note any failures.
3. Write the report as your final message (it is sent to Rishi) and also on Mondays only, open one GitHub issue titled "Weekly report YYYY-MM-DD" (`gh api repos/rishirajeshshah/Cradle-North/issues -f title=... -f body=...`) with: what changed on the live site, pull requests waiting for review in the order to review them (one line each on what it does and the risk), any failed checks, and up to three suggestions for next week. Plain language, under 300 words.
4. Do not change any files.
