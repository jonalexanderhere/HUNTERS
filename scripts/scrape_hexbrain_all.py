import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from bs4 import BeautifulSoup, NavigableString, Tag

BASE_URL = "https://hexbrainai.com"
TARGET_PUBLIC = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT\public\archive")
RAW_CACHE_DIR = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT\.hexbrain_cache")

# Documented open-data limit in https://hexbrainai.com/docs is 240 req/min (4.0 req/s).
# Stay politely below at ~3.2 req/s (0.31s interval).
MIN_INTERVAL_SEC = 0.31
_last_req_ts = 0.0


def decode_cfemail(hex_str: str) -> str:
    try:
        raw = bytes.fromhex(hex_str)
        key = raw[0]
        return bytes(b ^ key for b in raw[1:]).decode("utf-8", errors="replace")
    except Exception:
        return "[email]"


def slugify(value: str) -> str:
    s = urllib.parse.unquote(value).lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-") or "item"


def fetch_url(path_or_url: str, cache_key: str) -> str:
    global _last_req_ts
    RAW_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = RAW_CACHE_DIR / cache_key
    if cache_file.exists() and cache_file.stat().st_size > 20:
        return cache_file.read_text(encoding="utf-8")

    url = path_or_url if path_or_url.startswith("http") else BASE_URL + path_or_url
    elapsed = time.time() - _last_req_ts
    if elapsed < MIN_INTERVAL_SEC:
        time.sleep(MIN_INTERVAL_SEC - elapsed)

    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; HuntersArchiveSync/1.0)",
        "Accept": "text/html,application/json,*/*",
    }
    for attempt in range(3):
        try:
            _last_req_ts = time.time()
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=20) as resp:
                text = resp.read().decode("utf-8", errors="replace")
                cache_file.write_text(text, encoding="utf-8")
                return text
        except urllib.error.HTTPError as e:
            if e.code == 429:
                retry_after = int(e.headers.get("Retry-After", "8"))
                print(f"  [429] Waiting {retry_after}s for {url}...")
                time.sleep(retry_after + 1)
                continue
            if e.code == 404:
                return ""
            if attempt == 2:
                print(f"  [HTTP {e.code}] Failed {url}")
                return ""
            time.sleep(1.5)
        except Exception as e:
            if attempt == 2:
                print(f"  [ERR] Failed {url}: {e}")
                return ""
            time.sleep(1.5)
    return ""


def clean_soup(html: str) -> BeautifulSoup:
    soup = BeautifulSoup(html, "html.parser")
    for s in soup(["script", "style"]):
        s.decompose()
    for el in soup.find_all(attrs={"data-cfemail": True}):
        el.replace_with(NavigableString(decode_cfemail(el["data-cfemail"])))
    return soup


def parse_report_list_items(container: Tag) -> list[dict]:
    reports = []
    seen = set()
    for a in container.find_all("a", href=re.compile(r"^/report/\d+$")):
        m = re.match(r"^/report/(\d+)$", a["href"])
        if not m:
            continue
        rep_id = int(m.group(1))
        if rep_id in seen:
            continue
        seen.add(rep_id)
        li = a.find_parent("li")
        title = a.get_text(" ", strip=True)
        weakness = ""
        severity = "none"
        program = ""
        bounty = ""
        votes = 0

        if li:
            sev_el = li.find(class_="xke5qq_sev")
            if sev_el and sev_el.get("title"):
                severity = sev_el["title"].replace("severity", "").strip().lower()
            small = li.find("small")
            if small:
                prog_a = small.find("a", href=re.compile(r"^/program/"))
                if prog_a:
                    program = prog_a.get_text(" ", strip=True)
                sm_txt = small.get_text(" ", strip=True)
                parts = [p.strip() for p in sm_txt.split("·")]
                if parts:
                    weakness = parts[0]
                if len(parts) > 1 and severity == "none":
                    severity = parts[1].lower()
            nums = [n.get_text(" ", strip=True) for n in li.find_all(class_="xke5qq_num")]
            for n in nums:
                if "$" in n:
                    bounty = n.strip()
                elif "vote" in n.lower():
                    vm = re.search(r"([\d,]+)", n)
                    if vm:
                        votes = int(vm.group(1).replace(",", ""))

        reports.append({
            "id": rep_id,
            "title": title,
            "weakness": weakness,
            "severity": severity,
            "program": program,
            "bounty": bounty,
            "votes": votes,
        })
    return reports


def parse_facts(soup: Tag) -> list[dict]:
    facts = []
    facts_div = soup.find(class_="xke5qq_facts")
    if not facts_div:
        return facts
    for item in facts_div.find_all("div", recursive=False):
        b = item.find("b")
        sp = item.find("span", recursive=False) or item.find_all("span")[-1] if item.find_all("span") else None
        val = b.get_text(" ", strip=True) if b else ""
        lbl = sp.get_text(" ", strip=True) if sp else ""
        if val or lbl:
            facts.append({"value": val, "label": lbl})
    return facts


def extract_clean_code(fig: Tag) -> dict:
    lang = "text"
    fc = fig.find("figcaption")
    if fc:
        spans = [s.get_text(strip=True) for s in fc.find_all("span")]
        if spans and spans[0]:
            lang = spans[0].lower()
    code_el = fig.find("code")
    if code_el:
        code_txt = code_el.get_text().replace("\xa0", " ").strip("\r\n")
    else:
        pre = fig.find("pre")
        if pre:
            for g in pre.find_all(class_="ewBz1q_gutter"):
                g.decompose()
            code_txt = pre.get_text().replace("\xa0", " ").strip("\r\n")
        else:
            code_txt = ""
    return {"language": lang, "code": code_txt}


def scrape_browse_and_classes():
    print("1/5 Scraping /browse and all 18 /class/* pages...")
    browse_html = fetch_url("/browse", "browse.html")
    soup = clean_soup(browse_html)
    main = soup.find("main") or soup.body

    class_links = []
    seen_cls = set()
    for a in main.find_all("a", href=re.compile(r"^/class/[a-z0-9_-]+$")):
        href = a["href"]
        if href not in seen_cls:
            seen_cls.add(href)
            slug = href.split("/")[-1]
            class_links.append((slug, href))

    # Extract all 430 programs from /browse
    programs_index = []
    seen_prog = set()
    for a in main.find_all("a", href=re.compile(r"^/program/.+")):
        href = a["href"]
        if href in seen_prog:
            continue
        seen_prog.add(href)
        name = a.get_text(" ", strip=True)
        li = a.find_parent("li")
        count = 0
        if li:
            sm = li.find(["small", "b", "span"])
            if sm:
                cm = re.search(r"([\d,]+)", sm.get_text())
                if cm:
                    count = int(cm.group(1).replace(",", ""))
        programs_index.append({
            "name": name,
            "slug": slugify(href.replace("/program/", "")),
            "path": href,
            "reportCount": count,
        })

    programs_index.sort(key=lambda x: (-x["reportCount"], x["name"]))

    classes_data = []
    for slug, href in class_links:
        chtml = fetch_url(href, f"class_{slug}.html")
        if not chtml:
            continue
        cs = clean_soup(chtml)
        cmain = cs.find("main") or cs.body
        h1 = cmain.find("h1")
        name = h1.get_text(" ", strip=True) if h1 else slug.upper()
        facts = parse_facts(cmain)

        # Weaknesses bars
        weaknesses = []
        co_occurring = []
        for h2 in cmain.find_all("h2"):
            htxt = h2.get_text(" ", strip=True).lower()
            ul = h2.find_next_sibling("ul")
            if not ul:
                continue
            if "weakness" in htxt:
                for li in ul.find_all("li", recursive=False):
                    sp = li.find("span")
                    b = li.find("b")
                    if sp:
                        cnt = int(re.sub(r"[^\d]", "", b.get_text()) or "0") if b else 0
                        weaknesses.append({"name": sp.get_text(" ", strip=True), "count": cnt})
            elif "together" in htxt:
                for li in ul.find_all("li", recursive=False):
                    a_tag = li.find("a") or li.find("span")
                    b = li.find("b")
                    if a_tag:
                        cnt = int(re.sub(r"[^\d]", "", b.get_text()) or "0") if b else 0
                        co_occurring.append({"name": a_tag.get_text(" ", strip=True), "count": cnt})

        reports = parse_report_list_items(cmain)
        rep_count = 0
        bounty_total = ""
        for f in facts:
            if "report" in f["label"].lower():
                rep_count = int(re.sub(r"[^\d]", "", f["value"]) or "0")
            elif "bount" in f["label"].lower():
                bounty_total = f["value"]

        classes_data.append({
            "slug": slug,
            "name": name,
            "reportCount": rep_count or len(reports),
            "weaknessCount": len(weaknesses),
            "bountyTotal": bounty_total,
            "facts": facts,
            "weaknesses": weaknesses,
            "coOccurring": co_occurring,
            "topReports": reports,
        })

    print(f"  -> Extracted {len(classes_data)} classes and {len(programs_index)} programs.")
    return classes_data, programs_index


def scrape_bypasses():
    print("2/5 Scraping /bypasses and all 18 /bypasses/* pages...")
    bhtml = fetch_url("/bypasses", "bypasses_index.html")
    soup = clean_soup(bhtml)
    main = soup.find("main") or soup.body

    byp_links = []
    seen = set()
    for a in main.find_all("a", href=re.compile(r"^/bypasses/[a-z0-9_-]+$")):
        href = a["href"]
        if href in seen:
            continue
        seen.add(href)
        slug = href.split("/")[-1]
        li = a.find_parent("li")
        desc = ""
        cnt = 0
        if li:
            p_el = li.find("p") or li.find("small")
            if p_el:
                desc = p_el.get_text(" ", strip=True)
            b_el = li.find("b")
            if b_el:
                cnt = int(re.sub(r"[^\d]", "", b_el.get_text()) or "0")
        byp_links.append((slug, href, a.get_text(" ", strip=True), desc, cnt))

    bypasses_data = []
    for slug, href, short_title, short_desc, idx_cnt in byp_links:
        phtml = fetch_url(href, f"bypass_{slug}.html")
        if not phtml:
            continue
        ps = clean_soup(phtml)
        pmain = ps.find("main") or ps.body
        h1 = pmain.find("h1")
        full_heading = h1.get_text(" ", strip=True) if h1 else short_title
        intro_p = ""
        for p_tag in pmain.find_all("p", recursive=False):
            if "xke5qq_crumbs" not in (p_tag.get("class") or []):
                intro_p = p_tag.get_text(" ", strip=True)
                if intro_p:
                    break
        reports = parse_report_list_items(pmain)
        m_cnt = re.search(r"([\d,]+)\s+disclosed reports", intro_p)
        total_cnt = int(m_cnt.group(1).replace(",", "")) if m_cnt else (idx_cnt or len(reports))

        bypasses_data.append({
            "slug": slug,
            "title": short_title or full_heading,
            "heading": full_heading,
            "description": intro_p or short_desc,
            "reportCount": total_cnt,
            "reports": reports,
        })

    print(f"  -> Extracted {len(bypasses_data)} bypass categories.")
    return bypasses_data


def scrape_cves():
    print("3/5 Scraping /cves and featured CVE detail pages...")
    chtml = fetch_url("/cves", "cves_index.html")
    soup = clean_soup(chtml)
    main = soup.find("main") or soup.body
    facts = parse_facts(main)

    top_products = []
    for h2 in main.find_all("h2"):
        if "product" in h2.get_text(" ", strip=True).lower():
            ul = h2.find_next_sibling("ul")
            if ul:
                for li in ul.find_all("li", recursive=False):
                    sp = li.find("span")
                    b = li.find("b")
                    if sp:
                        cnt = int(re.sub(r"[^\d]", "", b.get_text()) or "0") if b else 0
                        top_products.append({"product": sp.get_text(" ", strip=True), "checks": cnt})

    cve_entries = []
    seen_cves = set()
    for a in main.find_all("a", href=re.compile(r"^/cve/CVE-[0-9-]+$")):
        href = a["href"]
        cve_id = href.split("/")[-1]
        if cve_id in seen_cves:
            continue
        seen_cves.add(cve_id)
        li = a.find_parent("li")
        title = a.get_text(" ", strip=True)
        meta = ""
        severity = "high"
        cvss = ""
        epss = ""
        if li:
            sev_el = li.find(class_="xke5qq_sev")
            if sev_el and sev_el.get("title"):
                severity = sev_el["title"].replace("severity", "").strip().lower()
            sm = li.find("small")
            if sm:
                meta = sm.get_text(" ", strip=True)
            for num in li.find_all(class_="xke5qq_num"):
                nt = num.get_text(" ", strip=True)
                if "cvss" in nt.lower():
                    cvss = re.sub(r"(?i)cvss\s*", "", nt).strip()
                elif "%" in nt:
                    epss = nt.replace("likely", "").strip()
        cve_entries.append({
            "id": cve_id,
            "title": title,
            "meta": meta,
            "severity": severity,
            "cvss": cvss,
            "epss": epss,
        })

    detailed_cves = []
    for entry in cve_entries:
        cve_id = entry["id"]
        dhtml = fetch_url(f"/cve/{cve_id}", f"cve_{cve_id}.html")
        if not dhtml:
            detailed_cves.append(entry)
            continue
        ds = clean_soup(dhtml)
        dmain = ds.find("main") or ds.body
        plate = dmain.find(class_="xke5qq_plate")
        kev_note = plate.get_text(" ", strip=True) if plate else ""
        dfacts = parse_facts(dmain)

        # Description paragraph (first non-crumb p outside plate)
        description = ""
        for p_tag in dmain.find_all("p", recursive=False):
            if "xke5qq_crumbs" not in (p_tag.get("class") or []):
                description = p_tag.get_text(" ", strip=True)
                if description:
                    break

        impact = ""
        fix = ""
        checks = []
        exploits = []
        references = []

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
                        cb = extract_clean_code(sib)
                        if cb["code"]:
                            checks.append(cb)
                    else:
                        for fig in sib.find_all("figure"):
                            cb = extract_clean_code(fig)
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

        detailed_cves.append({
            **entry,
            "kevNote": kev_note,
            "facts": dfacts,
            "description": description,
            "impact": impact,
            "fix": fix,
            "checks": checks,
            "exploits": exploits[:25],
            "references": list(dict.fromkeys(references))[:25],
        })

    print(f"  -> Extracted {len(detailed_cves)} detailed CVEs and {len(top_products)} top products.")
    return {
        "facts": facts,
        "topProducts": top_products,
        "cves": detailed_cves,
    }


def scrape_top_programs(programs_index: list[dict], limit: int = 36):
    print(f"4/5 Scraping top {limit} /program/* pages...")
    detailed = []
    picked = [p for p in programs_index if "█" not in urllib.parse.unquote(p["path"])][:limit]
    for prog in picked:
        phtml = fetch_url(prog["path"], f"prog_{prog['slug']}.html")
        if not phtml:
            continue
        ps = clean_soup(phtml)
        pmain = ps.find("main") or ps.body
        facts = parse_facts(pmain)
        bounty_total = ""
        subdomain_count = 0
        rep_count = prog["reportCount"]
        for f in facts:
            lbl = f["label"].lower()
            if "bount" in lbl:
                bounty_total = f["value"]
            elif "subdomain" in lbl:
                subdomain_count = int(re.sub(r"[^\d]", "", f["value"]) or "0")
            elif "report" in lbl:
                rep_count = int(re.sub(r"[^\d]", "", f["value"]) or str(rep_count))

        # Extract sample subdomains or class distribution
        class_breakdown = []
        subdomains = []
        for h2 in pmain.find_all("h2"):
            ht = h2.get_text(" ", strip=True).lower()
            ul = h2.find_next_sibling("ul")
            if not ul:
                continue
            if "attack surface" in ht or "subdomain" in ht:
                for li in ul.find_all("li")[:30]:
                    st = li.get_text(" ", strip=True)
                    if st:
                        subdomains.append(st)
            else:
                for li in ul.find_all("li", recursive=False)[:18]:
                    sp = li.find(["a", "span"])
                    b = li.find("b")
                    if sp and b:
                        cnt = int(re.sub(r"[^\d]", "", b.get_text()) or "0")
                        class_breakdown.append({"name": sp.get_text(" ", strip=True), "count": cnt})

        top_reports = parse_report_list_items(pmain)[:25]
        detailed.append({
            **prog,
            "reportCount": rep_count,
            "bountyTotal": bounty_total,
            "subdomainCount": subdomain_count,
            "facts": facts,
            "subdomainsSample": subdomains,
            "classBreakdown": class_breakdown,
            "topReports": top_reports,
        })
    print(f"  -> Extracted {len(detailed)} detailed programs.")
    return detailed


def scrape_disclosed_reports_json(classes_data: list[dict], bypasses_data: list[dict], max_full: int = 540):
    print(f"5/5 Scraping full disclosed report write-ups (/report/<id>.json, target={max_full})...")
    # Build unified deduplicated index of all reports discovered across classes & bypasses
    all_indexed: dict[int, dict] = {}
    priority_order: list[int] = []

    # Round-robin across all 18 classes & all 18 bypass categories so every single category
    # has full local write-ups ready!
    max_len = max(
        max((len(c["topReports"]) for c in classes_data), default=0),
        max((len(b["reports"]) for b in bypasses_data), default=0),
    )

    for c in classes_data:
        for r in c["topReports"]:
            entry = all_indexed.setdefault(r["id"], {**r, "classSlug": c["slug"], "className": c["name"], "bypassTags": []})
            if not entry.get("classSlug"):
                entry["classSlug"] = c["slug"]
                entry["className"] = c["name"]

    for b in bypasses_data:
        for r in b["reports"]:
            entry = all_indexed.setdefault(r["id"], {**r, "classSlug": "", "className": "", "bypassTags": []})
            if b["slug"] not in entry["bypassTags"]:
                entry["bypassTags"].append(b["slug"])

    seen_prio = set()
    for i in range(max_len):
        for c in classes_data:
            if i < len(c["topReports"]):
                rid = c["topReports"][i]["id"]
                if rid not in seen_prio:
                    seen_prio.add(rid)
                    priority_order.append(rid)
        for b in bypasses_data:
            if i < len(b["reports"]):
                rid = b["reports"][i]["id"]
                if rid not in seen_prio:
                    seen_prio.add(rid)
                    priority_order.append(rid)

    target_ids = priority_order[:max_full]
    reports_dir = TARGET_PUBLIC / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)

    # Shard full report writeups into 20 shard files (id % 20) so GitHub & Vite have only 20 neat files
    # instead of 540 tiny files!
    shards: dict[int, dict[str, dict]] = {s: {} for s in range(20)}
    fetched_count = 0

    for idx, rid in enumerate(target_ids, start=1):
        raw = fetch_url(f"/report/{rid}.json", f"report_{rid}.json")
        if not raw:
            continue
        try:
            rdata = json.loads(raw)
        except Exception:
            continue

        has_writeup = bool((rdata.get("writeup") or "").strip() or (rdata.get("summary") or "").strip())
        if not has_writeup:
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
            "summary": rdata.get("summary") or "",
            "writeup": rdata.get("writeup") or "",
        }
        all_indexed[rid]["hasLocalWriteup"] = True
        if rdata.get("summary"):
            all_indexed[rid]["summaryPreview"] = re.sub(r"\s+", " ", rdata["summary"]).strip()[:220]
        if rdata.get("reporter"):
            all_indexed[rid]["reporter"] = rdata["reporter"]
        if rdata.get("disclosed_at"):
            all_indexed[rid]["disclosedAt"] = rdata["disclosed_at"][:10]
        fetched_count += 1
        if idx % 60 == 0:
            print(f"  -> Progress: {idx}/{len(target_ids)} reports fetched...")

    for s_idx, s_map in shards.items():
        with open(reports_dir / f"shard-{s_idx}.json", "w", encoding="utf-8") as sf:
            json.dump(s_map, sf, ensure_ascii=False)

    reports_catalog = sorted(
        all_indexed.values(),
        key=lambda r: (0 if r.get("hasLocalWriteup") else 1, -r.get("votes", 0)),
    )
    print(f"  -> Indexed {len(reports_catalog)} unique curated reports ({fetched_count} with full local write-ups).")
    return reports_catalog, fetched_count


def main():
    TARGET_PUBLIC.mkdir(parents=True, exist_ok=True)
    classes_data, programs_index = scrape_browse_and_classes()
    bypasses_data = scrape_bypasses()
    cves_bundle = scrape_cves()
    detailed_programs = scrape_top_programs(programs_index, limit=36)
    reports_catalog, full_writeup_count = scrape_disclosed_reports_json(
        classes_data, bypasses_data, max_full=480
    )

    with open(TARGET_PUBLIC / "classes.json", "w", encoding="utf-8") as f:
        json.dump(classes_data, f, ensure_ascii=False)

    with open(TARGET_PUBLIC / "bypasses.json", "w", encoding="utf-8") as f:
        json.dump(bypasses_data, f, ensure_ascii=False)

    with open(TARGET_PUBLIC / "cves.json", "w", encoding="utf-8") as f:
        json.dump(cves_bundle, f, ensure_ascii=False)

    with open(TARGET_PUBLIC / "programs.json", "w", encoding="utf-8") as f:
        json.dump(
            {
                "totalCount": len(programs_index),
                "detailed": detailed_programs,
                "directory": programs_index,
            },
            f,
            ensure_ascii=False,
        )

    with open(TARGET_PUBLIC / "reports-index.json", "w", encoding="utf-8") as f:
        json.dump(
            {
                "totalDisclosedOnSite": 15316,
                "indexedCount": len(reports_catalog),
                "fullLocalWriteupCount": full_writeup_count,
                "reports": reports_catalog,
            },
            f,
            ensure_ascii=False,
        )

    print("ALL HEXBRAIN SECTIONS SCRAPED & SAVED SUCCESSFULLY!")


if __name__ == "__main__":
    main()
