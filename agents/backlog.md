# Feature backlog

Top item first. The feature agent takes the first `[ ]` item it can finish in a day. Rishi can reorder, add or delete items at any time. Items marked (health) follow the health content rules in `agents/features.md`.

## Now
- [ ] (health) Baby cues: a guide to hunger, tiredness, overstimulation and "I'm full" cues, with early and late signs, from Caring for Kids and public health sources. Link it from the tracker's feed and sleep cards.
- [ ] Baby sign language starter: 10 common signs (milk, more, all done, eat, sleep and so on), each with a plain description of the hand shape and when babies usually start, from reputable sources. No health claims.

## Next
- [ ] (health) Milestones checklist by age (2, 4, 6, 9, 12, 18 months), from the Canadian Paediatric Society or Ontario's Looksee/Nipissing (NDDS) checklist where licensing allows. Framed as "talk to your doctor if", never a diagnosis.
- [ ] (health) Safe sleep guide: Canada's safe sleep advice for infants from canada.ca, as a short checklist.
- [ ] (health) Starting solids: when and how, iron-rich first foods and allergen introduction, from Health Canada and Caring for Kids.
- [ ] Parental leave calculator: a sharing planner that splits the weeks between two parents and shows each parent's weekly pay and dates from a chosen start date.
- [ ] Child benefit calculator: add the Ontario Child Benefit, with figures and source from ontario.ca in `data/rates.json`.
- [ ] Daycare cost calculator: add the Ontario Child Care Tax Credit (CARE) estimate, from official figures.

## Later
- [ ] (health) Tracker: show the next vaccine visit from `data/health.json` on the tracker, using the birth date in Settings, with a link to the schedule page. Split from the vaccine schedule page.
- [ ] (health) Vaccine schedule page: add the "bring your yellow card" reminder and links for reporting to public health, once an official page that says so can be opened. Split from the vaccine schedule page.
- [ ] Tracker: vaccine log (date given, which vaccine), kept on the phone, and printable for appointments.
- [ ] Tracker: support twins, with a baby switcher and a separate log for each baby.
- [ ] (health) Postpartum mental health: signs and where to get help in Ontario (Health811, public health units, crisis lines), from official sources.

## Done
- [x] New guide: "After your baby is born in Ontario: the paperwork" (#7).
- [x] Child care finder: filter by program option (full day, half day, before and after school) using the `option` field already in `data/childcare.json`. (#12)
- [x] Child care finder: "Near me" by the first three characters of a postal code (sort matches with the same FSA first), with no location permission needed. (#12)
- [x] Tracker: a "doctor visit summary" that copies the last 24 hours or 7 days (feeds, diapers, sleep) as plain text to paste or share. (#12)
- [x] Tracker: weight log (date and weight in kg or lb) with a simple list and change since last entry. No percentiles or health judgements. (#12)
- [x] (health) Vaccine schedule page for 2 to 18 months, with dates from the birth date typed in or already in the tracker. (#23)
- [x] (health) When to call the doctor or 911: warning signs from official sources, with call buttons and a link from the tracker's diaper targets. No sign-up form on this page. (#23)

## Ideas from the agents
New ideas go here, each with the parent problem it solves and a likely official source. The feature agent moves the best one into "Now" or "Next" every Monday.
- [ ] Child care finder: show each centre's program option in plain words ("Full day, half day, before and after school") instead of the raw open-data text ("Full Day(6 hours or more in a day)"). Parent problem: the raw text is long and hard to scan on a phone.
- [ ] Child care finder: real distance sorting using a free, open table of postal-area centre points (only if one exists under an open licence). Parent problem: postal areas are big in rural Ontario, and the next area over is not always the closest.
- [ ] Tracker: print the doctor visit summary as a one-page sheet (feeds, diapers and sleep by day). Parent problem: some clinics prefer paper, and not every parent wants to share from their phone.
- [ ] Tracker: add weights to the CSV export (date, grams, pounds and ounces). Parent problem: parents who keep a spreadsheet for appointments only get feeds, diapers and sleep today.
- [ ] Vaccine schedule page: "Add to calendar" file (.ics) with the due dates, made on the phone. Parent problem: a visit months away is easy to forget, and clinics often book weeks ahead. Uses the dates already in `data/health.json`.
- [ ] (health) Winter baby: dressing for the cold, car seats and bulky coats, and when it's too cold to go out, from Caring for Kids and Transport Canada. Parent problem: first-winter parents are unsure what is safe to wear in the stroller and the car seat.
