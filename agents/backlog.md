# Feature backlog

Top item first. The feature agent takes the first `[ ]` item it can finish in a day. Rishi can reorder, add or delete items at any time.

- [x] Child care finder: filter by program option (full day, half day, before and after school) using the `option` field already in `data/childcare.json`. (#12)
- [x] Child care finder: "Near me" by the first three characters of a postal code (sort matches with the same FSA first), with no location permission needed. (#12)
- [x] Tracker: a "doctor visit summary" that copies the last 24 hours or 7 days (feeds, diapers, sleep) as plain text to paste or share. (#12)
- [x] Tracker: weight log (date and weight in kg or lb) with a simple list and change since last entry. No percentiles or health judgements. (#12)
- [ ] Parental leave calculator: a sharing planner that splits the weeks between two parents and shows each parent's weekly pay and dates from a chosen start date.
- [ ] Child benefit calculator: add the Ontario Child Benefit, with figures and source from ontario.ca in `data/rates.json`.
- [ ] New guide: "After your baby is born in Ontario: the paperwork". Covers birth registration, SIN, CCB, OHIP and EI, in order, each linking to the official page.
- [ ] Daycare cost calculator: add the Ontario Child Care Tax Credit (CARE) estimate, from official figures.
- [ ] Tracker: support twins, with a baby switcher and a separate log for each baby.
- [ ] Child care finder: show each centre's program option in plain words ("Full day, half day, before and after school") instead of the raw open-data text ("Full Day(6 hours or more in a day)"). Parent problem: the raw text is long and hard to scan on a phone.
- [ ] Child care finder: real distance sorting using a free, open table of postal-area centre points (only if one exists under an open licence). Parent problem: postal areas are big in rural Ontario, and the next area over is not always the closest.
- [ ] Tracker: print the doctor visit summary as a one-page sheet (feeds, diapers and sleep by day). Parent problem: some clinics prefer paper, and not every parent wants to share from their phone.
- [ ] Tracker: add weights to the CSV export (date, grams, pounds and ounces). Parent problem: parents who keep a spreadsheet for appointments only get feeds, diapers and sleep today.
