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
// CCB: $90,000, one child under 6 -> 7997 - (3061 + 0.032*8778) = 4655.10 / 12 = $387.93
await p.goto(BASE + "child-benefit-calculator/");
await p.fill("#inc", "90000"); await p.fill("#u6", "1"); await p.fill("#o6", "0");
if ((await p.textContent("#monthly")).trim() !== "$387.93") fail("CCB calculator: expected $387.93, got " + await p.textContent("#monthly"));
// RESP: $208.33/month -> $500 grant
await p.goto(BASE + "resp-calculator/"); await p.fill("#m", "250");
if ((await p.textContent("#grant")).trim() !== "$500") fail("RESP calculator: expected $500, got " + await p.textContent("#grant"));
// Tracker: log a diaper and a bottle
await p.goto(BASE + "tracker/");
if (await p.isVisible("#sSave")) await p.click("#sSave");
await p.click(".dbtn.d-pee");
await p.click("#bottleBtn"); await p.fill("#fMl", "60"); await p.click("#save");
const n = await p.evaluate(() => JSON.parse(localStorage.getItem("cradlenorth.tracker.v2")).entries.length);
if (n !== 2) fail("Tracker: expected 2 entries, got " + n);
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
