import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root
BASE='https://rishirajeshshah.github.io/Cradle-North/'
NAV=[('tracker/','Tracker'),('child-care-finder/','Child care'),('parental-leave-calculator/','Leave pay'),('child-benefit-calculator/','Child benefit'),('resp-calculator/','RESP'),('daycare-cost-calculator/','Daycare cost')]
def page(path,title,desc,body,script=''):
    depth=path.count('/')
    root='../'*depth if depth else './'
    # The sign-up form (assets/gate.js) shows on tool pages only, not on the home or about page.
    # It must never cover the warning signs page: a worried parent needs 911 and 811 right away.
    gate='' if path in ('','about/','when-to-call-the-doctor/') else f'<script src="{root}assets/gate.js" defer></script>\n'
    nav=''.join(f'<a href="{root}{h}"{" aria-current=\"page\"" if h==path else ""}>{t}</a>' for h,t in NAV)
    html=f'''<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{BASE}{path}">
<link rel="cn-root" href="{root}">
<link rel="icon" href="{root}tracker/icon.svg" type="image/svg+xml">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{root}assets/site.css">
</head>
<body>
<div class="top"><a class="brand" href="{root}"><img src="{root}tracker/icon-192.png" alt="">Cradle North</a><nav class="nav" aria-label="Tools">{nav}</nav></div>
<main>
{body}
</main>
<footer>Cradle North is free general information for parents in Ontario, made by a Toronto parent. It is not medical, legal, tax or financial advice; check official sources before you decide. Figures last checked are shown on each tool. <a href="{root}about/">About and sources</a></footer>
<script src="{root}assets/site.js"></script>
{gate}{script}
</body>
</html>
'''
    d=os.path.join(R,path); os.makedirs(d,exist_ok=True)
    open(os.path.join(d,'index.html'),'w').write(html)

# ---------- home ----------
page('','Cradle North: free tools for new parents in Ontario','Free tools for new parents in Ontario: a baby tracker, a licensed child care finder, and calculators for parental leave pay, the Canada Child Benefit, RESP grants and daycare costs.','''
<h1>Free tools for new parents in Ontario</h1>
<p class="lead">Track your baby's day, find licensed child care, and work out your leave pay and benefits. No ads, and what you type into the tools stays on your phone.</p>
<div class="grid">
  <a class="tool" href="tracker/"><span class="ico">🍼</span><b>Baby tracker</b><span>Feeds with a pause-able timer, bottles, pumping, diapers with daily targets, and sleep.</span></a>
  <a class="tool" href="child-care-finder/"><span class="ico">🏫</span><b>Child care finder</b><span>Every licensed child care centre in Ontario, from the province's own monthly list.</span></a>
  <a class="tool" href="parental-leave-calculator/"><span class="ico">🗓</span><b>Parental leave pay</b><span>Estimate your weekly EI maternity and parental benefits, standard or extended.</span></a>
  <a class="tool" href="child-benefit-calculator/"><span class="ico">💵</span><b>Canada Child Benefit</b><span>See roughly what you could get each month based on family income.</span></a>
  <a class="tool" href="resp-calculator/"><span class="ico">🎓</span><b>RESP grant</b><span>How much free government money your RESP could collect, and what it might grow to.</span></a>
  <a class="tool" href="baby-vaccine-schedule/"><span class="ico">🩹</span><b>Vaccine schedule</b><span>Ontario's routine vaccines from 2 to 18 months, with the dates for your baby.</span></a>
  <a class="tool" href="when-to-call-the-doctor/"><span class="ico">📞</span><b>When to call the doctor</b><span>Warning signs in newborns, and when to call 911, your doctor or 811.</span></a>
  <a class="tool" href="daycare-cost-calculator/"><span class="ico">🧮</span><b>Daycare cost</b><span>Compare a $22-a-day spot with what you pay now, by month and by year.</span></a>
</div>
<div class="card" style="margin-top:14px"><h2>Just had a baby?</h2><p>See <a href="after-birth/">what to apply for after the birth</a>: birth registration, health card, Canada Child Benefit and EI, with the official link for each.</p></div>
''')

# ---------- EI ----------
# The common questions below are filled in from data/rates.json when this script runs,
# so re-run it whenever the EI figures change.
import json
E=json.load(open(os.path.join(R,'data','rates.json')))['ei']
def _m(x): return '${:,.0f}'.format(x)
_std_pct=round(E['standard_rate']*100); _ext_pct=round(E['extended_rate']*100)
_std_total=E['standard_max_weekly']*E['standard_parental_weeks_one_parent']
_ext_total=E['extended_max_weekly']*E['extended_parental_weeks_one_parent']
EI_FAQ=f'''<div class="card"><h2>Common questions</h2>
<h3>How much is EI parental leave pay in {E['year']}?</h3>
<p>Standard parental benefits pay {_std_pct}% of your average insurable weekly earnings, up to {_m(E['standard_max_weekly'])} a week. Extended parental benefits pay {_ext_pct}%, up to {_m(E['extended_max_weekly'])} a week. Maternity benefits use the standard rate and maximum.</p>
<h3>How many weeks of parental leave can I get?</h3>
<p>One parent can get up to {E['standard_parental_weeks_one_parent']} weeks of standard or up to {E['extended_parental_weeks_one_parent']} weeks of extended parental benefits. When two parents share, they get {E['standard_parental_weeks_shared_total']-E['standard_parental_weeks_one_parent']} more weeks of standard or {E['extended_parental_weeks_shared_total']-E['extended_parental_weeks_one_parent']} more weeks of extended, for up to {E['standard_parental_weeks_shared_total']} or {E['extended_parental_weeks_shared_total']} weeks in total.</p>
<h3>Does extended leave pay more in total?</h3>
<p>Only a little, and over a much longer time. For one parent at the maximum, {E['standard_parental_weeks_one_parent']} standard weeks add up to about {_m(_std_total)} before tax, and {E['extended_parental_weeks_one_parent']} extended weeks add up to about {_m(_ext_total)}. Below the maximum, the difference depends on your pay. Use the calculator above with your own numbers.</p>
<p class="small">Source: <a href="{E['source']}">EI maternity and parental benefits: how much you could receive</a>, Service Canada. Figures last checked {E['checked']}.</p></div>
'''
page('parental-leave-calculator/',f"EI maternity and parental leave pay calculator for Ontario ({E['year']})",f"Estimate weekly EI maternity and parental benefits in {E['year']}: standard ({_std_pct}%, up to {_m(E['standard_max_weekly'])} a week) or extended ({_ext_pct}%, up to {_m(E['extended_max_weekly'])}), and the total over your leave.",'''
<h1>Parental leave pay calculator</h1>
<p class="lead">Estimate your weekly Employment Insurance (EI) maternity and parental benefits before tax.</p>
<div class="card">
  <label>Your yearly pay before tax ($)<input id="pay" inputmode="decimal" placeholder="65000"></label>
  <label style="margin-bottom:4px" id="matL">Are you the birth parent?</label>
  <div class="seg" id="mat" role="group" aria-labelledby="matL"><button data-v="yes" aria-pressed="true">Yes, include maternity</button><button data-v="no" aria-pressed="false">No</button></div>
  <label style="margin-bottom:4px" id="optL">Parental option</label>
  <div class="seg" id="opt" role="group" aria-labelledby="optL"><button data-v="standard" aria-pressed="true">Standard</button><button data-v="extended" aria-pressed="false">Extended</button></div>
  <label>Parental weeks you will take<input id="weeks" inputmode="numeric" placeholder="35"></label>
  <p class="small" id="weeksHint"></p>
  <div class="result" aria-live="polite">
    <div class="big" id="weekly">$0</div><p id="weeklyLabel">a week before tax</p>
    <ul class="facts" id="facts"></ul>
  </div>
</div>
<div class="card"><h2>How this works</h2>
<p>EI pays a share of your average insurable weekly earnings, up to a weekly maximum. Standard parental is spread over fewer weeks at a higher rate; extended is spread over more weeks at a lower rate. You choose one option for both parents.</p>
<p class="small" id="src"></p>
<p class="small">This is an estimate. Service Canada uses your best weeks of insurable earnings in the qualifying period, so your real amount can differ. Benefits are taxable. Employer top-ups are not included. You can also try the <a href="https://www.canada.ca/en/services/benefits/ei/ei-maternity-parental/benefit-amount.html">official estimator</a>.</p></div>
<div class="card"><h2>Ready to apply?</h2><p>Our guide <a href="../after-birth/">after your baby is born</a> lists what to apply for and in what order: birth registration, health card, Canada Child Benefit and EI, with the official link for each.</p></div>
'''+EI_FAQ,'''<script>
CN.rates().then(R => { const E = R.ei; let mat = "yes", opt = "standard";
CN.remember(["pay","weeks"]);
function run(){
  const pay = CN.num(document.getElementById("pay")), weekly = pay / 52;
  const rate = opt === "standard" ? E.standard_rate : E.extended_rate, cap = opt === "standard" ? E.standard_max_weekly : E.extended_max_weekly;
  const maxOne = opt === "standard" ? E.standard_parental_weeks_one_parent : E.extended_parental_weeks_one_parent;
  const maxShared = opt === "standard" ? E.standard_parental_weeks_shared_total : E.extended_parental_weeks_shared_total;
  const box = document.getElementById("weeks"); box.placeholder = maxOne;
  const w = /[0-9]/.test(box.value) ? Math.min(CN.num(box), maxOne) : maxOne;  // blank means the most one parent can take; 0 means none
  document.getElementById("weeksHint").textContent = "One parent can take up to " + maxOne + " weeks. Two parents sharing can take up to " + maxShared + " weeks in total.";
  const par = Math.min(weekly * rate, cap), matW = Math.min(weekly * E.standard_rate, E.standard_max_weekly);
  const matWeeks = mat === "yes" ? E.maternity_weeks : 0;
  document.getElementById("weekly").textContent = CN.money(Math.round(mat === "yes" ? matW : par));
  document.getElementById("weeklyLabel").textContent = mat === "yes" ? "a week before tax during maternity leave" : "a week before tax during parental leave";
  const total = matW * matWeeks + par * w;
  const f = [];
  if (mat === "yes") f.push(["Maternity, " + matWeeks + " weeks", CN.money(Math.round(matW)) + "/week"]);
  f.push(["Parental (" + opt + "), " + w + " weeks", CN.money(Math.round(par)) + "/week"]);
  f.push(["Total over " + (matWeeks + w) + " weeks", CN.money(Math.round(total))]);
  f.push(["Unpaid waiting period", E.waiting_weeks + " week"]);
  if (weekly * rate > cap) f.push(["Your pay is above the cap", "max " + CN.money(cap) + "/week"]);
  document.getElementById("facts").innerHTML = f.map(x => "<li><span>" + x[0] + "</span><b>" + x[1] + "</b></li>").join("");
  document.getElementById("src").innerHTML = E.year + " figures: " + Math.round(E.standard_rate*100) + "% up to " + CN.money(E.standard_max_weekly) + " a week (standard), " + Math.round(E.extended_rate*100) + "% up to " + CN.money(E.extended_max_weekly) + " (extended). Last checked " + E.checked + ' against <a href="' + E.source + '">Service Canada</a>.';
}
CN.seg(document.getElementById("mat"), v => { mat = v; run(); });
CN.seg(document.getElementById("opt"), v => { opt = v; document.getElementById("weeks").value = ""; run(); });
["pay","weeks"].forEach(id => document.getElementById(id).addEventListener("input", run)); run(); });
</script>''')

# ---------- CCB ----------
page('child-benefit-calculator/','Canada Child Benefit calculator for Ontario families','Estimate your monthly Canada Child Benefit (CCB) from your family net income and your children\'s ages.','''
<h1>Canada Child Benefit calculator</h1>
<p class="lead">Estimate your tax-free monthly Canada Child Benefit (CCB) from your family income.</p>
<div class="card">
  <label>Family net income for the year ($)<input id="inc" inputmode="decimal" placeholder="90000"></label>
  <p class="small" style="margin-top:-8px">Use line 23600 of both parents' tax returns, added together.</p>
  <div class="row2">
    <label>Children under 6<input id="u6" inputmode="numeric" value="1"></label>
    <label>Children aged 6 to 17<input id="o6" inputmode="numeric" value="0"></label>
  </div>
  <div class="result" aria-live="polite"><div class="big" id="monthly">$0</div><p>a month, tax-free</p><ul class="facts" id="facts"></ul></div>
</div>
<div class="card"><h2>How this works</h2>
<p>Each child gets a maximum yearly amount, which is higher before age 6. Above a family income threshold, the benefit is reduced by a percentage that depends on how many children you have.</p>
<p class="small" id="src"></p>
<p class="small">An estimate only. It leaves out the Child Disability Benefit and the Ontario Child Benefit. Apply when your baby is born, usually through the birth registration. The CRA has an <a href="https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-family-benefits-calculator.html">official calculator</a>.</p></div>
<div class="card"><h2>How to apply</h2><p>The easiest way to apply for the CCB is to tick the child benefits option when you register the birth online. Our guide <a href="../after-birth/">after your baby is born</a> walks through it step by step, with the official link for each form.</p></div>
''','''<script>
CN.rates().then(R => { const C = R.ccb; CN.remember(["inc","u6","o6"]);
function run(){
  const inc = CN.num(document.getElementById("inc")), a = Math.floor(CN.num(document.getElementById("u6"))), b = Math.floor(CN.num(document.getElementById("o6")));
  const n = a + b, max = a * C.max_under_6 + b * C.max_6_to_17;
  let red = 0;
  if (n > 0){ const r = C.rates[String(Math.min(n,4))];
    if (inc > C.threshold_2) red = r.base_2 + r.rate_2 * (inc - C.threshold_2);
    else if (inc > C.threshold_1) red = r.rate_1 * (inc - C.threshold_1); }
  const yr = Math.max(0, max - red);
  document.getElementById("monthly").textContent = CN.money(yr / 12, 2);
  document.getElementById("facts").innerHTML = [["Yearly total", CN.money(Math.round(yr))],["Maximum before income reduction", CN.money(max)],["Reduction for your income", "- " + CN.money(Math.round(Math.min(red, max)))]].map(x => "<li><span>" + x[0] + "</span><b>" + x[1] + "</b></li>").join("");
  document.getElementById("src").innerHTML = "Benefit year " + C.benefit_year + ": up to " + CN.money(C.max_under_6) + " per child under 6 and " + CN.money(C.max_6_to_17) + " per child 6 to 17. Last checked " + C.checked + ' against the <a href="' + C.source + '">CRA</a>.';
}
["inc","u6","o6"].forEach(id => document.getElementById(id).addEventListener("input", run)); run(); });
</script>''')

# ---------- RESP ----------
page('resp-calculator/','RESP grant calculator: how much free money your child can get','See how much Canada Education Savings Grant (CESG) your RESP contributions earn each year, and an example of what the RESP could grow to by age 18.','''
<h1>RESP grant calculator</h1>
<p class="lead">The government adds a grant to what you save in a Registered Education Savings Plan (RESP). See how much you would collect.</p>
<div class="card">
  <div class="row2">
    <label>You save each month ($)<input id="m" inputmode="decimal" value="208"></label>
    <label>Child's age today<input id="age" inputmode="numeric" value="0"></label>
  </div>
  <label>Example yearly growth (%)<input id="g" inputmode="decimal" value="4"></label>
  <div class="result" aria-live="polite"><div class="big" id="grant">$0</div><p id="grantLabel">in grants each year</p><ul class="facts" id="facts"></ul><p class="small" id="limit"></p></div>
</div>
<div class="card"><h2>How this works</h2>
<p>The basic grant matches a share of each year's contribution, up to a yearly and a lifetime maximum. Saving about $208 a month ($2,500 a year) collects the full basic grant. Families with lower incomes can get an extra grant and the Canada Learning Bond, which this page does not include.</p>
<p class="small" id="src"></p>
<p class="small">Growth is an example, not a forecast or advice. Grants stop after the year the child turns 17.</p></div>
''','''<script>
CN.rates().then(R => { const G = R.cesg; CN.remember(["m","age","g"]);
function run(){
  const yearly = CN.num(document.getElementById("m")) * 12, age = Math.floor(CN.num(document.getElementById("age"))), g = (/^\\s*[-\\u2212]/.test(document.getElementById("g").value) ? -1 : 1) * CN.num(document.getElementById("g")) / 100;  // keep a minus sign: a negative growth example is allowed
  // Grants stop after the year the child turns last_eligible_age (17), so an older child gets none.
  const grantYr = age > G.last_eligible_age ? 0 : Math.min(yearly * G.basic_rate, G.annual_contribution_for_max * G.basic_rate);
  // Savings stop at the lifetime contribution limit, and the grant only matches what actually goes in.
  let bal = 0, grants = 0, contrib = 0, fullAt = null;
  for (let a = age; a < 18; a++){
    const put = Math.min(yearly, G.lifetime_contribution_limit - contrib), add = Math.min(grantYr, put * G.basic_rate, G.lifetime_max - grants);
    if (put < yearly && fullAt === null) fullAt = a;
    grants += add; contrib += put; bal = (bal + put + add) * (1 + g);
  }
  document.getElementById("limit").textContent = fullAt === null ? "" : "At this pace you reach the " + CN.money(G.lifetime_contribution_limit) + " lifetime limit on RESP savings for one child at about age " + fullAt + ". This estimate stops adding savings and grants there. Going over the limit is taxed.";
  document.getElementById("grant").textContent = CN.money(Math.round(grantYr));
  document.getElementById("grantLabel").textContent = age > G.last_eligible_age ? "in grants: the grant stops after the year a child turns " + G.last_eligible_age : "in grants each year";
  document.getElementById("facts").innerHTML = [["Your savings to age 18", CN.money(Math.round(contrib))],["Grants to age 18", CN.money(Math.round(grants))],["Example value at 18", CN.money(Math.round(bal))]].map(x => "<li><span>" + x[0] + "</span><b>" + x[1] + "</b></li>").join("");
  document.getElementById("src").innerHTML = "Basic grant: " + Math.round(G.basic_rate*100) + "% of up to " + CN.money(G.annual_contribution_for_max) + " a year, up to " + CN.money(G.annual_max_with_carry_forward) + " a year with unused room, and " + CN.money(G.lifetime_max) + " per child in total. Last checked " + G.checked + '. <a href="' + G.source_contribution_limit + '">Savings limit</a>: ' + CN.money(G.lifetime_contribution_limit) + " per child, checked " + G.contribution_limit_checked + ".";
}
["m","age","g"].forEach(id => document.getElementById(id).addEventListener("input", run)); run(); });
</script>''')

# ---------- Daycare ----------
page('daycare-cost-calculator/','Daycare cost calculator for Ontario: $22 a day vs what you pay now','Compare the cost of a $22-a-day licensed child care spot in Ontario with your current daily fee, by month and by year.','''
<h1>Daycare cost calculator</h1>
<p class="lead">Licensed centres in Ontario's $10-a-day program charge parents at most $22 a day. Compare that with what you pay or were quoted.</p>
<div class="card">
  <div class="row2">
    <label>Days a week in care<input id="d" inputmode="numeric" value="5"></label>
    <label>Your current or quoted daily fee ($)<input id="fee" inputmode="decimal" placeholder="70"></label>
  </div>
  <div class="result" aria-live="polite"><div class="big" id="save">$0</div><p>a year saved with a capped spot</p><ul class="facts" id="facts"></ul></div>
</div>
<div class="card"><h2>Good to know</h2>
<p>Spots at the capped fee are in high demand, and waitlists are long in many cities. Join several waitlists early, and check whether a centre takes part in the program before you sign. Use the <a href="../child-care-finder/">child care finder</a> to see licensed centres near you.</p>
<p class="small" id="src"></p></div>
''','''<script>
CN.rates().then(R => { const D = R.daycare; CN.remember(["d","fee"]);
function run(){
  const d = Math.min(7, CN.num(document.getElementById("d"))), fee = CN.num(document.getElementById("fee")), cap = D.ontario_cwelcc_daily_cap;
  const days = d * 52, capYr = days * cap, curYr = days * fee;
  document.getElementById("save").textContent = CN.money(Math.max(0, Math.round(curYr - capYr)));
  document.getElementById("facts").innerHTML = [["Capped spot ($" + cap + "/day)", CN.money(Math.round(capYr/12)) + "/month"],["Your fee", fee ? CN.money(Math.round(curYr/12)) + "/month" : "enter a fee"],["Days a year", days]].map(x => "<li><span>" + x[0] + "</span><b>" + x[1] + "</b></li>").join("");
  document.getElementById("src").innerHTML = "Uses Ontario's $" + cap + " daily cap. Last checked " + D.checked + ' (<a href="' + D.source + '">source</a>). Counts 52 weeks; most centres charge for statutory holidays too.';
}
["d","fee"].forEach(id => document.getElementById(id).addEventListener("input", run)); run(); });
</script>''')

# ---------- Finder ----------
page('child-care-finder/','Ontario licensed child care finder','Search every licensed child care centre and home child care agency in Ontario by city, name or postal code, from the province\'s monthly open data.','''
<h1>Licensed child care finder</h1>
<p class="lead">Search every licensed child care centre in Ontario. The list comes from the province's open data and is refreshed every month.</p>
<div class="card">
  <label>City, postal code or centre name<input id="q" type="search" placeholder="e.g. Etobicoke, M9W or Little Sprouts" autocomplete="off"></label>
  <p class="small" style="margin-top:-8px">Type your postal code to see every licensed location in your postal area, with the most similar codes first.</p>
  <label>Type<select id="type"><option value="">All types</option></select></label>
  <label>Program<select id="opt"><option value="">Any program</option><option value="full day">Full day (6 hours or more)</option><option value="half day">Half day (under 6 hours)</option><option value="before school">Before school</option><option value="after school">After school</option><option value="extended hours">Extended hours (over 12 hours)</option><option value="flexible hours">Flexible hours (shifts, evenings)</option><option value="weekend">Weekend</option><option value="overnight">Overnight</option></select></label>
  <p class="small" id="status">Loading the list…</p>
</div>
<ul class="list" id="results" aria-live="polite"></ul>
<div class="card"><h2>Before you call a centre</h2>
<p>Ask whether they take part in the $10-a-day program, how long the waitlist is for your baby's age group, and whether they charge a waitlist fee. Compare costs with the <a href="../daycare-cost-calculator/">daycare cost calculator</a>.</p>
<p class="small">Data: <a href="https://data.ontario.ca/en/dataset/licensed-child-care-facilities-in-ontario">Licensed child care facilities in Ontario</a>, Ontario Ministry of Education, Open Government Licence – Ontario. Always confirm details with the centre.</p></div>
''','''<script>
(function(){
const root = document.querySelector('link[rel="cn-root"]').href;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let rows = [];
// Compare plain letters only, so "St. Catharines" finds "St Catharines", "ecole" finds "École", and curly apostrophes from phone keyboards match.
const plain = s => String(s == null ? "" : s).normalize("NFD").replace(/[\\u0300-\\u036f'\u2018\u2019`]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
fetch(new URL("data/childcare.json", root)).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  rows = d.rows || [];
  rows.forEach(r => { r.find = plain([r.name, r.address, r.city, r.postal].join(" ")) + " " + String(r.postal || "").replace(/\\s/g, "").toLowerCase(); });
  const types = [...new Set(rows.map(r => r.type).filter(Boolean))].sort();
  document.getElementById("type").innerHTML += types.map(t => '<option>' + esc(t) + '</option>').join("");
  document.getElementById("status").textContent = rows.length.toLocaleString() + " licensed locations · list from " + d.period + " · updated " + d.updated;
  CN.remember(["q"]); run();
}).catch(() => { document.getElementById("status").textContent = "The list is being prepared. It is refreshed automatically each month, so please check back soon."; });
function run(){
  const q = plain(document.getElementById("q").value), t = document.getElementById("type").value, o = document.getElementById("opt").value;
  const out = document.getElementById("results");
  if (q.length < 2){ out.innerHTML = ""; return; }
  const keep = r => (!t || r.type === t) && (!o || String(r.option || "").toLowerCase().includes(o));
  const item = r => '<li><b>' + esc(r.name) + '</b><span>' + esc([r.address, r.city, r.postal].filter(Boolean).join(", ")) + '</span><br><span>' + esc([r.type, r.option, r.language].filter(Boolean).join(" · ")) + '</span></li>';
  // A postal code or its first three characters (the area, e.g. "M9W") lists every centre in that area,
  // closest-looking codes first. No location permission is needed.
  const pc = q.replace(/\\s/g, "").toUpperCase();
  if (/^[A-Z]\\d[A-Z](\\d([A-Z]\\d?)?)?$/.test(pc)){
    const fsa = pc.slice(0, 3), pcOf = r => String(r.postal || "").replace(/\\s/g, "").toUpperCase();
    const same = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
    let area = rows.filter(r => keep(r) && pcOf(r).slice(0, 3) === fsa), note = "", wide = false;
    if (!area.length){ area = rows.filter(r => keep(r) && pcOf(r).slice(0, 2) === fsa.slice(0, 2)); wide = true; }
    area.sort((a, b) => same(pcOf(b), pc) - same(pcOf(a), pc) || pcOf(a).localeCompare(pcOf(b)) || a.name.localeCompare(b.name));
    if (wide) note = area.length ? "No licensed locations in postal area " + fsa + ". Showing areas that start with " + fsa.slice(0, 2) + ", which may not be close by." : "";
    else note = area.length.toLocaleString() + (area.length === 1 ? " licensed location" : " licensed locations") + " in postal area " + fsa + (pc.length > 3 ? ", most similar postal codes first" : "") + (area.length > 60 ? ". Showing the first 60." : ".");
    if (area.length){ out.innerHTML = '<li class="note"><span>' + esc(note) + '</span></li>' + area.slice(0, 60).map(item).join(""); return; }
  }
  const words = q.split(" ");
  const hits = rows.filter(r => keep(r) && words.every(w => r.find.includes(w)));
  const more = hits.length > 60 ? '<li class="note"><span>Showing the first 60 of ' + hits.length.toLocaleString() + ' licensed locations. Add a street, centre name or postal area to narrow it down.</span></li>' : "";
  out.innerHTML = hits.length ? more + hits.slice(0, 60).map(item).join("") : '<li><span>No matches. ' + (o ? 'Try "Any program", or a shorter search.' : 'Try a shorter search, like the first part of a postal code.') + '</span></li>';
}
document.getElementById("q").addEventListener("input", run);
document.getElementById("type").addEventListener("change", run);
document.getElementById("opt").addEventListener("change", run);
})();
</script>''')

# ---------- Guide: after the birth ----------
# Every fact below is from the official page linked beside it, read 2026-12-07.
# The fact-check agent should recheck these links when it runs.
page('after-birth/','After your baby is born in Ontario: birth registration, health card, CCB and EI','What to do after a birth in Ontario: register the birth within 30 days, get your baby a health card, apply for the Canada Child Benefit and claim EI maternity and parental benefits.','''
<h1>After your baby is born: what to apply for</h1>
<p class="lead">Four things most Ontario parents need to do in the first weeks, in plain language, with the official page for each. Last checked 2026-12-07.</p>
<div class="card"><h2>1. Register the birth (within 30 days)</h2>
<p>Ontario asks you to register your baby's birth within 30 days. Registering online is free for babies under 12 months, and all parents must be present to certify the birth.</p>
<p>The online newborn bundle lets you apply for five things at once: the birth registration, a birth certificate, your baby's Social Insurance Number (SIN), Canada child benefits (including Ontario's child benefits), and a referral for education savings. The SIN, child benefits and the referral cost nothing. The birth certificate has a fee.</p>
<p class="small">Source: <a href="https://www.ontario.ca/page/register-birth-new-baby">Register a birth (new baby)</a>, ontario.ca</p></div>
<div class="card"><h2>2. Get your baby an Ontario health card</h2>
<p>A baby born in an Ontario hospital, or with a registered midwife, does not get a health card automatically. Staff or your midwife should give you the Ontario Health Coverage Infant Registration form. They send the top part for you. Keep the bottom part: it shows your baby's health number until the card arrives in the mail, within 8 weeks.</p>
<p>If you did not get the form, or your baby was born somewhere else, apply at a ServiceOntario centre.</p>
<p class="small">Source: <a href="https://www.ontario.ca/page/apply-ohip-and-get-health-card">Apply for OHIP and get a health card</a>, ontario.ca</p></div>
<div class="card"><h2>3. Apply for the Canada Child Benefit</h2>
<p>The easiest way is to tick the child benefits option when you register the birth online (step 1). If you missed it, apply in your CRA account under "Benefits and credits", or by mail with form RC66.</p>
<p>Want a rough monthly amount first? Try the <a href="../child-benefit-calculator/">Canada Child Benefit calculator</a>.</p>
<p class="small">Source: <a href="https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-apply.html">How to apply for the CCB</a>, Canada Revenue Agency</p></div>
<div class="card"><h2>4. Claim EI maternity and parental benefits</h2>
<p>Apply online as soon as you stop working. If you apply more than 4 weeks after your last day of work, you may lose benefits. Do not wait for your Record of Employment: apply first and send documents after. You will need your SIN and the names and addresses of your employers from the past 52 weeks.</p>
<p>Maternity benefits can start as early as 12 weeks before your due date. Estimate your weekly pay with the <a href="../parental-leave-calculator/">parental leave pay calculator</a>.</p>
<p class="small">Source: <a href="https://www.canada.ca/en/services/benefits/ei/ei-maternity-parental/apply.html">EI maternity and parental benefits: Apply</a>, Service Canada</p></div>
<div class="card"><h2>Next: vaccines</h2>
<p>The first routine vaccines are at 2 months. See the <a href="../baby-vaccine-schedule/">baby vaccine schedule</a> with the dates for your baby. It also helps to know <a href="../when-to-call-the-doctor/">when to call the doctor or 911</a>.</p></div>
<div class="card"><h2>Next: child care and savings</h2>
<p>Many families join child care waitlists early. Search every licensed centre with the <a href="../child-care-finder/">child care finder</a>, and see what an RESP could collect in grants with the <a href="../resp-calculator/">RESP calculator</a>.</p>
<p class="small">This is general information, not legal or financial advice. Rules can change, so check the official page before you apply.</p></div>
''')

# ---------- Vaccine schedule ----------
# The schedule comes from data/health.json, so re-run this script whenever it changes.
V=json.load(open(os.path.join(R,'data','health.json')))['vaccines']
VISITS=''.join(f'''<div class="card" data-months="{v['months']}"><h2>{v['months']} months</h2><p class="due" hidden></p>
<ul>{''.join(f"<li><b>{x['name']}</b>: {x['protects']}</li>" for x in v['vaccines'])}</ul></div>
''' for v in V['visits'])
page('baby-vaccine-schedule/','Baby vaccine schedule in Ontario: 2 to 18 months, with your dates','The routine vaccines Ontario offers babies and toddlers at 2, 4, 6, 12, 15 and 18 months. Enter a birth date to see when each visit is due.','''
<h1>Baby vaccine schedule in Ontario</h1>
<p class="small">General information, not medical advice. If you're worried about your baby, call your doctor or Health811 (dial 811). In an emergency, call 911.</p>
<p class="lead">Ontario's routine vaccines from 2 to 18 months. Add your baby's birth date to see when each visit is due.</p>
<div class="card">
  <label style="margin:0">Baby's birth date<input id="birth" type="date"></label>
  <p class="small" id="birthNote" style="margin-bottom:0">Stays on this phone. It is never sent to us.</p>
  <div class="result" id="next" aria-live="polite" hidden></div>
</div>
'''+VISITS+f'''<div class="card"><h2>Also offered</h2>
<ul><li><b>Flu and COVID-19</b>: recommended every fall for everyone aged 6 months and older.</li>
<li><b>RSV</b>: available for eligible infants and some high-risk children. Ask your doctor, midwife or public health unit whether your baby can get it.</li></ul></div>
<div class="card"><h2>Keep the record</h2>
<p>Parents must give their child's vaccine records to their local public health unit, and update them after each new dose. Licensed child care centres also need your child's vaccines to be up to date for their age, or a valid written exemption, before your child starts.</p>
<p class="small">Source: <a href="https://www.ontario.ca/page/vaccines-babies-and-toddlers">Vaccines for babies and toddlers</a>, ontario.ca</p></div>
<div class="card"><h2>Where this comes from</h2>
<p class="small">Schedule: <a href="{V['source']}">Ontario's routine immunization schedule</a>, ontario.ca, and the <a href="{V['source_national']}">provincial and territorial vaccination schedule</a>, Public Health Agency of Canada. Last checked {V['checked']}. This is the routine schedule. Your doctor or nurse can tell you what applies to your baby, and what to do if a visit was missed.</p></div>
''','''<script>
(function(){
const box = document.getElementById("birth"), next = document.getElementById("next"), cards = [...document.querySelectorAll("[data-months]")];
CN.remember(["birth"]);
// Use the birth date already saved in the tracker on this phone, if there is one. It is only read, never changed.
if (!box.value) try { const b = (JSON.parse(localStorage.getItem("cradlenorth.tracker.v2") || "{}").settings || {}).birth; if (b){ box.value = b; document.getElementById("birthNote").textContent = "Filled in from your tracker. Stays on this phone and is never sent to us."; } } catch(e){}
const fmt = d => d.toLocaleDateString("en-CA", { month: "long", day: "numeric", year: "numeric" });
function run(){
  const p = box.value.split("-").map(Number), ok = p.length === 3 && p[0] >= 2000 && p[0] < 2100;
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let upcoming = null;
  cards.forEach(c => {
    const m = Number(c.dataset.months), el = c.querySelector(".due"); el.hidden = !ok; if (!ok) return;
    // Day 0 of the month after is the last day of the due month, so August 31 plus 6 months is February 28, not March 3.
    const last = new Date(p[0], p[1] + m, 0).getDate(), due = new Date(p[0], p[1] - 1 + m, Math.min(p[2], last));
    el.innerHTML = "Turns " + m + " months on <b>" + fmt(due) + "</b>";
    if (!upcoming && due >= today) upcoming = { m, due };
  });
  next.hidden = !ok;
  if (ok) next.innerHTML = upcoming ? "<p>Next visit: <b>" + upcoming.m + " months</b>, from " + fmt(upcoming.due) + "</p>" : "<p>Your child is past the 18-month visit. The next routine vaccines are at 4 to 6 years.</p>";
}
box.addEventListener("input", run); run();
})();
</script>''')

# ---------- When to call the doctor ----------
# Every sign comes from data/health.json, which closely follows the official pages linked beside each list.
W=json.load(open(os.path.join(R,'data','health.json')))['warning_signs']
def _signs(k): return '<ul>'+''.join(f'<li>{x}</li>' for x in W[k])+'</ul>'
_guide=f'<a href="{W["source"]}">Your guide to postpartum health and caring for your baby</a>, Public Health Agency of Canada'
page('when-to-call-the-doctor/','When to call the doctor or 911 for a newborn in Ontario','Warning signs in newborns from Canadian health sources: when to call 911, when to call your doctor, and how to reach a nurse at Health811 day or night.',f'''
<h1>When to call the doctor or 911</h1>
<p class="small">General information, not medical advice. If you're worried about your baby, call your doctor or Health811 (dial 811). In an emergency, call 911.</p>
<p style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="tel:911" style="flex:1 1 200px;background:var(--alert)">Call 911</a><a class="btn" href="tel:811" style="flex:1 1 200px">Call 811 (nurse, 24/7)</a></p>
<div class="card" id="call911"><h2>Call 911 if your baby</h2>
{_signs('call_911')}
<p>Also call 911 any time you think your baby needs medical help immediately.</p>
<p class="small">Source: {_guide}</p></div>
<div class="card" id="callDoctor"><h2>Call your health care provider if your baby</h2>
{_signs('call_provider')}
<p><b>Fever under 3 months:</b> contact your health care provider right away. The Canadian Paediatric Society says these babies should be seen urgently.</p>
<p class="small">Sources: {_guide}, and <a href="{W['source_fever']}">Fever and temperature taking</a>, Canadian Paediatric Society</p></div>
<div class="card"><h2>Yellow skin (jaundice)</h2>
<p>Jaundice turns a baby's skin and the whites of the eyes yellow. It may appear 1 to 4 days after birth. After you leave the hospital, call your doctor if your baby:</p>
{_signs('jaundice')}
<p class="small">Source: <a href="{W['source_jaundice']}">Jaundice in newborns</a>, Canadian Paediatric Society</p></div>
<div class="card"><h2>Signs of dehydration</h2>
<p>Call your doctor if your baby has signs of dehydration, such as:</p>
{_signs('dehydration')}
<p>The <a href="../tracker/">baby tracker</a> can count wet diapers for you.</p>
<p class="small">Source: <a href="{W['source_dehydration']}">Common infections and your child</a>, Canadian Paediatric Society</p></div>
<div class="card"><h2>Not sure, or it's the middle of the night?</h2>
<p>Call 811 to talk to a registered nurse at Health811, day or night. It's free and confidential.</p>
<p class="small">Source: <a href="{W['source_health811']}">Your health</a>, ontario.ca</p></div>
<div class="card"><h2>This is not a complete list</h2>
<p>When in doubt, call your health care provider or get emergency medical care.</p>
<p class="small">Last checked {W['checked']}.</p></div>
''')

# ---------- About ----------
page('about/','About Cradle North and our sources','Who makes Cradle North, how the tools work, where every figure comes from, and how your data is handled.','''
<h1>About Cradle North</h1>
<p class="lead">Cradle North is a free set of tools for new parents in Ontario, made by a Toronto parent who wanted them for their own family.</p>
<div class="card" id="privacy"><h2>Your privacy</h2>
<p>The tracker and calculators run in your browser. What you type into them, such as feeds, diapers, income or fees, stays on your phone and is never sent to us. There are no accounts, ads or advertising trackers.</p>
<p>The first time you open a tool, we ask for your email. If you fill in that form, we keep only what you give us: your email, and if you choose, your first name, your baby's due or birth month, and your city or town. We also note which tool you opened and how you found us. We use this to understand who the tools help and, only if you tick the box, to send you a monthly email about benefit changes and new tools. You can unsubscribe from any email at any time.</p>
<p>The list is kept in a private Google Sheet that only Cradle North can see. Google may store it outside Canada. We never sell or share it. To see, change or delete what we hold about you, or to ask a privacy question, email <a href="mailto:rishirajeshshah@gmail.com">rishirajeshshah@gmail.com</a>.</p></div>
<div class="card"><h2>Where the numbers come from</h2>
<p>Every figure the calculators use lives in one <a href="../data/rates.json">rates file</a>, with the official page it came from and the date it was last checked. Automated checks compare these with official sources every week, and a person reviews any change before it goes live.</p>
<ul>
<li><a href="https://www.canada.ca/en/services/benefits/ei/ei-maternity-parental/benefit-amount.html">EI maternity and parental benefits</a>, Service Canada</li>
<li><a href="https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html">How much Canada Child Benefit you can get</a>, Canada Revenue Agency</li>
<li><a href="https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-education-savings-plans-resps/canada-education-savings-programs-cesp/canada-education-savings-grant-cesg.html">Canada Education Savings Grant</a>, Canada Revenue Agency</li>
<li><a href="https://www.ontario.ca/document/child-care-centre-licensing-manual/part-2-canada-wide-early-learning-and-child-care-cwelcc">Canada-wide child care fees ($22-a-day cap)</a>, Government of Ontario</li>
<li><a href="https://www.ontario.ca/page/ontarios-routine-immunization-schedule">Ontario's routine immunization schedule</a>, Government of Ontario</li>
<li><a href="https://www.canada.ca/en/public-health/services/child-infant-health/postpartum-health-guide.html">Your guide to postpartum health and caring for your baby</a>, Public Health Agency of Canada</li>
<li><a href="https://caringforkids.cps.ca/">Caring for Kids</a>, Canadian Paediatric Society</li>
<li><a href="https://data.ontario.ca/en/dataset/licensed-child-care-facilities-in-ontario">Licensed child care facilities in Ontario</a>, Ontario open data</li>
</ul></div>
<div class="card"><h2>Not advice</h2><p>These tools give estimates and general information. They are not medical, legal, tax or financial advice. For health questions, call your doctor, midwife or Health811 (dial 811).</p></div>
''')

# sitemap
urls=['','tracker/']+[p for p,_ in NAV if p!='tracker/']+['after-birth/','baby-vaccine-schedule/','when-to-call-the-doctor/','about/']
open(os.path.join(R,'sitemap.xml'),'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{BASE}{u}</loc></url>\n' for u in urls)+'</urlset>\n')
open(os.path.join(R,'robots.txt'),'w').write(f'User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n')
print('done')
