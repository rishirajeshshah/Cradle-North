// Shared helpers for Cradle North pages.
window.CN = {
  money: (n, d) => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-CA", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }),
  rates: () => fetch(new URL("data/rates.json", document.querySelector('link[rel="cn-root"]').href)).then(r => r.json()),
  // Reads the first number typed: "$65,000", "65 000" and "65k" are all 65000, and a range like "60000-70000" uses its first number.
  num: el => { const m = String(el.value).replace(/[\s,]/g, "").match(/(\d+\.?\d*|\.\d+)(k(?![a-z]))?/i), v = m ? parseFloat(m[1]) * (m[2] ? 1000 : 1) : 0; return isFinite(v) ? v : 0; },
  seg: (el, cb) => el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    el.querySelectorAll("button").forEach(o => o.setAttribute("aria-pressed", String(o === b))); cb(b.dataset.v);
  })),
  remember: (ids) => ids.forEach(id => { const el = document.getElementById(id); if (!el) return; const k = "cn." + location.pathname + "." + id;
    try { const v = localStorage.getItem(k); if (v !== null) el.value = v; } catch(e){}
    el.addEventListener("input", () => { try { localStorage.setItem(k, el.value); } catch(e){} }); })
};
