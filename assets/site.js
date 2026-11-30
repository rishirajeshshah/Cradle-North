// Shared helpers for Cradle North pages.
window.CN = {
  money: (n, d) => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-CA", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }),
  rates: () => fetch(new URL("data/rates.json", document.querySelector('link[rel="cn-root"]').href)).then(r => r.json()),
  num: el => { const v = parseFloat(String(el.value).replace(/[^0-9.]/g, "")); return isFinite(v) ? v : 0; },
  seg: (el, cb) => el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    el.querySelectorAll("button").forEach(o => o.setAttribute("aria-pressed", String(o === b))); cb(b.dataset.v);
  })),
  remember: (ids) => ids.forEach(id => { const el = document.getElementById(id); if (!el) return; const k = "cn." + location.pathname + "." + id;
    try { const v = localStorage.getItem(k); if (v !== null) el.value = v; } catch(e){}
    el.addEventListener("input", () => { try { localStorage.setItem(k, el.value); } catch(e){} }); })
};
