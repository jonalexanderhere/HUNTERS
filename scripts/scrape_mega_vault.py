import csv
import glob
import io
import json
import re
import urllib.request
from pathlib import Path

BASE_DIR = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
ARCHIVE_DIR = BASE_DIR / "public" / "archive"
VAULT_DIR = ARCHIVE_DIR / "vault"
CACHE_DIR = BASE_DIR / ".hexbrain_cache" / "mega_vault"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; HuntersArchiveSync/2.0)",
    "Accept": "application/json,text/csv,text/plain,*/*",
}


def fetch_cached(url: str, cache_name: str, timeout: int = 30) -> str:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cfile = CACHE_DIR / cache_name
    if cfile.exists() and cfile.stat().st_size > 20:
        return cfile.read_text(encoding="utf-8")
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        text = resp.read().decode("utf-8", errors="replace")
    cfile.write_text(text, encoding="utf-8")
    return text


def format_bounty(num: float) -> str:
    if not num or num <= 0:
        return ""
    if abs(num - round(num)) < 0.01:
        return f"${int(round(num)):,}"
    return f"${num:,.2f}"


def parse_bounty_num(raw: object) -> float:
    if raw is None:
        return 0.0
    if isinstance(raw, (int, float)):
        return float(raw) if raw > 0 else 0.0
    s = str(raw).strip()
    if not s or s == "-":
        return 0.0
    m = re.search(r"[\d,]+(?:\.\d+)?", s)
    if not m:
        return 0.0
    try:
        val = float(m.group(0).replace(",", ""))
        return val if val > 0 else 0.0
    except ValueError:
        return 0.0


def parse_year(date_str: str, raw_year: object = None) -> int:
    if isinstance(raw_year, int) and 1995 <= raw_year <= 2035:
        return raw_year
    if isinstance(raw_year, str) and raw_year.strip().isdigit():
        y = int(raw_year.strip())
        if 1995 <= y <= 2035:
            return y
    m = re.match(r"^(\d{4})", (date_str or "").strip())
    if m:
        y = int(m.group(1))
        if 1995 <= y <= 2035:
            return y
    return 0


def normalize_category(raw: str) -> str:
    s = (raw or "").strip().lower()
    if not s:
        return "Other"
    if any(k in s for k in ("xss", "cross-site scripting", "cross site scripting", "xssi")):
        return "XSS"
    if any(k in s for k in ("sql", "sqli")):
        return "SQL Injection"
    if "idor" in s or "insecure direct object" in s:
        return "IDOR"
    if "account takeover" in s or "ato" == s or "password reset" in s or "2fa" in s or "mfa" in s or "oauth" in s or "sso" in s:
        return "Account Takeover"
    if "ssrf" in s or "server-side request" in s or "server side request" in s:
        return "SSRF"
    if any(k in s for k in ("rce", "remote code execution", "code execution", "command injection", "os command", "deserial", "ssti", "template injection")):
        return "RCE"
    if "csrf" in s or "cross-site request forgery" in s or "cross site request forgery" in s:
        return "CSRF"
    if "privilege escalation" in s or "privesc" in s:
        return "Privilege Escalation"
    if any(k in s for k in ("file disclosure", "lfi", "path traversal", "directory traversal", "arbitrary file", "xxe", "local file")):
        return "File Disclosure"
    if "graphql" in s:
        return "GraphQL"
    if "denial of service" in s or "dos" in s.split():
        return "Denial of Service"
    if any(k in s for k in ("auth", "improper access control", "access control", "bypass", "session", "jwt", "token", "cors", "subdomain takeover")):
        return "Auth Bypass"
    if any(k in s for k in ("information disclosure", "info disclosure", "sensitive data", "leak", "exposure")):
        return "Info Disclosure"
    if "business logic" in s or "race condition" in s or "logic" in s:
        return "Business Logic"
    if "open redirect" in s or "redirect" in s:
        return "Open Redirect"
    return "Other"


LAMPUNG_CATEGORIES = [
    ("xss", "XSS"),
    ("sqli", "SQL Injection"),
    ("ato", "Account Takeover"),
    ("idor", "IDOR"),
    ("csrf", "CSRF"),
    ("dos", "Denial of Service"),
    ("file_disclosure", "File Disclosure"),
    ("graphql", "GraphQL"),
    ("privesc", "Privilege Escalation"),
]

LAMPUNG_DETAIL_KEYS = [
    ("Attack vector", "Attack Vector"),
    ("attack vector", "Attack Vector"),
    ("Payload", "Payload"),
    ("payload", "Payload"),
    ("Impact", "Impact"),
    ("impact", "Impact"),
    ("Root cause", "Root Cause"),
    ("Bypass", "Bypass"),
    ("Bypass method", "Bypass Method"),
    ("Filter bypass", "Filter Bypass"),
    ("filter bypass?", "Filter Bypass"),
    ("csp bypass", "CSP Bypass"),
    ("DB engine", "DB Engine"),
    ("Technique", "Technique"),
    ("Reason", "Reason"),
    ("reason", "Reason"),
    ("The way to takeover account", "Takeover Method"),
    ("RCE escalation method", "RCE Escalation"),
    ("Parameter", "Parameter"),
    ("parameter name", "Parameter"),
    ("Parameter name", "Parameter"),
    ("HTTP Method", "HTTP Method"),
    ("Tool", "Tool"),
    ("Proof", "Proof"),
    ("comment", "Notes"),
    ("comments", "Notes"),
]


def scrape_lampungcysec() -> tuple[list[dict], list[dict]]:
    print("1/4 Scraping LampungCySec (9 categories)...")
    records: list[dict] = []
    cat_stats: list[dict] = []

    for slug, label in LAMPUNG_CATEGORIES:
        url = f"https://www.lampungcysec.id/writeups/{slug}.json"
        raw = fetch_cached(url, f"lampung_{slug}.json")
        rows = json.loads(raw)
        cat_bounty = 0.0

        for idx, r in enumerate(rows):
            bounty_num = parse_bounty_num(r.get("_bounty_num")) or parse_bounty_num(r.get("Bounty"))
            cat_bounty += bounty_num
            bounty_str = format_bounty(bounty_num)

            raw_date = str(r.get("Date") or "").strip()
            year_val = parse_year(raw_date, r.get("_year") or r.get("Year") or r.get("year"))
            date_str = raw_date[:10] if re.match(r"^\d{4}-\d{2}-\d{2}", raw_date) else (str(year_val) if year_val else "")

            tags: list[str] = []
            seen_tags: set[str] = set()
            bug_cls = str(r.get("BugClass") or "")
            for part in bug_cls.split(","):
                t = part.strip()
                if t and t.lower() not in seen_tags:
                    seen_tags.add(t.lower())
                    tags.append(t)
            for tf in ("type", "Type", "Dos Type", "Escalation Type"):
                val = str(r.get(tf) or "").strip()
                if val and val.lower() not in seen_tags:
                    seen_tags.add(val.lower())
                    tags.append(val)

            details: dict[str, str] = {}
            for src_key, display_key in LAMPUNG_DETAIL_KEYS:
                val = str(r.get(src_key) or "").strip()
                if val and display_key not in details:
                    details[display_key] = val[:300]

            item_url = str(r.get("URL") or "").strip()
            title = str(r.get("Title") or "").strip() or bug_cls or item_url

            rec: dict = {
                "id": f"lc-{slug}-{idx}",
                "source": "lampungcysec",
                "sourceLabel": "LampungCySec",
                "category": label,
                "title": title,
                "program": str(r.get("Program") or "").strip(),
                "authors": str(r.get("Authors") or "").strip(),
                "bounty": bounty_str,
                "bountyNum": round(bounty_num, 2),
                "url": item_url,
                "date": date_str,
                "year": year_val,
                "upvotes": 0,
                "tags": tags[:5],
            }
            if details:
                rec["details"] = details
            records.append(rec)

        cat_stats.append({
            "name": label,
            "count": len(rows),
            "bountyUsd": round(cat_bounty, 2),
        })
        print(f"  -> {label}: {len(rows)} records (${cat_bounty:,.2f})")

    return records, cat_stats


def get_local_report_ids() -> set[int]:
    ids: set[int] = set()
    for p in glob.glob(str(ARCHIVE_DIR / "reports" / "shard-*.json")):
        with open(p, encoding="utf-8") as f:
            data = json.load(f)
            for k in data.keys():
                if str(k).isdigit():
                    ids.add(int(k))
    return ids


def scrape_hackerone(local_report_ids: set[int]) -> list[dict]:
    print("2/4 Scraping HackerOne disclosed reports CSV (reddelexc/hackerone-reports)...")
    csv_url = "https://raw.githubusercontent.com/reddelexc/hackerone-reports/master/data.csv"
    raw = fetch_cached(csv_url, "hackerone_data.csv", timeout=40)
    reader = csv.DictReader(io.StringIO(raw))

    records: list[dict] = []
    for idx, row in enumerate(reader):
        program = (row.get("program") or "").strip()
        title = (row.get("title") or "").strip()
        link = (row.get("link") or "").strip()
        vuln_type = (row.get("vuln_type") or "").strip()
        upvotes_raw = (row.get("upvotes") or "0").strip()
        bounty_num = parse_bounty_num(row.get("bounty"))

        try:
            upvotes = int(float(upvotes_raw)) if upvotes_raw else 0
        except ValueError:
            upvotes = 0

        m = re.search(r"reports/(\d+)", link)
        report_id = int(m.group(1)) if m else None
        full_url = link if link.startswith("http") else (f"https://{link}" if link else "")

        has_local = bool(report_id and report_id in local_report_ids)
        cat = normalize_category(vuln_type or title)
        tags = [vuln_type] if vuln_type else []

        rec: dict = {
            "id": f"h1-{report_id or idx}",
            "source": "hackerone",
            "sourceLabel": "HackerOne",
            "category": cat,
            "title": title or f"Report #{report_id or idx}",
            "program": program,
            "authors": "",
            "bounty": format_bounty(bounty_num),
            "bountyNum": round(bounty_num, 2),
            "url": full_url,
            "date": "",
            "year": 0,
            "upvotes": upvotes,
            "tags": tags[:5],
        }
        if report_id is not None:
            rec["reportId"] = report_id
        if has_local:
            rec["hasLocalWriteup"] = True
        records.append(rec)

    records.sort(
        key=lambda r: (
            0 if r.get("hasLocalWriteup") else 1,
            -r["bountyNum"],
            -r["upvotes"],
        )
    )
    print(f"  -> Parsed {len(records)} HackerOne reports ({sum(1 for r in records if r.get('hasLocalWriteup'))} with full offline write-ups).")
    return records


def scrape_pentesterland() -> list[dict]:
    print("3/4 Normalizing PentesterLand archive...")
    comm_file = ARCHIVE_DIR / "community-writeups.json"
    if comm_file.exists():
        data = json.loads(comm_file.read_text(encoding="utf-8"))
        items = data.get("items", [])
    else:
        raw = fetch_cached("https://pentester.land/writeups.json", "pentesterland_raw.json", timeout=40)
        raw_json = json.loads(raw)
        raw_arr = raw_json.get("data", []) if isinstance(raw_json, dict) else raw_json
        items = []
        for idx, it in enumerate(raw_arr, start=1):
            links = it.get("Links") or []
            if not links:
                continue
            items.append({
                "id": idx,
                "title": links[0].get("Title", ""),
                "url": links[0].get("Link", ""),
                "authors": it.get("Authors") or [],
                "programs": it.get("Programs") or [],
                "bugs": it.get("Bugs") or [],
                "bounty": it.get("Bounty") or "-",
                "publishedAt": it.get("PublicationDate") or "",
            })

    records: list[dict] = []
    for idx, it in enumerate(items):
        bugs = it.get("bugs") or []
        bounty_num = parse_bounty_num(it.get("bounty"))
        pub = str(it.get("publishedAt") or "").strip()[:10]
        yr = parse_year(pub)
        cat = normalize_category(bugs[0] if bugs else it.get("title", ""))

        records.append({
            "id": f"pl-{it.get('id', idx)}",
            "source": "pentesterland",
            "sourceLabel": "PentesterLand",
            "category": cat,
            "title": str(it.get("title") or "").strip(),
            "program": ", ".join(it.get("programs") or [])[:120],
            "authors": ", ".join(it.get("authors") or [])[:120],
            "bounty": format_bounty(bounty_num),
            "bountyNum": round(bounty_num, 2),
            "url": str(it.get("url") or "").strip(),
            "date": pub,
            "year": yr,
            "upvotes": 0,
            "tags": [str(b).strip() for b in bugs[:5] if str(b).strip()],
        })

    print(f"  -> Normalized {len(records)} PentesterLand records.")
    return records


GITHUB_SOURCES = [
    (
        "devanshbatham",
        "Awesome-BB",
        "https://raw.githubusercontent.com/devanshbatham/Awesome-Bugbounty-Writeups/master/README.md",
        "github.com/devanshbatham/Awesome-Bugbounty-Writeups",
    ),
    (
        "ngalongc",
        "BB-Reference",
        "https://raw.githubusercontent.com/ngalongc/bug-bounty-reference/master/README.md",
        "github.com/ngalongc/bug-bounty-reference",
    ),
    (
        "djadmin",
        "Awesome-BB-List",
        "https://raw.githubusercontent.com/djadmin/awesome-bug-bounty/master/README.md",
        "github.com/djadmin/awesome-bug-bounty",
    ),
]

SKIP_SECTIONS = {
    "contents",
    "table of contents",
    "introduction",
    "contributing",
    "contribution guide",
    "license",
    "platforms",
    "available programs",
    "tools",
    "books",
    "videos",
    "courses",
}

SKIP_HOSTS = ("img.shields.io", "travis-ci.org", "circleci.com", "badge")


def scrape_github_curated() -> list[dict]:
    print("4/4 Scraping GitHub curated write-up lists...")
    records: list[dict] = []
    seen_urls: set[str] = set()
    link_re = re.compile(r"^\s*[-*]\s+\[([^\]]+)\]\((https?://[^)\s]+)\)(.*)$")

    for slug, source_label, url, self_repo in GITHUB_SOURCES:
        txt = fetch_cached(url, f"gh_{slug}.md", timeout=30)
        section = "General"
        idx = 0

        for line in txt.splitlines():
            h_match = re.match(r"^(#{2,4})\s+(.+)$", line.strip())
            if h_match:
                section = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", h_match.group(2)).strip()
                continue

            if section.lower() in SKIP_SECTIONS:
                continue

            m = link_re.match(line)
            if not m:
                continue

            title = m.group(1).strip()
            href = m.group(2).strip()
            trailing = m.group(3).strip()

            if self_repo in href or any(sh in href.lower() for sh in SKIP_HOSTS):
                continue
            if title.startswith("!["):
                continue

            norm_url = href.rstrip("/")
            if norm_url in seen_urls:
                continue
            seen_urls.add(norm_url)

            bounty_num = parse_bounty_num(trailing)
            cat = normalize_category(f"{section} {title}")
            idx += 1

            records.append({
                "id": f"gh-{slug}-{idx}",
                "source": "github",
                "sourceLabel": source_label,
                "category": cat,
                "title": title,
                "program": "",
                "authors": "",
                "bounty": format_bounty(bounty_num),
                "bountyNum": round(bounty_num, 2),
                "url": href,
                "date": "",
                "year": 0,
                "upvotes": 0,
                "tags": [section[:40]] if section and section != "General" else [],
            })

    print(f"  -> Extracted {len(records)} unique GitHub curated write-ups.")
    return records


def main() -> None:
    VAULT_DIR.mkdir(parents=True, exist_ok=True)
    local_report_ids = get_local_report_ids()

    lampung_records, lampung_categories = scrape_lampungcysec()
    hackerone_records = scrape_hackerone(local_report_ids)
    pentesterland_records = scrape_pentesterland()
    github_records = scrape_github_curated()

    # Load Lab Full PoC & Payload catalog stats for unified manifest
    lab_idx_path = ARCHIVE_DIR / "lab-writeups-index.json"
    lab_data = json.loads(lab_idx_path.read_text(encoding="utf-8")) if lab_idx_path.exists() else {}
    lab_count = int(lab_data.get("totalArticles", 0))
    lab_poc_blocks = int(lab_data.get("totalPocBlocks", 0))

    catalog_path = ARCHIVE_DIR / "catalog.json"
    cat_data = json.loads(catalog_path.read_text(encoding="utf-8")) if catalog_path.exists() else {}
    payload_passages = int(cat_data.get("passageCount", 0))

    # Write lazy-loaded per-source JSON files
    (VAULT_DIR / "lampungcysec.json").write_text(
        json.dumps(lampung_records, ensure_ascii=False), encoding="utf-8"
    )
    (VAULT_DIR / "hackerone.json").write_text(
        json.dumps(hackerone_records, ensure_ascii=False), encoding="utf-8"
    )
    (VAULT_DIR / "pentesterland.json").write_text(
        json.dumps(pentesterland_records, ensure_ascii=False), encoding="utf-8"
    )
    (VAULT_DIR / "github-curated.json").write_text(
        json.dumps(github_records, ensure_ascii=False), encoding="utf-8"
    )

    all_records = lampung_records + hackerone_records + pentesterland_records + github_records
    total_bounty_usd = round(sum(r["bountyNum"] for r in all_records), 2)

    global_cat_counts: dict[str, int] = {}
    for r in all_records:
        c = r["category"]
        global_cat_counts[c] = global_cat_counts.get(c, 0) + 1

    sorted_global_cats = [
        {"name": name, "count": cnt}
        for name, cnt in sorted(global_cat_counts.items(), key=lambda kv: (-kv[1], kv[0]))
    ]

    manifest = {
        "totalWriteups": len(all_records) + lab_count,
        "totalVaultRows": len(all_records),
        "totalBountyUsd": total_bounty_usd,
        "fullOfflineCount": lab_count + len(local_report_ids) + payload_passages,
        "labArticleCount": lab_count,
        "labPocBlocks": lab_poc_blocks,
        "localReportWriteupCount": len(local_report_ids),
        "payloadPassageCount": payload_passages,
        "sources": [
            {
                "id": "lampungcysec",
                "label": "LampungCySec",
                "count": len(lampung_records),
                "bountyUsd": round(sum(r["bountyNum"] for r in lampung_records), 2),
                "description": "4.723 write-up terkurasi dalam 9 kategori dengan metadata payload, attack vector & bypass.",
            },
            {
                "id": "labs",
                "label": "Lab Full PoC",
                "count": lab_count,
                "bountyUsd": 0,
                "description": f"{lab_count} artikel riset deep-dive & {lab_poc_blocks:,} blok PoC penuh tersimpan lokal.",
            },
            {
                "id": "hackerone",
                "label": "HackerOne",
                "count": len(hackerone_records),
                "bountyUsd": round(sum(r["bountyNum"] for r in hackerone_records), 2),
                "description": f"15.316 laporan publik HackerOne ({len(local_report_ids)} disertai full write-up lokal).",
            },
            {
                "id": "pentesterland",
                "label": "PentesterLand",
                "count": len(pentesterland_records),
                "bountyUsd": round(sum(r["bountyNum"] for r in pentesterland_records), 2),
                "description": "6.421 arsip write-up bug bounty komunitas lintas program & peneliti.",
            },
            {
                "id": "github",
                "label": "GitHub Curated",
                "count": len(github_records),
                "bountyUsd": round(sum(r["bountyNum"] for r in github_records), 2),
                "description": "Koleksi kurasi Awesome-Bugbounty-Writeups, Bug-Bounty-Reference & Awesome-BB.",
            },
        ],
        "lampungCategories": lampung_categories,
        "globalCategories": sorted_global_cats,
    }

    (VAULT_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print(
        f"\nMEGA VAULT READY: {manifest['totalWriteups']:,} total write-ups | "
        f"${total_bounty_usd:,.2f} bounties | {manifest['fullOfflineCount']:,} full offline items."
    )


if __name__ == "__main__":
    main()
