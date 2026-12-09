"""Advanced multi-source CVE scraper: CISA KEV (~1,819 CVEs) + FIRST.org EPSS + HexBrain deep CVE analysis (+160)."""
import json
import re
import sys
import urllib.request
from collections import Counter
from pathlib import Path
from bs4 import Tag

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scrape_hexbrain_all as hb  # noqa: E402

hb.MIN_INTERVAL_SEC = 0.28

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
CVES_PATH = ROOT / "public" / "archive" / "cves.json"
CACHE_DIR = ROOT / ".hexbrain_cache"

CISA_KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
EPSS_BATCH_URL = "https://api.first.org/data/v1/epss?cve="


def _fetch_json_cached(url: str, cache_name: str):
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cpath = CACHE_DIR / cache_name
    if cpath.exists() and cpath.stat().st_size > 20:
        return json.loads(cpath.read_text(encoding="utf-8"))
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; HuntersCveIntel/1.0)",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        cpath.write_text(raw, encoding="utf-8")
        return json.loads(raw)


def _extract_year(cve_id: str) -> int:
    m = re.match(r"CVE-(\d{4})-", cve_id or "")
    return int(m.group(1)) if m else 0


def _score_to_sev(score: float | None) -> str:
    if score is None:
        return "high"
    if score >= 9.0:
        return "critical"
    if score >= 7.0:
        return "high"
    if score >= 4.0:
        return "medium"
    return "low"


def parse_hexbrain_cve_html(cve_id: str, html: str) -> dict | None:
    if not html:
        return None
    ds = hb.clean_soup(html)
    dmain = ds.find("main") or ds.body
    if not dmain:
        return None

    h1 = dmain.find("h1")
    h1_text = h1.get_text(" ", strip=True) if h1 else cve_id
    title = re.sub(rf"^{re.escape(cve_id)}\s*[:\-–—]?\s*", "", h1_text, flags=re.I).strip() or h1_text

    plate = dmain.find(class_="xke5qq_plate")
    kev_note = plate.get_text(" ", strip=True) if plate else ""
    dfacts = hb.parse_facts(dmain)

    severity = ""
    cvss = ""
    epss = ""
    epss_pct = ""
    meta_parts: list[str] = []

    for f in dfacts:
        lbl = f["label"].lower()
        val = f["value"].strip()
        if lbl == "severity" and val:
            severity = val.lower()
        elif "cvss" in lbl and val:
            cvss = re.sub(r"[^\d.]", "", val) or val
        elif ("likelihood of exploitation" in lbl or "epss" in lbl) and val:
            epss = val.replace(" ", "")
        elif "less likely" in lbl and val:
            epss_pct = val.replace(" ", "")
        elif any(k in lbl for k in ("vendor", "product", "cwe")):
            meta_parts.append(val)

    sev_el = dmain.find(class_="xke5qq_sev")
    if not severity and sev_el and sev_el.get("title"):
        severity = sev_el["title"].replace("severity", "").strip().lower()

    if not severity and cvss:
        try:
            severity = _score_to_sev(float(cvss))
        except ValueError:
            severity = "high"

    description = ""
    for p_tag in dmain.find_all("p", recursive=False):
        if "xke5qq_crumbs" not in (p_tag.get("class") or []):
            description = p_tag.get_text(" ", strip=True)
            if description:
                break
    if not description:
        for p_tag in dmain.find_all("p"):
            txt = p_tag.get_text(" ", strip=True)
            if len(txt) > 35 and "xke5qq_crumbs" not in (p_tag.get("class") or []):
                description = txt
                break

    impact = ""
    fix = ""
    checks: list[dict] = []
    exploits: list[dict] = []
    references: list[str] = []

    for h2 in dmain.find_all("h2"):
        ht = h2.get_text(" ", strip=True).lower()
        if ht == "impact":
            nxt = h2.find_next_sibling("p")
            if nxt:
                impact = nxt.get_text(" ", strip=True)
        elif ht == "fix":
            nxt = h2.find_next_sibling("p")
            if nxt:
                fix = nxt.get_text(" ", strip=True)
        elif "confirm" in ht:
            sib = h2.find_next_sibling()
            while sib and sib.name != "h2":
                if sib.name == "figure":
                    cb = hb.extract_clean_code(sib)
                    if cb["code"]:
                        checks.append(cb)
                elif isinstance(sib, Tag):
                    for fig in sib.find_all("figure"):
                        cb = hb.extract_clean_code(fig)
                        if cb["code"]:
                            checks.append(cb)
                sib = sib.find_next_sibling()
        elif "exploit" in ht:
            sib = h2.find_next_sibling()
            cur_source = "Public Exploit"
            while sib and sib.name != "h2":
                if sib.name == "h3":
                    cur_source = sib.get_text(" ", strip=True)
                for link in sib.find_all("a", href=True) if isinstance(sib, Tag) else []:
                    if link["href"].startswith("http"):
                        exploits.append({
                            "source": cur_source,
                            "title": link.get_text(" ", strip=True),
                            "url": link["href"],
                        })
                sib = sib.find_next_sibling()
        elif "reference" in ht:
            sib = h2.find_next_sibling()
            while sib and sib.name != "h2":
                for link in sib.find_all("a", href=True) if isinstance(sib, Tag) else []:
                    if link["href"].startswith("http"):
                        references.append(link["href"])
                sib = sib.find_next_sibling()

    if not description and not checks and not exploits and not dfacts:
        return None

    return {
        "id": cve_id,
        "title": title,
        "meta": " · ".join(meta_parts[:3]),
        "severity": severity or "high",
        "cvss": cvss,
        "epss": epss,
        "epssPercentile": epss_pct,
        "kevNote": kev_note,
        "facts": dfacts,
        "description": description,
        "impact": impact,
        "fix": fix,
        "checks": checks,
        "exploits": exploits[:25],
        "references": list(dict.fromkeys(references))[:20],
    }


def main():
    existing_bundle = json.loads(CVES_PATH.read_text(encoding="utf-8"))
    by_cve: dict[str, dict] = {}
    for c in existing_bundle.get("cves") or []:
        cid = c.get("id")
        if cid:
            by_cve[cid] = dict(c)

    # 1. Fetch CISA KEV (all ~1,819 active exploited CVEs)
    kev_json = _fetch_json_cached(CISA_KEV_URL, "cisa_kev.json")
    kev_vulns = kev_json.get("vulnerabilities") or []
    kev_ids: set[str] = set()
    print(f"[CVE KEV] Loaded {len(kev_vulns)} CISA KEV vulnerabilities.")

    for kv in kev_vulns:
        cid = kv.get("cveID")
        if not cid:
            continue
        kev_ids.add(cid)
        cur = by_cve.get(cid, {"id": cid, "severity": "high", "cvss": "", "epss": "", "meta": ""})
        vendor = kv.get("vendorProject") or ""
        product = kv.get("product") or ""
        cwes = kv.get("cwes") or []
        cur["title"] = cur.get("title") or kv.get("vulnerabilityName") or cid
        cur["vendor"] = vendor
        cur["product"] = product
        if cwes:
            cur["cwes"] = cwes
        cur["isKev"] = True
        cur["kevDateAdded"] = kv.get("dateAdded") or ""
        cur["kevDueDate"] = kv.get("dueDate") or ""
        cur["ransomwareUse"] = kv.get("knownRansomwareCampaignUse") or "Unknown"
        cur["requiredAction"] = kv.get("requiredAction") or ""
        if not cur.get("kevNote"):
            cur["kevNote"] = f"Listed in CISA Known Exploited Vulnerabilities ({cur['kevDateAdded']})."
        if not cur.get("description"):
            cur["description"] = kv.get("shortDescription") or ""
        if not cur.get("meta"):
            cur["meta"] = " · ".join([p for p in [vendor, product, ", ".join(cwes[:2])] if p])
        # Parse notes URLs into references if missing
        notes_urls = re.findall(r"https?://[^\s;]+", kv.get("notes") or "")
        if notes_urls:
            existing_refs = cur.get("references") or []
            cur["references"] = list(dict.fromkeys(existing_refs + notes_urls))[:20]
        by_cve[cid] = cur

    # 2. Scrape +160 high-priority HexBrain CVE detail pages (intersecting KEV + latest 2025/2026) + re-parse cached HTMLs
    sitemap_xml = hb.fetch_url("/sitemap.xml", "sitemap.xml")
    sitemap_cves = set(re.findall(r"/cve/(CVE-\d{4}-\d+)", sitemap_xml))

    # First re-parse any cached cve_*.html to refresh epss/cvss/checks cleanly
    for cpath in CACHE_DIR.glob("cve_CVE-*.html"):
        cid = cpath.stem.replace("cve_", "")
        parsed = parse_hexbrain_cve_html(cid, cpath.read_text(encoding="utf-8"))
        if parsed:
            merged = {**by_cve.get(cid, {}), **parsed}
            # Preserve KEV enrichment fields
            for kf in ("vendor", "product", "cwes", "isKev", "kevDateAdded", "kevDueDate", "ransomwareUse", "requiredAction"):
                if cid in by_cve and by_cve[cid].get(kf) is not None and not merged.get(kf):
                    merged[kf] = by_cve[cid][kf]
            by_cve[cid] = merged

    need_hb_scrape = sorted(
        [
            cid
            for cid in sitemap_cves
            if not (CACHE_DIR / f"cve_{cid}.html").exists()
        ],
        key=lambda cid: (0 if cid in kev_ids else 1, -_extract_year(cid), -int(cid.split("-")[-1])),
    )[:160]

    print(f"[CVE HexBrain] Fetching +{len(need_hb_scrape)} prioritized deep CVE pages (KEV overlap first)...")
    hb_added = 0
    for idx, cid in enumerate(need_hb_scrape, start=1):
        dhtml = hb.fetch_url(f"/cve/{cid}", f"cve_{cid}.html")
        parsed = parse_hexbrain_cve_html(cid, dhtml)
        if parsed:
            existing = by_cve.get(cid, {})
            merged = {**existing, **parsed}
            for kf in ("vendor", "product", "cwes", "isKev", "kevDateAdded", "kevDueDate", "ransomwareUse", "requiredAction"):
                if existing.get(kf) is not None and not merged.get(kf):
                    merged[kf] = existing[kf]
            by_cve[cid] = merged
            hb_added += 1
        if idx % 40 == 0:
            print(f"  -> Progress {idx}/{len(need_hb_scrape)} | parsed={hb_added}")

    # 3. Batch-query FIRST.org EPSS scores & percentiles for ALL CVEs
    epss_cache_file = CACHE_DIR / "epss_scores.json"
    epss_map: dict[str, dict] = (
        json.loads(epss_cache_file.read_text(encoding="utf-8"))
        if epss_cache_file.exists()
        else {}
    )
    all_cids = sorted(by_cve.keys())
    missing_epss = [cid for cid in all_cids if cid not in epss_map]
    print(f"[CVE EPSS] Querying FIRST.org EPSS for {len(missing_epss)} CVEs in batches of 90...")

    for i in range(0, len(missing_epss), 90):
        batch = missing_epss[i : i + 90]
        url = EPSS_BATCH_URL + ",".join(batch)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
                for row in payload.get("data") or []:
                    if row.get("cve"):
                        epss_map[row["cve"]] = row
        except Exception as e:
            print(f"  [WARN] EPSS batch error at {i}: {e}")
    epss_cache_file.write_text(json.dumps(epss_map, ensure_ascii=False), encoding="utf-8")

    for cid, entry in by_cve.items():
        entry["year"] = _extract_year(cid)
        erow = epss_map.get(cid)
        if erow:
            try:
                es = float(erow.get("epss") or 0)
                pct = float(erow.get("percentile") or 0)
                entry["epssScore"] = round(es, 5)
                entry["epss"] = f"{es * 100:.1f}%"
                entry["epssPercentile"] = f"{pct * 100:.0f}%"
            except ValueError:
                pass
        else:
            m_ep = re.search(r"([\d.]+)", entry.get("epss") or "")
            entry["epssScore"] = round(float(m_ep.group(1)) / 100.0, 5) if m_ep else 0.0

        m_cvss = re.search(r"([\d.]+)", entry.get("cvss") or "")
        entry["cvssScore"] = float(m_cvss.group(1)) if m_cvss else 0.0
        if not entry.get("severity"):
            entry["severity"] = _score_to_sev(entry["cvssScore"] or None)

    final_list = sorted(
        by_cve.values(),
        key=lambda c: (
            -((1 if c.get("checks") else 0) * 2 + (1 if c.get("exploits") else 0)),
            0 if c.get("isKev") else 1,
            -float(c.get("epssScore") or 0),
            -(int(c.get("year") or 0)),
            c["id"],
        ),
    )

    vendor_counts: Counter = Counter()
    for c in final_list:
        v = (c.get("vendor") or "").strip()
        if v:
            vendor_counts[v] += 1

    top_products = [
        {"product": name, "checks": cnt}
        for name, cnt in vendor_counts.most_common(18)
    ]
    with_checks = sum(1 for c in final_list if c.get("checks"))
    with_exploits = sum(1 for c in final_list if c.get("exploits"))
    with_epss = sum(1 for c in final_list if float(c.get("epssScore") or 0) > 0)
    ransom_cnt = sum(1 for c in final_list if (c.get("ransomwareUse") or "").lower() == "known")

    facts = [
        {"value": f"{len(final_list):,}", "label": "Total CVEs Terindeks"},
        {"value": f"{len(kev_ids):,}", "label": "CISA KEV Aktif"},
        {"value": f"{with_epss:,}", "label": "FIRST.org EPSS Scored"},
        {"value": f"{with_checks:,}", "label": "Verification Checks"},
        {"value": f"{with_exploits:,} / {ransom_cnt}", "label": "Exploits / Ransomware"},
    ]

    out_bundle = {
        "facts": facts,
        "topProducts": top_products,
        "cves": final_list,
    }
    CVES_PATH.write_text(json.dumps(out_bundle, ensure_ascii=False), encoding="utf-8")
    size_mb = CVES_PATH.stat().st_size / (1024 * 1024)
    print(
        f"[CVE Advanced Done] Total CVEs={len(final_list)} | KEV={len(kev_ids)} | "
        f"EPSS={with_epss} | Deep Checks={with_checks} | Size={size_mb:.2f} MB"
    )


if __name__ == "__main__":
    main()
