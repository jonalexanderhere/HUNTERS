"""Scrape FULL Medium write-ups (2024-2026!) via public Medium publication & researcher RSS feeds (content:encoded HTML + miro.medium.com screenshots)."""
import hashlib
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zlib
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from email.utils import parsedate_to_datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scrape_vault_fulltext as svf  # noqa: E402

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
CACHE_DIR = ROOT / ".hexbrain_cache" / "medium_rss"
VAULT_DIR = ROOT / "public" / "archive" / "vault"
ARTICLES_DIR = VAULT_DIR / "articles"
PENTESTER_PATH = VAULT_DIR / "pentesterland.json"
LAMPUNG_PATH = VAULT_DIR / "lampungcysec.json"

PUBLICATION_FEEDS = [
    ("InfoSec Write-Ups", "https://infosecwriteups.com/feed"),
    ("System Weakness", "https://systemweakness.com/feed"),
    ("OSINT Team", "https://osintteam.blog/feed"),
    ("The First Digit", "https://medium.com/feed/the-first-digit"),
    ("Immunefi", "https://medium.com/feed/immunefi"),
    ("HackenProof", "https://medium.com/feed/hackenproof"),
    ("CTF Writeups", "https://medium.com/feed/ctf-writeups"),
    ("Pentester Academy", "https://medium.com/feed/pentester-academy"),
    ("Bug Bounty Writeup", "https://medium.com/feed/bugbountywriteup"),
    ("SecResearch", "https://medium.com/feed/tag/bug-bounty"),
]


def _fetch_feed(url: str, cname: str) -> str:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    fp = CACHE_DIR / cname
    if fp.exists() and fp.stat().st_size > 120:
        return fp.read_text(encoding="utf-8", errors="replace")
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/rss+xml,application/xml,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=16) as r:
            txt = r.read().decode("utf-8", errors="replace")
            if "<item>" in txt:
                fp.write_text(txt, encoding="utf-8")
            return txt
    except Exception:
        return ""


def _infer_category(title: str, tags: list[str]) -> str:
    hay = (title + " " + " ".join(tags)).lower()
    for kws, cat in [
        (("xss", "cross-site scripting"), "XSS"),
        (("idor", "bola", "access control"), "IDOR"),
        (("ssrf",), "SSRF"),
        (("sql", "sqli"), "SQL Injection"),
        (("account takeover", "ato", "2fa", "mfa", "oauth", "password reset"), "Account Takeover"),
        (("rce", "remote code", "command injection", "deserial"), "RCE"),
        (("csrf",), "CSRF"),
        (("graphql",), "GraphQL"),
        (("web3", "solidity", "smart contract", "defi"), "Web3 / Blockchain"),
        (("ctf", "htb", "hackthebox", "tryhackme"), "CTF Write-Up"),
        (("privilege escalation", "lpe", "privesc", "admin"), "Privilege Escalation"),
        (("lfi", "path traversal", "file disclosure", "xxe", "ssti"), "File Disclosure"),
    ]:
        if any(kw in hay for kw in kws):
            return cat
    return "Bug Bounty"


def _parse_bounty(title: str) -> tuple[str, float]:
    m = re.search(r"\$\s*([\d,.]+)\s*(k)?", title, re.I)
    if not m:
        return "", 0.0
    try:
        val = float(m.group(1).replace(",", ""))
        if m.group(2):
            val *= 1000.0
        if val > 5_000_000:
            return "", 0.0
        return f"${int(val):,}", val
    except ValueError:
        return "", 0.0


def _parse_date(raw: str) -> tuple[str, int]:
    if not raw:
        return "2026-01-01", 2026
    try:
        dt = parsedate_to_datetime(raw)
        return dt.strftime("%Y-%m-%d"), dt.year
    except Exception:
        m = re.search(r"(20\d{2})", raw)
        yr = int(m.group(1)) if m else 2026
        return f"{yr}-01-01", yr


def main():
    lampung = json.loads(LAMPUNG_PATH.read_text(encoding="utf-8"))
    pentester = json.loads(PENTESTER_PATH.read_text(encoding="utf-8"))

    # Discover top 65 active Medium @handles referenced in our vault
    handle_counts: Counter = Counter()
    for row in lampung + pentester:
        u = row.get("url") or ""
        m = re.search(r"medium\.com/(@[a-zA-Z0-9_.\-]{3,40})/", u)
        if m:
            handle_counts[m.group(1)] += 1
        m2 = re.match(r"https?://([a-zA-Z0-9\-]{3,35})\.medium\.com/", u)
        if m2 and m2.group(1) not in {"www", "api", "cdn", "help", "blog"}:
            handle_counts["@" + m2.group(1)] += 1

    top_handles = [h for h, _ in handle_counts.most_common(65)]
    feed_jobs: list[tuple[str, str, str]] = []
    for pub_name, url in PUBLICATION_FEEDS:
        slug = re.sub(r"[^a-z0-9]+", "_", pub_name.lower()).strip("_")
        feed_jobs.append((pub_name, url, f"pub_{slug}.xml"))
    for handle in top_handles:
        hclean = re.sub(r"[^a-z0-9_]+", "_", handle.lower()).strip("_")
        feed_jobs.append((f"Medium {handle}", f"https://medium.com/feed/{handle}", f"user_{hclean}.xml"))

    print(f"[Medium Full] Fetching {len(feed_jobs)} official Medium RSS feeds (publications + top {len(top_handles)} researchers)...")
    xml_results: list[tuple[str, str]] = []
    with ThreadPoolExecutor(max_workers=10) as pool:
        futs = {pool.submit(_fetch_feed, u, cn): src for src, u, cn in feed_jobs}
        for fut in as_completed(futs):
            xml = fut.result()
            if xml and "<item>" in xml:
                xml_results.append((futs[fut], xml))

    print(f"[Medium Full] Retrieved {len(xml_results)} active Medium RSS feeds. Parsing full HTML articles...")

    shards: dict[int, dict[str, dict]] = {}
    for s in range(20):
        sp = ARTICLES_DIR / f"shard-{s}.json"
        shards[s] = json.loads(sp.read_text(encoding="utf-8")) if sp.exists() else {}

    existing_urls = {r.get("url", "").split("?")[0].rstrip("/").lower() for r in pentester}
    ns = {"content": "http://purl.org/rss/1.0/modules/content/", "dc": "http://purl.org/dc/elements/1.1/"}

    added = 0
    count_2026 = 0
    total_imgs = 0
    seen_links: set[str] = set()

    for feed_label, xml_text in sorted(xml_results):
        try:
            root = ET.fromstring(xml_text)
        except Exception:
            continue

        for item in root.findall(".//item"):
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip().split("?")[0]
            if not title or not link or link.lower() in seen_links:
                continue
            seen_links.add(link.lower())

            encoded = item.findtext("content:encoded", namespaces=ns) or ""
            if len(encoded) < 900:
                continue

            blocks = svf.parse_article_html(encoded, link)
            if len(blocks) < 3:
                continue
            excerpt, code_count, read_mins, char_count = svf.summarize_blocks(blocks)
            if char_count < 500:
                continue

            author = (item.findtext("dc:creator", namespaces=ns) or feed_label).strip()
            pub_date, year = _parse_date(item.findtext("pubDate") or "")
            raw_cats = [c.text.strip() for c in item.findall("category") if c.text and len(c.text.strip()) <= 32]
            cat = _infer_category(title, raw_cats)
            bounty_str, bounty_num = _parse_bounty(title)
            img_srcs = [b["src"] for b in blocks if b.get("type") == "image"]
            total_imgs += len(img_srcs)
            if year >= 2026:
                count_2026 += 1

            short_h = hashlib.sha1(link.encode("utf-8")).hexdigest()[:10]
            rec_id = f"med-{short_h}"
            s_idx = zlib.crc32(rec_id.encode("utf-8")) % 20
            tags = list(dict.fromkeys([cat, "Medium Full", str(year)] + raw_cats[:3]))[:6]

            shards[s_idx][rec_id] = {
                "id": rec_id,
                "title": title,
                "url": link,
                "source": "pentesterland",
                "sourceLabel": f"Medium · {feed_label}",
                "category": cat,
                "program": feed_label,
                "authors": author,
                "bounty": bounty_str,
                "bountyNum": bounty_num,
                "date": pub_date,
                "tags": tags,
                "readingMinutes": read_mins,
                "codeCount": code_count,
                "imageCount": len(img_srcs),
                "coverImage": img_srcs[0] if img_srcs else "",
                "excerpt": excerpt,
                "blocks": blocks,
            }

            if link.rstrip("/").lower() not in existing_urls:
                existing_urls.add(link.rstrip("/").lower())
                pentester.append({
                    "id": rec_id,
                    "source": "pentesterland",
                    "sourceLabel": "Medium Full",
                    "category": cat,
                    "title": title,
                    "program": feed_label,
                    "authors": author,
                    "bounty": bounty_str,
                    "bountyNum": bounty_num,
                    "url": link,
                    "date": pub_date,
                    "year": year,
                    "upvotes": 25 + len(img_srcs) * 4 + code_count * 4 + (20 if year >= 2026 else 0),
                    "tags": tags,
                    "hasFullArticle": True,
                    "articleShard": s_idx,
                    "readingMinutes": read_mins,
                    "codeCount": code_count,
                    "imageCount": len(img_srcs),
                    "coverImage": img_srcs[0] if img_srcs else "",
                    "excerpt": excerpt,
                })
            added += 1

    for s_idx, smap in shards.items():
        (ARTICLES_DIR / f"shard-{s_idx}.json").write_text(
            json.dumps(smap, ensure_ascii=False), encoding="utf-8"
        )
    PENTESTER_PATH.write_text(json.dumps(pentester, ensure_ascii=False), encoding="utf-8")
    print(f"[Medium Full Done] Saved {added} FULL Medium articles ({count_2026} from 2026, {total_imgs} PoC screenshots extracted!).")


if __name__ == "__main__":
    main()
