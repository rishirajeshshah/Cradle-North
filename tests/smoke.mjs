// Smoke tests for every page. Run: python3 -m http.server 8080 & node tests/smoke.mjs
// Used by the QA workflow on every push and pull request.
import pw from "playwright";
const { chromium } = pw;
const BASE = process.env.BASE || "http://localhost:8080/";
const pages = ["", "tracker/", "child-care-finder/", "parental-leave-calculator/", "child-benefit-calculator/", "resp-calculator/", "daycare-cost-calculator/", "after-birth/", "baby-vaccine-schedule/", "when-to-call-the-doctor/", "about/"];
let failed = 0;
const fail = (m) => { console.error("FAIL", m); failed++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
// Most checks act as a parent who already skipped the sign-up form; the form has its own check below.
const skipGate = c => c.addInitScript(() => { try { localStorage.setItem("cn.signup", "skipped"); } catch(e){} });
await skipGate(ctx);
for (const path of pages) {
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", e => errs.push(e.message));
  const res = await p.goto(BASE + path);
  if (!res || res.status() !== 200) fail(path + " status " + (res && res.status()));
  await p.waitForTimeout(500);
  if (errs.length) fail(path + " JS errors: " + errs.join(" | "));
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail(path + " scrolls sideways on a phone");
  if (!(await p.title())) fail(path + " has no title");
  await p.close();
}
const p = await ctx.newPage();
// EI: $65,000, not birth parent, standard -> 55% of 1,250 = $688/week
await p.goto(BASE + "parental-leave-calculator/");
await p.click('#mat [data-v="no"]'); await p.fill("#pay", "65000");
if ((await p.textContent("#weekly")).trim() !== "$688") fail("EI calculator: expected $688, got " + await p.textContent("#weekly"));
// Bug fixed 2026-12-29: 0 parental weeks (the other parent takes them) was counted as the full 35. $65,000 -> 15 maternity weeks x $687.50 = $10,313 (10312.50 rounded)
await p.click('#mat [data-v="yes"]'); await p.fill("#weeks", "0");
if (!/Total over 15 weeks\s*\$10,313/.test(await p.innerText("#facts"))) fail("EI calculator: 0 parental weeks should total 15 maternity weeks, got " + await p.innerText("#facts"));
await p.click('#opt [data-v="extended"]');
if (await p.getAttribute("#weeks", "placeholder") !== "61") fail("EI calculator: a blank weeks box should show 61 for the extended option");
// Bug fixed 2026-12-30: "65k" was read as $65 a year, and a range had its digits run together
await p.click('#opt [data-v="standard"]');
for (const [typed, want] of [["65k", "$688"], ["$65,000", "$688"], ["65 000", "$688"], ["52000-60000", "$550"]]){
  await p.fill("#pay", typed); const got = (await p.textContent("#weekly")).trim();
  if (got !== want) fail("EI calculator: pay typed as " + typed + " should give " + want + ", got " + got);
}
// Bug fixed 2026-12-30: screen readers read the choice buttons without their question
if (!(await p.getByRole("group", { name: "Are you the birth parent?" }).count()) || !(await p.getByRole("group", { name: "Parental option" }).count())) fail("EI calculator: choice buttons have no group name");
// CCB (July 2026 to June 2027): $90,000, one child under 6 -> 8157 - (3123 + 0.032*(90000-82847)) = 8157 - 3351.90 = 4805.10 / 12 = $400.43
await p.goto(BASE + "child-benefit-calculator/");
await p.fill("#inc", "90000"); await p.fill("#u6", "1"); await p.fill("#o6", "0");
if ((await p.textContent("#monthly")).trim() !== "$400.43") fail("CCB calculator: expected $400.43, got " + await p.textContent("#monthly"));
// RESP: $208.33/month -> $500 grant
await p.goto(BASE + "resp-calculator/"); await p.fill("#m", "250");
if ((await p.textContent("#grant")).trim() !== "$500") fail("RESP calculator: expected $500, got " + await p.textContent("#grant"));
// RESP: grants stop after the year the child turns 17, so an 18-year-old gets $0 (bug fixed 2026-12-07: it showed $500)
await p.fill("#age", "18");
if ((await p.textContent("#grant")).trim() !== "$0") fail("RESP calculator: expected $0 grant at age 18, got " + await p.textContent("#grant"));
// RESP: a negative growth example must stay negative (bug fixed 2026-12-14: "-10" was read as +10%).
// $100/month at age 17: (1200 + 240 grant) * 0.9 = $1,296
await p.fill("#m", "100"); await p.fill("#age", "17"); await p.fill("#g", "-10");
const respVal = (await p.textContent("#facts li:nth-child(3) b")).trim();
if (respVal !== "$1,296") fail("RESP calculator: expected $1,296 with -10% growth, got " + respVal);
// RESP: savings stop at the $50,000 lifetime limit (bug fixed 2026-12-28: $1,000 a month from birth showed $216,000 saved and $7,200 in grants).
// $12,000 a year fills it in the fifth year: 4 x $500, then 20% of the last $2,000 = $2,400 in grants
await p.fill("#m", "1000"); await p.fill("#age", "0"); await p.fill("#g", "4");
const respFacts = await p.$$eval("#facts li b", b => b.map(x => x.textContent));
if (respFacts[0] !== "$50,000" || respFacts[1] !== "$2,400" || !/about age 4\b/.test(await p.textContent("#limit"))) fail("RESP calculator: savings should stop at $50,000, got " + respFacts.join(" / "));
await p.fill("#m", "208");
if (await p.textContent("#limit")) fail("RESP calculator: limit note shown when savings stay under it");
// Vaccine schedule (added 2026-12-31): dates from a typed birth date, month ends, and the birth date already in the tracker
{
  const vc = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Toronto" }); await skipGate(vc);
  await vc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const v = await vc.newPage(); await v.clock.setFixedTime(new Date("2026-12-31T20:30:00-05:00"));
  await v.goto(BASE + "baby-vaccine-schedule/");
  if (await v.isVisible("#next") || await v.locator(".due:visible").count()) fail("Vaccines: dates shown before a birth date is entered");
  await v.fill("#birth", "2026-08-31");
  const due = await v.$$eval(".due", e => e.map(x => x.textContent.replace(/.* on /, "")));
  const want = ["October 31, 2026", "December 31, 2026", "February 28, 2027", "August 31, 2027", "November 30, 2027", "February 29, 2028"];
  if (due.join() !== want.join()) fail("Vaccines: wrong due dates: " + due.join(" / "));
  if (!/4 months, from December 31, 2026/.test(await v.textContent("#next"))) fail("Vaccines: a visit due today should be next, got " + await v.textContent("#next"));
  await v.fill("#birth", "2020-01-15");
  if (!/past the 18-month visit/.test(await v.textContent("#next"))) fail("Vaccines: an older child should have no next visit in this list");
  await v.evaluate(() => { localStorage.clear(); localStorage.setItem("cn.signup", "skipped"); localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ entries: [], settings: { birth: "2026-11-05" } })); });
  await v.reload();
  if (await v.inputValue("#birth") !== "2026-11-05" || !/2 months, from January 5, 2027/.test(await v.textContent("#next"))) fail("Vaccines: the tracker's birth date was not used");
  await vc.close();
}
// Warning signs page (added 2027-01-01): call buttons work, both lists are there, and the sign-up form never covers it, even on a first visit
{
  const dc = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await dc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const d = await dc.newPage(); await d.goto(BASE + "when-to-call-the-doctor/"); await d.waitForTimeout(300);
  if (await d.locator(".cng").count()) fail("Warning signs: the sign-up form covers the page");
  for (const n of ["911", "811"]) if (!(await d.isVisible('a[href="tel:' + n + '"]'))) fail("Warning signs: no button to call " + n);
  if (!/trouble breathing/.test(await d.textContent("#call911")) || !/38°C or higher/.test(await d.textContent("#callDoctor"))) fail("Warning signs: a list is missing a sign");
  await dc.close();
}
// Finder: a postal code typed without the space ("N1H6H9") must match "N1H 6H9" (bug fixed 2026-12-07: no results)
await p.goto(BASE + "child-care-finder/");
await p.waitForFunction(() => /licensed locations/.test(document.getElementById("status").textContent));
const pc = await p.evaluate(() => fetch("../data/childcare.json").then(r => r.json()).then(d => d.rows.find(r => / /.test(r.postal || "")).postal));
await p.fill("#q", pc.replace(/\s/g, ""));
if (!(await p.textContent("#results")).includes(pc)) fail("Finder: no result for postal code " + pc + " typed without a space");
// Finder: the program filter (added 2026-12-10) keeps only centres offering that option, e.g. "Half day" for Toronto
await p.fill("#q", "toronto"); await p.selectOption("#opt", "half day");
const optRows = await p.$$eval("#results li:not(.note)", li => li.map(e => e.textContent));
if (!optRows.length || optRows.some(t => !/half day/i.test(t))) fail("Finder: program filter showed a centre without half day: " + (optRows.find(t => !/half day/i.test(t)) || "no results"));
await p.selectOption("#opt", "");
// Finder: a full postal code with no exact match lists the centres in the same postal area (first three characters), exact matches first
{
  const fsa = pc.slice(0, 3), fake = fsa + " 0Z0";
  await p.fill("#q", fake.toLowerCase());
  const first = await p.textContent("#results li:nth-child(2)");
  if (!(await p.textContent("#results li.note") || "").includes("postal area " + fsa)) fail("Finder: no postal area note for " + fake);
  if (!first || !first.includes(fsa)) fail("Finder: first result for " + fake + " is not in " + fsa + ": " + first);
  await p.fill("#q", pc);
  if (!(await p.textContent("#results li:nth-child(2)")).includes(pc)) fail("Finder: exact postal code " + pc + " should be listed first");
}
// Finder: punctuation and accents must not hide centres (bug fixed 2026-12-24: "St. Catharines" and "St Catharines" gave different lists), and a cut-off list says so
{
  const list = async t => { await p.fill("#q", t); return (await p.textContent("#results")) || ""; };
  for (const [x, y] of [["St. Catharines", "st catharines"], ["École", "ecole"], ["Children\u2019s", "children's"]]) {
    const a = await list(x), b = await list(y);
    if (a !== b || a.includes("No matches")) fail("Finder: \"" + x + "\" and \"" + y + "\" should find the same centres");
  }
  if (!/Showing the first 60 of [\d,]+/.test(await list("toronto"))) fail("Finder: a long list does not say it is cut off at 60");
}
// Tracker: log a diaper and a bottle
await p.goto(BASE + "tracker/");
if (await p.isVisible("#sSave")) await p.click("#sSave");
await p.click(".dbtn.d-pee");
await p.click("#bottleBtn"); await p.fill("#fMl", "60"); await p.click("#save");
const n = await p.evaluate(() => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2")).entries.length);
if (n !== 2) fail("Tracker: expected 2 entries, got " + n);
// Tracker time zone and midnight checks, run as a parent in Toronto at 8:30 pm.
{
  const tz = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Toronto" });
  await tz.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await skipGate(tz);
  const q = await tz.newPage();
  await q.clock.setFixedTime(new Date("2026-11-30T20:30:00-05:00"));
  // Bug fixed 2026-11-30: tomorrow's birth date was accepted after 7 pm, because "YYYY-MM-DD" was read as UTC midnight.
  await q.goto(BASE + "tracker/");
  await q.fill("#sBirth", "2026-12-01"); await q.click("#sSave");
  const saved = await q.evaluate(() => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2") || "{}").settings?.birth || "");
  if (saved) fail("Tracker: a birth date of tomorrow was accepted (" + saved + ")");
  // Bug fixed 2026-11-30: a sleep from 11 pm to 3 am counted all 4 hours on the day it started.
  await q.evaluate(() => {
    const t = new Date(2026, 10, 29, 23, 0).getTime();
    localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ entries: [{ id: "s1", type: "sleep", t, end: t + 4 * 3600e3 }], settings: { onboarded: true }, feed: null, sleep: null }));
  });
  await q.reload(); await q.waitForTimeout(300);
  // Bug fixed 2026-12-11: the CSV export used UTC, so at 8:30 pm in Toronto the file was dated tomorrow and an 11 pm sleep showed as 04:00.
  await q.click("#setBtn"); await q.waitForSelector("#sCsv");
  const [dl] = await Promise.all([q.waitForEvent("download"), q.click("#sCsv")]);
  if (dl.suggestedFilename() !== "cradle-north-2026-11-30.csv") fail("Tracker: CSV file should be dated 2026-11-30, got " + dl.suggestedFilename());
  const csv = await new Promise(async res => { const st = await dl.createReadStream(); let t = ""; st.on("data", c => t += c); st.on("end", () => res(t)); });
  if (!csv.includes("2026-11-29 23:00")) fail("Tracker: CSV should show the sleep starting 2026-11-29 23:00 local time, got: " + csv.split("\n")[1]);
  const today = (await q.textContent("#totals")) || "";
  if (!today.includes("Sleep 3 h")) fail("Tracker: today's sleep should be 3 h after midnight, got: " + today);
  // Doctor visit summary (added 2026-12-12): totals for the last 24 hours, with a sleep across midnight counted only inside the window.
  await q.evaluate(() => {
    const h = 3600e3, now = Date.now();
    localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ settings: { onboarded: true, name: "Sam" }, feed: null, sleep: null, entries: [
      { id: "f1", type: "feed", method: "breast", t: now - 5 * h, end: now - 5 * h + 20 * 60e3, pausedMs: 0 },
      { id: "f2", type: "feed", method: "bottle", t: now - 2 * h, bottleMl: 90, bottleKind: "formula" },
      { id: "f0", type: "feed", method: "bottle", t: now - 30 * h, bottleMl: 60, bottleKind: "formula" },
      { id: "d1", type: "diaper", kind: "both", t: now - 4 * h }, { id: "d2", type: "diaper", kind: "pee", t: now - h },
      { id: "s2", type: "sleep", t: now - 25 * h, end: now - 22 * h } ] }));
  });
  await q.reload(); await q.click("#visitBtn");
  const v = await q.inputValue("#vText");
  for (const want of ["Sam", "Feeds: 2", "Breastfeeds: 1, 20 min", "Bottles: 1, 90 ml formula", "average 14 h, longest 25 h", "Wet diapers: 2", "Poopy diapers: 1", "Sleep logged: 2 h"]) if (!v.includes(want)) fail("Tracker visit summary (24 h) is missing \"" + want + "\": " + v);
  // Bug fixed 2026-12-30: screen readers read the choice buttons in tracker forms without saying what they choose
  if (!(await q.getByRole("group", { name: "Time covered" }).count())) fail("tracker: visit summary choice buttons have no group name");
  await q.click('#vSeg [data-d="7"]');
  const v7 = await q.inputValue("#vText");
  if (!v7.includes("Feeds: 3") || !v7.includes("By day:") || (v7.match(/^  \w{3}, /gm) || []).length !== 7) fail("Tracker visit summary (7 days) is wrong: " + v7);
  // Weight log (added 2026-12-13): saves in kg and lb/oz, shows the change since the last entry, refuses future dates, and appears in the visit summary.
  await q.click("#close"); await q.click("#weightBtn");
  await q.fill("#wDate", "2026-11-20"); await q.fill("#wKg", "3.4"); await q.click("#wSave");
  await q.fill("#wDate", "2026-11-27"); await q.fill("#wKg", "3,52"); await q.click("#wSave");
  let wl = await q.textContent("#wList");
  if (!wl.includes("3.52 kg") || !wl.includes("+120 g since Nov 20")) fail("Tracker weight log (kg) is wrong: " + wl);
  await q.fill("#wDate", "2026-12-05"); await q.fill("#wKg", "3.6"); await q.click("#wSave");
  if (!(await q.textContent("#err")).trim()) fail("Tracker weight log accepted a future date");
  // Bug fixed 2026-12-29: changing the unit put the date back to today, so an older weight was saved under the wrong day.
  await q.fill("#wDate", "2026-11-25"); await q.click('#wSeg [data-u="lb"]');
  if (await q.inputValue("#wDate") !== "2026-11-25") fail("Tracker weight log lost the date when the unit changed: " + await q.inputValue("#wDate"));
  await q.fill("#wDate", "2026-11-30"); await q.fill("#wLb", "8"); await q.fill("#wOz", "0"); await q.click("#wSave");
  wl = await q.textContent("#wList");
  if (!wl.includes("8 lb 0 oz") || !wl.includes("7 lb 12.2 oz") || !wl.includes("+3.8 oz since Nov 27")) fail("Tracker weight log (lb) is wrong: " + wl);
  await q.click("#close"); await q.click("#visitBtn");
  const vw = await q.inputValue("#vText");
  if (!vw.includes("Last weight logged: 8 lb 0 oz on Nov 30, 2026 (+3.8 oz since Nov 27, 2026)")) fail("Tracker visit summary is missing the last weight: " + vw);
  await tz.close();
}
// Tracker open twice (two tabs, or a tab and the home screen app). Bug fixed 2026-12-22: the older copy never re-read
// the saved entries, so the next tap there erased everything logged in the other one.
{
  const tc = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await tc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await skipGate(tc);
  await tc.addInitScript(() => { if (!localStorage.getItem("cradlenorth.tracker.v2")) localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ entries: [], settings: { onboarded: true }, feed: null, sleep: null })); });
  const a = await tc.newPage(); await a.goto(BASE + "tracker/");
  const b = await tc.newPage(); await b.goto(BASE + "tracker/");
  await b.click(".dbtn.d-pee"); await b.click("#startSleep");
  await a.waitForSelector("#stopSleep", { timeout: 3000 }).catch(() => fail("Tracker: a second open copy did not show the sleep timer"));
  await a.click(".dbtn.d-poop");
  const d = await a.evaluate(() => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2")));
  if (d.entries.length !== 2 || !d.sleep) fail("Tracker: logging in a second open copy erased entries (" + d.entries.length + " of 2 kept, sleep timer " + (d.sleep ? "kept" : "lost") + ")");
  await tc.close();
}
// Tracker keyboard focus. Bug fixed 2026-12-23: the 30-second redraw, Pause, and closing a form all dropped focus to the top of the page.
{
  const fc = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await fc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await skipGate(fc);
  const f = await fc.newPage(); await f.clock.install();
  await f.addInitScript(() => localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ entries: [{ id: "d1", type: "diaper", kind: "pee", t: Date.now() - 60000 }], settings: { onboarded: true }, feed: null, sleep: null })));
  await f.goto(BASE + "tracker/");
  const at = () => f.evaluate(() => document.activeElement.id || document.activeElement.dataset.id || document.activeElement.tagName);
  const expect = async (want, when) => { const got = await at(); if (got !== want) fail("Tracker: focus should be on " + want + " after " + when + ", got " + got); };
  await f.focus("#startSleep"); await f.clock.runFor(31000); await expect("startSleep", "the 30-second redraw");
  await f.focus('#log [data-id="d1"]'); await f.clock.runFor(31000); await expect("d1", "the 30-second redraw");
  await f.focus("#addMissed"); await f.keyboard.press("Enter"); await f.click('#seg [data-v="poop"]'); await f.keyboard.press("Escape"); await expect("addMissed", "switching type and closing the form");
  await f.focus("#bottleBtn"); await f.keyboard.press("Enter"); await f.fill("#fMl", "60"); await f.click("#save"); await expect("bottleBtn", "saving a bottle");
  await f.click("#startFeed"); await f.click("#go"); await f.focus("#pauseFeed"); await f.keyboard.press("Enter"); await expect("pauseFeed", "pausing a feed");
  await fc.close();
}
// Tracker day card. Bug fixed 2026-12-24: opening the phone after midnight still showed yesterday, so the first tap of the day seemed not to count.
{
  const nc = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Toronto" });
  await nc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await skipGate(nc);
  await nc.addInitScript(() => localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ entries: [], settings: { onboarded: true }, feed: null, sleep: null })));
  const m = await nc.newPage(); await m.clock.install({ time: new Date("2026-12-31T23:50:00-05:00") });
  await m.goto(BASE + "tracker/");
  await m.clock.pauseAt(new Date("2026-12-31T23:51:00-05:00"));
  await m.clock.setSystemTime(new Date("2027-01-01T06:30:00-05:00")); // phone asleep: the clock moves on but no timers run
  await m.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  if ((await m.textContent("#dayTitle")) !== "Today") fail("Tracker: day card should show Today after midnight, got " + await m.textContent("#dayTitle"));
  await m.click("#prevDay"); await m.click(".dbtn.d-pee");
  if ((await m.textContent("#dayTitle")) !== "Yesterday") fail("Tracker: logging must not move a day the parent picked, got " + await m.textContent("#dayTitle"));
  await nc.close();
}
// Tracker edit form. Bugs fixed 2026-12-25: a feed under a minute long could not be edited at all (the form drops seconds, so start and end looked equal),
// and changing an old diaper to a sleep suggested waking up "now", days later, which the form then refused.
{
  const ec = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/Toronto" });
  await ec.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await skipGate(ec);
  const old = new Date("2026-12-23T09:00:10-05:00").getTime(), short = new Date("2026-12-25T10:00:05-05:00").getTime();
  await ec.addInitScript(([old, short]) => { if (!localStorage.getItem("cradlenorth.tracker.v2")) localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ entries: [{ id: "old", type: "diaper", kind: "pee", t: old }, { id: "short", type: "feed", method: "breast", t: short, end: short + 40000 }], settings: { onboarded: true }, feed: null, sleep: null })); }, [old, short]);
  const e = await ec.newPage(); await e.clock.install({ time: new Date("2026-12-25T10:30:00-05:00") });
  await e.goto(BASE + "tracker/");
  const saved = id => e.evaluate(id => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2")).entries.find(x => x.id === id), id);
  await e.click('#log [data-id="short"]'); await e.click("#save");
  if (await e.isVisible("#save")) { fail("Tracker: a feed under a minute could not be saved from the edit form: " + await e.textContent("#err")); await e.keyboard.press("Escape"); }
  const f = await saved("short");
  if (f.t !== short || f.end !== short + 40000) fail("Tracker: saving an entry with its times unchanged moved them");
  await e.click('#log [data-id="old"]'); await e.click('#seg [data-v="sleep"]');
  if ((await e.inputValue("#fEnd")) !== "2026-12-23T10:00") fail("Tracker: changing an old entry to a sleep should suggest an hour after it started, got " + await e.inputValue("#fEnd"));
  await e.click('#seg [data-v="pee"]'); await e.fill("#fStart", "2026-12-23T08:15"); await e.click("#save");
  if ((await saved("old")).t !== new Date("2026-12-23T08:15:00-05:00").getTime()) fail("Tracker: a changed time was not saved");
  // Deleting an entry that another open copy already deleted: Undo used to save an empty entry, which broke the tracker for good.
  await e.click('#log [data-id="old"]');
  await e.evaluate(() => { const k = "cradlenorth.tracker.v2", d = JSON.parse(localStorage.getItem(k)); d.entries = d.entries.filter(x => x.id !== "old"); localStorage.setItem(k, JSON.stringify(d)); window.dispatchEvent(new StorageEvent("storage", { key: k })); });
  await e.click("#del"); await e.click("#del");
  if (await e.isVisible("#toastBtn")) await e.click("#toastBtn");
  if (await e.evaluate(() => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2")).entries.some(x => !x))) fail("Tracker: undoing a delete saved an empty entry");
  await ec.close();
}
// Sign-up form: pointed at a fake endpoint so the test never writes to the real sheet. Checks it shows, needs an email, sends, and stays away after.
{
  const gc = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await gc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const sent = [];
  await gc.route("**/assets/gate.js", async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/const ENDPOINT = "[^"]*";/, 'const ENDPOINT = "https://example.test/exec";') }); });
  await gc.route("https://example.test/**", r => { sent.push(r.request().postData()); r.fulfill({ status: 200, body: "{}" }); });
  const g = await gc.newPage();
  await g.goto(BASE + "resp-calculator/");
  if (!(await g.isVisible(".cng"))) fail("Sign-up form did not show on first visit");
  if (await g.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail("Sign-up form scrolls sideways on a phone");
  if (await g.isChecked("#cngK")) fail("Consent box must start unticked");
  await g.click(".cng .go");
  if (!(await g.textContent("#cngErr")).trim()) fail("Sign-up form accepted an empty email");
  await g.fill("#cngE", "parent@example.com"); await g.check("#cngK"); await g.click(".cng .go");
  await g.waitForSelector(".cng", { state: "detached", timeout: 3000 }).catch(() => fail("Sign-up form did not close after sending"));
  const d = JSON.parse(sent[0] || "{}");
  if (d.email !== "parent@example.com" || d.consent !== true || !d.consent_text) fail("Sign-up did not send email and consent: " + sent[0]);
  await g.goto(BASE + "tracker/");
  if (await g.isVisible(".cng")) fail("Sign-up form showed again after joining");
  await gc.close();
}
// Tracker (bugs fixed 2026-12-26): undo then the same diaper button logs again; Tab stays inside an open form;
// starting a timer keeps keyboard focus on its card; the ticking timer is not read out every second.
{
  const kc = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await kc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await kc.route("https://script.google.com/**", r => r.abort());
  const k = await kc.newPage();
  await k.goto(BASE + "tracker/"); await k.waitForSelector(".cng"); await k.waitForTimeout(150);
  await k.keyboard.press("Escape");
  if (await k.isVisible(".cng")) fail("Sign-up form: Escape did not skip it");
  if (!(await k.isVisible("#sheet"))) fail("Sign-up form: Escape also closed the tracker's welcome form");
  if (!(await k.evaluate(() => document.getElementById("sheet").contains(document.activeElement)))) fail("Sign-up form: focus did not return to the welcome form");
  await k.click("#close");
  await k.click('[data-kind="pee"]'); await k.click("#toastBtn"); await k.click('[data-kind="pee"]');
  const n = await k.evaluate(() => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2")).entries.length);
  if (n !== 1) fail("Tracker: expected 1 diaper after undo and a second tap, got " + n);
  await k.click("#setBtn");
  for (const key of ["Tab", "Shift+Tab"]) for (let i = 0; i < 16; i++) {
    await k.keyboard.press(key);
    if (!(await k.evaluate(() => !!document.activeElement.closest("#sheet,#toast")))) { fail("Tracker: " + key + " left the open Settings form"); break; }
  }
  await k.keyboard.press("Escape");
  await k.focus("#startSleep"); await k.keyboard.press("Enter");
  if ((await k.evaluate(() => document.activeElement.id)) !== "sleepCard") fail("Tracker: starting a sleep dropped keyboard focus");
  if (await k.evaluate(() => !!document.getElementById("sleepTimer").closest("[aria-live]"))) fail("Tracker: the ticking timer is announced every second");
  await kc.close();
}
// Tracker (bugs fixed 2026-12-27): changing the entry type kept none of what was typed, so the entry was saved at the wrong time;
// and when the phone refuses to save (storage full or blocked), the parent was told "logged" with no warning.
{
  const wc = await browser.newContext({ viewport: { width: 390, height: 844 } }); await skipGate(wc);
  await wc.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const x0 = Date.now() - 26 * 3600e3;
  await wc.addInitScript(t => { if (!localStorage.getItem("cradlenorth.tracker.v2")) localStorage.setItem("cradlenorth.tracker.v2", JSON.stringify({ entries: [{ id: "w1", type: "diaper", kind: "pee", t }], settings: { onboarded: true }, feed: null, sleep: null })); }, x0);
  const w = await wc.newPage(); await w.goto(BASE + "tracker/");
  const read = () => w.evaluate(() => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2")).entries);
  const input = h => w.evaluate(h => { const d = new Date(Date.now() - h * 3600e3); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }, h);
  // Add: set the time first, then the type
  const when = await input(5);
  await w.click("#addMissed"); await w.fill("#fStart", when); await w.click('#seg [data-v="poop"]');
  if ((await w.inputValue("#fStart")) !== when) fail("Tracker: changing the type of a missed entry reset the time");
  await w.click('#seg [data-v="hybrid"]'); await w.fill("#fMl", "75"); await w.click('#milkSeg [data-m="breastmilk"]'); await w.click('#seg [data-v="bottle"]');
  await w.click("#save");
  const b = (await read()).find(e => e.type === "feed");
  if (!b || b.bottleMl !== 75 || b.bottleKind !== "breastmilk" || Math.abs(Date.now() - 5 * 3600e3 - b.t) > 120e3) fail("Tracker: a missed bottle lost its time, amount or milk when the type changed: " + JSON.stringify(b));
  // Edit: only the type changes, so the exact time stays
  await w.click('#log [data-id="w1"]'); await w.click('#seg [data-v="poop"]'); await w.click("#save");
  const d1 = (await read()).find(e => e.id === "w1");
  if (d1.kind !== "poop" || d1.t !== x0) fail("Tracker: changing only the type moved the entry's time");
  // Storage refused, then working again
  if (await w.isVisible("#noSave")) fail("Tracker: the not-saving warning shows when saving works");
  await w.evaluate(() => { window.realSet = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await w.click('[data-kind="pee"]');
  if (!(await w.isVisible("#noSave"))) fail("Tracker: no warning when the phone refuses to save");
  await w.evaluate(() => { Storage.prototype.setItem = window.realSet; });
  await w.click('[data-kind="both"]');
  if (await w.isVisible("#noSave")) fail("Tracker: the not-saving warning stayed after saving worked again");
  if ((await read()).length !== 4) fail("Tracker: entries logged while saving was refused were lost");
  await wc.close();
}
// Offline cache: an error page (e.g. a mistyped tracker link) must not replace the saved tracker.
{
  const sc = await browser.newContext(); await skipGate(sc);
  const s = await sc.newPage();
  await s.goto(BASE + "tracker/");
  await s.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
  await s.reload(); await s.waitForTimeout(300);
  await s.goto(BASE + "tracker/no-such-page"); await s.waitForTimeout(500);
  const shell = await s.evaluate(async () => { const keys = await caches.keys(); for (const k of keys) { const r = await caches.open(k).then(c => c.match("./")); if (r) return r.text(); } return ""; });
  if (!shell.includes("serviceWorker")) fail("Tracker offline copy was replaced by an error page");
  await sc.close();
}
await browser.close();
if (failed) { console.error(failed + " check(s) failed"); process.exit(1); }
console.log("All smoke checks passed");
