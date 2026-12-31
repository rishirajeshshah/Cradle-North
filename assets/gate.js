// Cradle North sign-up form, shown once before a parent first uses a tool.
// Set ENDPOINT to the Google Apps Script web app URL (ends in /exec) to turn it on.
// While ENDPOINT is empty the form never shows, so the site works as before.
(function(){
const ENDPOINT = "https://script.google.com/macros/s/AKfycbx3JfVqlyzOCU4BFVLVekt8qekO3XLXBep1b3q_rk_0dIFLznFcyDSCYoN5df6L7c-Fog/exec";
const ALLOW_SKIP = true;   // false = parents must sign up before using any tool
const KEY = "cn.signup";   // "joined" or "skipped", kept on this phone only
const CONSENT_TEXT = "Yes, send me Cradle North's monthly email about benefit changes and new tools for Ontario parents. I can unsubscribe at any time.";

if (!ENDPOINT || navigator.onLine === false) return;
let state = null;
try { state = localStorage.getItem(KEY); } catch(e){}
if (state === "joined" || (ALLOW_SKIP && state === "skipped")) return;
const remember = v => { try { localStorage.setItem(KEY, v); } catch(e){} };

const me = document.currentScript;
const root = new URL("../", me ? me.src : location.href).href;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const css = `
.cng{position:fixed;inset:0;z-index:9999;background:rgba(20,16,30,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Nunito,system-ui,sans-serif}
@media (min-width:560px){.cng{align-items:center}}
.cng-box{--b:#fff;--i:#2A2340;--m:#6B6484;--l:#D9D3E6;--a:#6B4C9A;--on:#fff;--e:#B3261E;
  background:var(--b);color:var(--i);width:100%;max-width:440px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box}
@media (min-width:560px){.cng-box{border-radius:22px}}
@media (prefers-color-scheme:dark){.cng-box{--b:#211C2B;--i:#EDE9F5;--m:#A8A1BE;--l:#433A55;--a:#B9A0E4;--on:#1C1530;--e:#FF8A80}}
.cng-box h2{font-size:21px;margin:0 0 6px;line-height:1.2}
.cng-box p{margin:0 0 12px;font-size:15px;line-height:1.45}
.cng-box .s{font-size:13px;color:var(--m)}
.cng-box label{display:block;font-weight:700;font-size:14px;margin:0 0 12px}
.cng-box label span{font-weight:400;color:var(--m)}
.cng-box input[type=email],.cng-box input[type=text],.cng-box input[type=month]{display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:12px;font:inherit;font-size:16px;color:var(--i);background:transparent;border:1.5px solid var(--l);border-radius:12px}
.cng-box .chk{display:flex;gap:10px;align-items:flex-start;font-weight:400;font-size:14px;line-height:1.4}
.cng-box .chk input{width:22px;height:22px;margin:0;flex:none;accent-color:var(--a)}
.cng-box button{font:inherit;font-weight:800;font-size:16px;border:0;border-radius:14px;padding:14px;width:100%;cursor:pointer}
.cng-box .go{background:var(--a);color:var(--on)}
.cng-box .skip{background:transparent;color:var(--m);text-decoration:underline;font-weight:600;font-size:14px;padding:10px;margin-top:4px}
.cng-box a{color:var(--a)}
.cng-box .err{color:var(--e);font-size:14px;min-height:1em;margin:0 0 8px}
.cng-box :focus-visible{outline:3px solid var(--a);outline-offset:2px}
.cng-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}`;

function open(){
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const wrap = document.createElement("div"); wrap.className = "cng";
  wrap.innerHTML = '<form class="cng-box" role="dialog" aria-modal="true" aria-labelledby="cngT" novalidate>' +
    '<h2 id="cngT">Welcome to Cradle North</h2>' +
    '<p>These tools are free. Tell us where to reach you, and we\'ll let you know when benefit amounts change or new tools arrive.</p>' +
    '<label>Email<input type="email" id="cngE" autocomplete="email" required></label>' +
    '<label>First name <span>(optional)</span><input type="text" id="cngN" autocomplete="given-name" maxlength="60"></label>' +
    '<label>Baby\'s due date or birth month <span>(optional)</span><input type="month" id="cngB"></label>' +
    '<label>City or town <span>(optional)</span><input type="text" id="cngC" autocomplete="address-level2" maxlength="60"></label>' +
    '<label class="chk"><input type="checkbox" id="cngK"><span>' + esc(CONSENT_TEXT) + '</span></label>' +
    '<div class="cng-hp" aria-hidden="true"><label>Website<input type="text" id="cngW" tabindex="-1" autocomplete="off"></label></div>' +
    '<p class="err" id="cngErr" role="alert"></p>' +
    '<button class="go" type="submit">Continue</button>' +
    (ALLOW_SKIP ? '<button class="skip" type="button" id="cngS">Skip for now</button>' : '') +
    '<p class="s" style="margin-top:12px">We keep this in a private list that only Cradle North can see, and never sell or share it. Your tracker entries and calculator numbers still stay on your phone. <a href="' + root + 'about/#privacy">Privacy note</a></p>' +
    '</form>';
  document.body.appendChild(wrap);
  const prevFocus = document.activeElement;
  const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
  const f = wrap.querySelector("form"), $ = id => wrap.querySelector("#" + id);
  const close = () => { wrap.remove(); st.remove(); document.body.style.overflow = prevOverflow; if (prevFocus && prevFocus.isConnected) prevFocus.focus(); };
  setTimeout(() => $("cngE").focus(), 50);
  // Keep keyboard focus inside the form.
  wrap.addEventListener("keydown", e => {
    if (e.key === "Escape" && ALLOW_SKIP){ e.stopPropagation(); remember("skipped"); close(); return; } // stop here, so Escape does not also close a form underneath
    if (e.key !== "Tab") return;
    const els = [...f.querySelectorAll("input:not([tabindex='-1']),button,a")]; const a = els[0], z = els[els.length - 1];
    if (e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
  });
  if (ALLOW_SKIP) $("cngS").onclick = () => { remember("skipped"); close(); };
  f.addEventListener("submit", e => {
    e.preventDefault();
    const email = $("cngE").value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ $("cngErr").textContent = "Please enter a valid email address."; $("cngE").focus(); return; }
    const q = new URLSearchParams(location.search), btn = f.querySelector(".go");
    const consent = $("cngK").checked;
    const data = { site: "cradle-north", email, name: $("cngN").value.trim(), baby_month: $("cngB").value, city: $("cngC").value.trim(),
      consent, consent_text: consent ? CONSENT_TEXT : "", tool: document.title, page: location.pathname, referrer: document.referrer,
      utm_source: q.get("utm_source") || "", utm_medium: q.get("utm_medium") || "", utm_campaign: q.get("utm_campaign") || "", website: $("cngW").value };
    btn.disabled = true; btn.textContent = "Sending…"; $("cngErr").textContent = "";
    fetch(ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })
      .then(() => { remember("joined"); close(); })
      .catch(() => { btn.disabled = false; btn.textContent = "Continue"; $("cngErr").textContent = "That didn't go through. Check your connection and try again."; });
  });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", open); else open();
})();
