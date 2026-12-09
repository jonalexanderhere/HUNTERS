"""Aggregate Global & Indonesia Cybersecurity Data Breach News + Public Ransomware Incident Tracker (ransomware.live) for the Live Breach News page."""
import hashlib
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
OUT_PATH = ROOT / "public" / "archive" / "breach-news.json"

RSS_FEEDS = [
    ("BleepingComputer", "global", "breach-news", "https://www.bleepingcomputer.com/feed/"),
    ("The Hacker News", "global", "breach-news", "https://feeds.feedburner.com/TheHackersNews"),
    ("DataBreaches.net", "global", "breach-news", "https://www.databreaches.net/feed/"),
    ("Krebs on Security", "global", "breach-news", "https://krebsonsecurity.com/feed/"),
    ("The Record", "global", "breach-news", "https://therecord.media/feed"),
    ("CISA Advisories", "global", "advisory", "https://www.cisa.gov/cybersecurity-advisories/all.xml"),
    (
        "Cyber News Indonesia",
        "indonesia",
        "breach-news",
        "https://news.google.com/rss/search?q=kebocoran+data+OR+serangan+siber+OR+ransomware+OR+CSIRT+Indonesia&hl=id&gl=ID&ceid=ID:id",
    ),
    (
        "Breach & BSSN Indonesia",
        "indonesia",
        "breach-news",
        "https://news.google.com/rss/search?q=data+bocor+OR+peretasan+OR+BSSN+OR+hack+Indonesia&hl=id&gl=ID&ceid=ID:id",
    ),
]

RANSOMWARE_FEEDS = [
    "https://raw.githubusercontent.com/joshhighet/ransomwatch/main/posts.json",
    "https://data.ransomware.live/posts.json",
]


def _fetch(url: str, timeout: int = 20) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/rss+xml,application/xml,application/json,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read().decode("utf-8", errors="replace")
    except Exception as e:
        print(f"  [WARN] Feed error {url[:60]}: {e}")
        return ""


def _clean_html(raw: str) -> str:
    s = re.sub(r"<[^>]+>", " ", raw or "")
    s = re.sub(r"&nbsp;|&#160;", " ", s)
    s = re.sub(r"&amp;", "&", s)
    s = re.sub(r"&quot;", '"', s)
    s = re.sub(r"&#39;|&apos;", "'", s)
    return re.sub(r"\s+", " ", s).strip()


def _parse_iso(date_str: str) -> str:
    if not date_str:
        return ""
    try:
        dt = parsedate_to_datetime(date_str)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        m = re.match(r"(\d{4}-\d{2}-\d{2})", date_str)
        return m.group(1) + "T00:00:00Z" if m else ""


def _infer_tags(title: str, summary: str, region: str) -> list[str]:
    hay = f"{title} {summary}".lower()
    tags: list[str] = ["Indonesia" if region == "indonesia" else "Global"]
    for kw, lbl in [
        ("ransomware", "Ransomware"),
        ("breach", "Data Breach"),
        ("bocor", "Kebocoran Data"),
        ("leak", "Data Leak"),
        ("zero-day", "Zero-Day"),
        ("cve-", "CVE"),
        ("csirt", "CSIRT"),
        ("bssn", "BSSN"),
        ("phish", "Phishing"),
        ("malware", "Malware"),
        ("ddos", "DDoS"),
        ("apt", "APT"),
    ]:
        if kw in hay and lbl not in tags:
            tags.append(lbl)
    return tags[:4]


def _parse_rss(source: str, region: str, kind: str, xml_text: str) -> list[dict]:
    if not xml_text:
        return []
    out: list[dict] = []
    try:
        root = ET.fromstring(xml_text)
    except Exception:
        return []

    for item in root.findall(".//item")[:45]:
        title = _clean_html(item.findtext("title") or "")
        link = (item.findtext("link") or "").strip()
        pub = _parse_iso(item.findtext("pubDate") or "")
        desc = _clean_html(item.findtext("description") or "")[:320]
        if not title or not link:
            continue
        # For Google News RSS, strip trailing " - Publisher" into source label if present
        pub_source = source
        src_el = item.find("source")
        if src_el is not None and src_el.text:
            pub_source = src_el.text.strip()
        hid = hashlib.sha1(link.encode("utf-8")).hexdigest()[:12]
        out.append({
            "id": f"news-{hid}",
            "title": title,
            "url": link,
            "source": pub_source,
            "region": region,
            "kind": kind,
            "publishedAt": pub,
            "summary": desc if desc != title else "",
            "tags": _infer_tags(title, desc, region),
        })
    return out


def _fetch_ransomware_watch() -> list[dict]:
    posts = []
    for feed_u in RANSOMWARE_FEEDS:
        raw = _fetch(feed_u, timeout=25)
        if raw and raw.lstrip().startswith("["):
            try:
                posts = json.loads(raw)
                if posts:
                    break
            except Exception:
                continue
    if not posts:
        return []

    # Sort newest discovered first
    posts.sort(key=lambda x: str(x.get("discovered") or x.get("published") or ""), reverse=True)
    global_pick = posts[:140]
    id_pick = [
        p
        for p in posts
        if (p.get("country") or "").upper() == "ID"
        or any(
            kw in f"{p.get('post_title','')} {p.get('website','')} {p.get('description','')}".lower()
            for kw in (".go.id", ".ac.id", ".co.id", ".or.id", "indonesia", "jakarta", "bandung", "surabaya", "pt ")
        )
    ][:120]

    seen: set[str] = set()
    incidents: list[dict] = []
    for p in id_pick + global_pick:
        victim = (p.get("post_title") or "").strip()
        group = (p.get("group_name") or "Unknown Group").strip()
        disc = str(p.get("discovered") or p.get("published") or "")[:19].replace(" ", "T")
        if disc and not disc.endswith("Z"):
            disc += "Z"
        country = (p.get("country") or "").upper()
        activity = (p.get("activity") or "").strip()
        key = f"{victim.lower()}::{group.lower()}"
        if not victim or key in seen:
            continue
        seen.add(key)
        region = "indonesia" if country == "ID" else "global"
        hid = hashlib.sha1(key.encode("utf-8")).hexdigest()[:12]
        desc = (p.get("description") or "").strip()[:260]
        if not desc:
            desc = f"Insiden ransomware/claim kebocoran dilaporkan oleh kelompok {group}" + (f" di sektor {activity}" if activity else "") + "."
        incidents.append({
            "id": f"rw-{hid}",
            "title": f"{victim} — Claimed by {group}",
            "victim": victim,
            "group": group,
            "country": country or "GLOBAL",
            "sector": activity or "General",
            "url": f"https://www.ransomware.live/id/{p.get('id')}" if p.get("id") else "https://www.ransomware.live/",
            "source": "Ransomware.live Intel",
            "region": region,
            "kind": "ransomware-watch",
            "publishedAt": disc,
            "summary": desc,
            "tags": [t for t in [group, country or "Global", activity or "Ransomware"] if t][:4],
        })
    return incidents


def main():
    all_items: list[dict] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {pool.submit(_fetch, u): (src, reg, knd) for src, reg, knd, u in RSS_FEEDS}
        rw_fut = pool.submit(_fetch_ransomware_watch)
        for fut in as_completed(futs):
            src, reg, knd = futs[fut]
            parsed = _parse_rss(src, reg, knd, fut.result())
            print(f"[BreachNews] {src:22s}: {len(parsed)} articles")
            all_items.extend(parsed)
        rw_items = rw_fut.result()
        print(f"[BreachNews] Ransomware.live Watch: {len(rw_items)} incidents (ID={sum(1 for x in rw_items if x['region']=='indonesia')})")
        all_items.extend(rw_items)

    # Deduplicate by normalized title + URL
    seen_key: set[str] = set()
    unique_items: list[dict] = []
    for it in all_items:
        tk = re.sub(r"[^a-z0-9]+", "", it["title"].lower())[:64]
        if tk in seen_key:
            continue
        seen_key.add(tk)
        unique_items.append(it)

    unique_items.sort(key=lambda x: x.get("publishedAt") or "", reverse=True)

    bundle = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "totalItems": len(unique_items),
        "globalCount": sum(1 for x in unique_items if x["region"] == "global"),
        "indonesiaCount": sum(1 for x in unique_items if x["region"] == "indonesia"),
        "ransomwareCount": sum(1 for x in unique_items if x["kind"] == "ransomware-watch"),
        "advisoryCount": sum(1 for x in unique_items if x["kind"] == "advisory"),
        "items": unique_items,
    }
    OUT_PATH.write_text(json.dumps(bundle, ensure_ascii=False), encoding="utf-8")
    sz_kb = OUT_PATH.stat().st_size / 1024
    print(
        f"[BreachNews Done] Saved {len(unique_items)} items "
        f"(Global={bundle['globalCount']}, Indonesia={bundle['indonesiaCount']}, RansomwareWatch={bundle['ransomwareCount']}) ({sz_kb:.0f} KB)."
    )


if __name__ == "__main__":
    main()
