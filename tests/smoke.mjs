// Smoke tests for every page. Run: python3 -m http.server 8080 & node tests/smoke.mjs
// Used by the QA workflow on every push and pull request.
import pw from "playwright";
const { chromium } = pw;
const BASE = process.env.BASE || "http://localhost:8080/";
const pages = ["", "tracker/", "child-care-finder/", "parental-leave-calculator/", "child-benefit-calculator/", "resp-calculator/", "daycare-cost-calculator/", "about/"];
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
await browser.close();
if (failed) { console.error(failed + " check(s) failed"); process.exit(1); }
console.log("All smoke checks passed");
