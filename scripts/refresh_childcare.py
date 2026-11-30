"""Monthly data refresh: Ontario licensed child care list -> data/childcare.json.

Runs in GitHub Actions (see .github/workflows/refresh-data.yml). No AI involved.
Source: https://data.ontario.ca/en/dataset/licensed-child-care-facilities-in-ontario
(Open Government Licence - Ontario). Uses the CKAN API to find the newest English
monthly XLSX, then maps columns by name so small header changes do not break it.
"""
import io, json, re, sys, datetime, urllib.request
from collections import Counter
import openpyxl

API = "https://data.ontario.ca/api/3/action/package_show?id=licensed-child-care-facilities-in-ontario"
OUT = "data/childcare.json"

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "cradle-north-data-refresh"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()

pkg = json.loads(get(API))["result"]
cands = [r for r in pkg["resources"]
         if (r.get("format") or "").upper() in ("XLSX", "XLS", "CSV")
         and "dictionar" not in (r.get("name") or "").lower()]
cands = [r for r in cands if "french" not in (r.get("name") or "").lower() and "français" not in (r.get("name") or "").lower()]
if not cands:
    sys.exit("No data file found in the dataset")
res = max(cands, key=lambda r: r.get("data_last_updated") or r.get("last_modified") or r.get("created") or "")
print("Using:", res.get("name"), res.get("url"))
raw = get(res["url"])

wb = openpyxl.load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
ws = wb.worksheets[0]
it = ws.iter_rows(values_only=True)
header = None
for row in it:  # find the header row (first row with several text cells)
    if row and sum(1 for c in row if isinstance(c, str) and c.strip()) >= 4:
        header = [str(c or "").strip() for c in row]
        break
if not header:
    sys.exit("Could not find a header row")
print("Columns:", header)
H = [h.lower() for h in header]

def col(*patterns, avoid=()):
    for p in patterns:
        for i, h in enumerate(H):
            if re.search(p, h) and not any(re.search(a, h) for a in avoid):
                return i
    return None

c_name = col(r"site name", r"(centre|center|agency|facility).*name", r"^name$", avoid=(r"licensee",))
c_lic = col(r"licensee")
c_type = col(r"program type", r"type")
c_status = col(r"licen[cs]e status", r"status")
c_lang = col(r"language")
c_addr = col(r"address")
c_snum = col(r"street number")
c_sname = col(r"street name")
c_stype = col(r"street type")
c_closed = col(r"closure", r"termination")
c_option = col(r"program option")
c_city = col(r"city", r"municipality", r"town")
c_post = col(r"postal")
print("Mapped:", dict(name=c_name, licensee=c_lic, type=c_type, status=c_status, language=c_lang, address=c_addr, city=c_city, postal=c_post))
if c_name is None:
    sys.exit("No name column; update the column mapping")

def v(row, i):
    if i is None or i >= len(row) or row[i] is None:
        return ""
    return re.sub(r"\s+", " ", str(row[i])).strip()

rows, seen = [], set()
for row in it:
    if not row or not v(row, c_name):
        continue
    if v(row, c_closed) or v(row, c_status).lower() == "inactive":
        continue  # closed, terminated or inactive
    addr = v(row, c_addr) or " ".join(x for x in (v(row, c_snum), v(row, c_sname), v(row, c_stype)) if x)
    rec = dict(name=v(row, c_name), licensee=v(row, c_lic), type=v(row, c_type), status=v(row, c_status),
               option=v(row, c_option), language=v(row, c_lang), address=addr.title() if addr.isupper() else addr,
               city=v(row, c_city).title() if v(row, c_city).isupper() else v(row, c_city), postal=v(row, c_post).upper())
    key = (rec["name"], rec["address"], rec["postal"])
    if key in seen:
        continue
    seen.add(key)
    rows.append(rec)

print("Rows:", len(rows))
print("Status values:", Counter(r["status"] for r in rows).most_common(10))
print("Option values:", Counter(r["option"] for r in rows).most_common(10))
print("Type values:", Counter(r["type"] for r in rows).most_common(10))
if len(rows) < 1000:
    sys.exit("Fewer than 1,000 rows; refusing to publish a suspicious file")

rows.sort(key=lambda r: (r["city"], r["name"]))
period = res.get("name") or ""
json.dump({"source": "https://data.ontario.ca/en/dataset/licensed-child-care-facilities-in-ontario",
           "licence": "Open Government Licence - Ontario", "file": res.get("url"), "period": period,
           "updated": datetime.date.today().isoformat(), "rows": rows},
          open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
print("Wrote", OUT)
