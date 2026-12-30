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
// Finder: a postal code typed without the space ("N1H6H9") must match "N1H 6H9" (bug fixed 2026-12-07: no results)
await p.goto(BASE + "child-care-finder/");
await p.waitForFunction(() => /licensed locations/.test(document.getElementById("status").textContent));
const pc = await p.evaluate(() => fetch("../data/childcare.json").then(r => r.json()).then(d => d.rows.find(r => / /.test(r.postal || "")).postal));
await p.fill("#q", pc.replace(/\s/g, ""));
if (!(await p.textContent("#results")).includes(pc)) fail("Finder: no result for postal code " + pc + " typed without a space");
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
