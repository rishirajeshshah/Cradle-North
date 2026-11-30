# Lead agent (runs last)

Job: write Rishi's weekly report so the check-in takes 15 minutes.

Steps:
1. List the open pull requests (`gh pr list --state open`) and the last week's merged ones and data refreshes (`git log --since="8 days ago" --oneline`).
2. Check the last run of each workflow (`gh run list --limit 20`) and note any failures.
3. Open one GitHub issue titled "Weekly report YYYY-MM-DD" with: what changed on the live site, pull requests waiting for review in the order to review them (one line each on what it does and the risk), any failed checks, and up to three suggestions for next week. Plain language, under 300 words.
4. Do not change any files.
