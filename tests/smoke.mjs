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
// CCB: $90,000, one child under 6 -> 7997 - (3061 + 0.032*8778) = 4655.10 / 12 = $387.93
await p.goto(BASE + "child-benefit-calculator/");
await p.fill("#inc", "90000"); await p.fill("#u6", "1"); await p.fill("#o6", "0");
if ((await p.textContent("#monthly")).trim() !== "$387.93") fail("CCB calculator: expected $387.93, got " + await p.textContent("#monthly"));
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
await browser.close();
if (failed) { console.error(failed + " check(s) failed"); process.exit(1); }
console.log("All smoke checks passed");
