"""Expand local HexBrain full disclosed reports (+700) and recent CVEs (+40)."""
import json
import re
import sys
from pathlib import Path
from bs4 import Tag

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scrape_hexbrain_all as hb  # noqa: E402

hb.MIN_INTERVAL_SEC = 0.28

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
PUBLIC_ARCHIVE = ROOT / "public" / "archive"
REPORTS_DIR = PUBLIC_ARCHIVE / "reports"
REPORTS_INDEX_PATH = PUBLIC_ARCHIVE / "reports-index.json"
CVES_PATH = PUBLIC_ARCHIVE / "cves.json"
LAMPUNG_PATH = PUBLIC_ARCHIVE / "vault" / "lampungcysec.json"
H1_PATH = PUBLIC_ARCHIVE / "vault" / "hackerone.json"


def _load_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def expand_disclosed_reports(target_new: int = 700) -> int:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    shards: dict[int, dict[str, dict]] = {}
    existing_ids: set[int] = set()
    for s in range(20):
        spath = REPORTS_DIR / f"shard-{s}.json"
        smap = _load_json(spath, {})
        shards[s] = smap
        for k in smap:
            try:
                existing_ids.add(int(k))
            except ValueError:
                pass

    raw_reports_idx = _load_json(REPORTS_INDEX_PATH, {"reports": []})
    reports_bundle = raw_reports_idx if isinstance(raw_reports_idx, dict) else {"reports": raw_reports_idx}
    reports_catalog: list[dict] = reports_bundle.get("reports") or []
    catalog_by_id: dict[int, dict] = {
        int(r["id"]): r for r in reports_catalog if isinstance(r, dict) and r.get("id")
    }

    lampung_rows: list[dict] = _load_json(LAMPUNG_PATH, [])
    h1_rows: list[dict] = _load_json(H1_PATH, [])

    candidates: list[int] = []
    seen_cand: set[int] = set(existing_ids)

    # Priority 1: all remaining reportIds referenced in lampungcysec.json
    for r in lampung_rows:
        rid = r.get("reportId")
        if isinstance(rid, int) and rid > 0 and rid not in seen_cand:
            seen_cand.add(rid)
            candidates.append(rid)

    # Priority 2: remaining report IDs in reports-index.json ordered by votes desc
    sorted_idx = sorted(
        reports_catalog,
        key=lambda x: (-int(x.get("votes") or 0), -float(x.get("bountyNum") or 0)),
    )
    for r in sorted_idx:
        rid = r.get("id")
        if isinstance(rid, int) and rid > 0 and rid not in seen_cand:
            seen_cand.add(rid)
            candidates.append(rid)

    # Priority 3: top-bounty / upvote reportIds from hackerone.json
    sorted_h1 = sorted(
        h1_rows,
        key=lambda x: (-float(x.get("bountyNum") or 0), -int(x.get("upvotes") or 0)),
    )
    for r in sorted_h1:
        rid = r.get("reportId")
        if isinstance(rid, int) and rid > 0 and rid not in seen_cand:
            seen_cand.add(rid)
            candidates.append(rid)
            if len(candidates) >= target_new + 250:
                break

    print(
        f"[HexBrain H1] Existing full reports: {len(existing_ids)} | "
        f"Candidate queue: {len(candidates)} | Target new: {target_new}"
    )

    h1_meta_by_id: dict[int, dict] = {
        int(r["reportId"]): r for r in h1_rows if isinstance(r.get("reportId"), int)
    }

    added = 0
    tried = 0
    for rid in candidates:
        if added >= target_new:
            break
        tried += 1
        raw = hb.fetch_url(f"/report/{rid}.json", f"report_{rid}.json")
        if not raw:
            continue
        try:
            rdata = json.loads(raw)
        except Exception:
            continue

        writeup = (rdata.get("writeup") or "").strip()
        summary = (rdata.get("summary") or "").strip()
        if not (writeup or summary):
            continue

        shard_idx = rid % 20
        shards[shard_idx][str(rid)] = {
            "id": rdata.get("id", rid),
            "title": rdata.get("title", ""),
            "url": rdata.get("url", f"https://hexbrainai.com/report/{rid}"),
            "source": rdata.get("source", f"https://hackerone.com/reports/{rid}"),
            "program": rdata.get("program", ""),
            "weakness": rdata.get("weakness", ""),
            "vulnClass": rdata.get("vuln_class", ""),
            "severity": (rdata.get("severity") or "none").lower(),
            "bountyUsd": rdata.get("bounty_usd"),
            "votes": rdata.get("votes", 0),
            "status": rdata.get("status", ""),
            "reporter": rdata.get("reporter", ""),
            "asset": rdata.get("asset", ""),
            "assetType": rdata.get("asset_type", ""),
            "cveIds": rdata.get("cve_ids") or [],
            "submittedAt": rdata.get("submitted_at", ""),
            "disclosedAt": rdata.get("disclosed_at", ""),
            "summary": summary,
            "writeup": writeup,
        }

        bounty_usd = rdata.get("bounty_usd")
        bounty_str = f"${int(bounty_usd):,}" if isinstance(bounty_usd, (int, float)) and bounty_usd > 0 else ""
        preview = re.sub(r"\s+", " ", summary or writeup).strip()[:220]
        disclosed_short = (rdata.get("disclosed_at") or "")[:10]

        if rid in catalog_by_id:
            item = catalog_by_id[rid]
            item["hasLocalWriteup"] = True
            if preview:
                item["summaryPreview"] = preview
            if rdata.get("reporter"):
                item["reporter"] = rdata["reporter"]
            if disclosed_short:
                item["disclosedAt"] = disclosed_short
            if bounty_str and not item.get("bounty"):
                item["bounty"] = bounty_str
        else:
            fallback = h1_meta_by_id.get(rid, {})
            vuln_cls = rdata.get("vuln_class") or fallback.get("category") or "Other"
            catalog_by_id[rid] = {
                "id": rid,
                "title": rdata.get("title") or fallback.get("title") or f"Report #{rid}",
                "program": rdata.get("program") or fallback.get("program") or "",
                "bounty": bounty_str or fallback.get("bounty") or "",
                "votes": rdata.get("votes") or fallback.get("upvotes") or 0,
                "classSlug": hb.slugify(vuln_cls),
                "className": vuln_cls,
                "bypassTags": [],
                "hasLocalWriteup": True,
                "summaryPreview": preview,
                "reporter": rdata.get("reporter") or fallback.get("authors") or "",
                "disclosedAt": disclosed_short or fallback.get("date") or "",
            }

        added += 1
        if added % 75 == 0:
            print(f"  -> Progress: +{added}/{target_new} new H1 reports (tried {tried})...")

    for s_idx, s_map in shards.items():
        (REPORTS_DIR / f"shard-{s_idx}.json").write_text(
            json.dumps(s_map, ensure_ascii=False), encoding="utf-8"
        )

    merged_catalog = sorted(
        catalog_by_id.values(),
        key=lambda r: (0 if r.get("hasLocalWriteup") else 1, -int(r.get("votes") or 0)),
    )
    reports_bundle["reports"] = merged_catalog
    reports_bundle["indexedCount"] = len(merged_catalog)
    reports_bundle["fullLocalWriteupCount"] = sum(1 for r in merged_catalog if r.get("hasLocalWriteup"))
    REPORTS_INDEX_PATH.write_text(
        json.dumps(reports_bundle, ensure_ascii=False), encoding="utf-8"
    )
    print(f"[HexBrain H1] Added +{added} reports. Total local shards: {len(existing_ids) + added}.")
    return added


def _scrape_single_cve(cve_id: str) -> dict | None:
    dhtml = hb.fetch_url(f"/cve/{cve_id}", f"cve_{cve_id}.html")
    if not dhtml:
        return None
    ds = hb.clean_soup(dhtml)
    dmain = ds.find("main") or ds.body
    if not dmain:
        return None

    h1 = dmain.find("h1")
    h1_text = h1.get_text(" ", strip=True) if h1 else cve_id
    title = re.sub(rf"^{re.escape(cve_id)}\s*[:\-–—]?\s*", "", h1_text, flags=re.I).strip() or h1_text

    plate = dmain.find(class_="xke5qq_plate")
    kev_note = plate.get_text(" ", strip=True) if plate else ""
    dfacts = hb.parse_facts(dmain)

    severity = "high"
    cvss = ""
    epss = ""
    meta_parts: list[str] = []
    for f in dfacts:
        lbl = f["label"].lower()
        val = f["value"].strip()
        if "cvss" in lbl and val:
            cvss = val
            m_num = re.search(r"(\d+\.\d+)", val)
            if m_num:
                score = float(m_num.group(1))
                severity = "critical" if score >= 9.0 else "high" if score >= 7.0 else "medium" if score >= 4.0 else "low"
        elif "epss" in lbl and val:
            epss = val
        elif any(k in lbl for k in ("vendor", "product", "cwe", "publish")):
            meta_parts.append(val)

    sev_el = dmain.find(class_="xke5qq_sev")
    if sev_el and sev_el.get("title"):
        severity = sev_el["title"].replace("severity", "").strip().lower() or severity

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
        "severity": severity,
        "cvss": cvss,
        "epss": epss,
        "kevNote": kev_note,
        "facts": dfacts,
        "description": description,
        "impact": impact,
        "fix": fix,
        "checks": checks,
        "exploits": exploits[:25],
        "references": list(dict.fromkeys(references))[:25],
    }


def expand_cves(target_new: int = 40) -> int:
    cve_bundle = _load_json(CVES_PATH, {"facts": [], "topProducts": [], "cves": []})
    existing_list: list[dict] = cve_bundle.get("cves") or []
    existing_ids = {c["id"] for c in existing_list if c.get("id")}

    sitemap_xml = hb.fetch_url("/sitemap.xml", "sitemap.xml")
    found_cves = re.findall(r"/cve/(CVE-\d{4}-\d+)", sitemap_xml)
    if not found_cves:
        # Also probe /cves page if sitemap didn't list individual CVE pages
        cves_html = hb.fetch_url("/cves", "cves_index.html")
        found_cves = re.findall(r"/cve/(CVE-\d{4}-\d+)", cves_html)

    # Prefer CVE-2026 & CVE-2025 first, then newest years desc
    def _cve_sort_key(cid: str):
        m = re.match(r"CVE-(\d{4})-(\d+)", cid)
        return (-int(m.group(1)), -int(m.group(2))) if m else (0, 0)

    unique_candidates = sorted(
        {c for c in found_cves if c not in existing_ids},
        key=_cve_sort_key,
    )
    print(f"[HexBrain CVE] Existing: {len(existing_ids)} | Sitemap candidates: {len(unique_candidates)} | Target new: {target_new}")

    added = 0
    for cid in unique_candidates:
        if added >= target_new:
            break
        entry = _scrape_single_cve(cid)
        if not entry:
            continue
        existing_list.append(entry)
        existing_ids.add(cid)
        added += 1
        if added % 10 == 0:
            print(f"  -> Progress: +{added}/{target_new} new CVEs scraped...")

    cve_bundle["cves"] = existing_list
    CVES_PATH.write_text(json.dumps(cve_bundle, ensure_ascii=False), encoding="utf-8")
    print(f"[HexBrain CVE] Added +{added} CVEs. Total in cves.json: {len(existing_list)}.")
    return added


if __name__ == "__main__":
    added_reps = expand_disclosed_reports(700)
    added_cves = expand_cves(40)
    print(f"Done HexBrain expansion: +{added_reps} reports, +{added_cves} CVEs.")
