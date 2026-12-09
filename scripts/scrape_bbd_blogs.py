"""Scrape all ~70 full bug bounty write-up blog articles (with PoC screenshots!) from bugbountydirectory.com/blogs/* into vault articles shards."""
import json
import re
import sys
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scrape_vault_fulltext as svf  # noqa: E402

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
BBD_CACHE = ROOT / ".hexbrain_cache" / "bbd"
ARTICLES_DIR = ROOT / "public" / "archive" / "vault" / "articles"
PENTESTER_PATH = ROOT / "public" / "archive" / "vault" / "pentesterland.json"


def _fetch_cached(url: str, cname: str) -> str:
    BBD_CACHE.mkdir(parents=True, exist_ok=True)
    p = BBD_CACHE / cname
    if p.exists() and p.stat().st_size > 100:
        return p.read_text(encoding="utf-8")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            txt = resp.read().decode("utf-8", errors="replace")
            if txt:
                p.write_text(txt, encoding="utf-8")
            return txt
    except Exception:
        return ""


def _infer_bug_category(title: str) -> str:
    low = title.lower()
    for kws, cat in [
        (("xss", "cross-site scripting"), "XSS"),
        (("idor", "access control", "bola"), "IDOR"),
        (("ssrf",), "SSRF"),
        (("sql", "sqli"), "SQL Injection"),
        (("ato", "account takeover", "reset password", "2fa", "mfa", "oauth", "login"), "Account Takeover"),
        (("rce", "command injection", "deserial"), "RCE"),
        (("csrf",), "CSRF"),
        (("graphql",), "GraphQL"),
        (("crlf", "injection", "ssti", "xxe"), "Injection"),
        (("privilege", "escalation", "admin", "bypass"), "Privilege Escalation"),
        (("disclosure", "leak", "pii", "lfi", "traversal"), "File Disclosure"),
    ]:
        if any(kw in low for kw in kws):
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
        return f"${int(val):,}", val
    except ValueError:
        return "", 0.0


def main():
    sm = (BBD_CACHE / "sitemap.xml").read_text(encoding="utf-8")
    blog_urls = sorted(
        set(re.findall(r"<loc>(https://www\.bugbountydirectory\.com/blogs/[^<]+)</loc>", sm))
    )
    print(f"[BBD Blogs] Discovered {len(blog_urls)} blog write-up URLs.")

    shards: dict[int, dict[str, dict]] = {}
    for s in range(20):
        sp = ARTICLES_DIR / f"shard-{s}.json"
        shards[s] = json.loads(sp.read_text(encoding="utf-8")) if sp.exists() else {}

    pentester = json.loads(PENTESTER_PATH.read_text(encoding="utf-8"))
    existing_ids = {r.get("id") for r in pentester}

    raw_pages: list[tuple[str, str, str]] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {}
        for u in blog_urls:
            slug = u.rstrip("/").split("/")[-1]
            futs[pool.submit(_fetch_cached, u, f"blog_{slug}.html")] = (slug, u)
        for fut in as_completed(futs):
            slug, u = futs[fut]
            html = fut.result()
            if html and len(html) > 1000:
                raw_pages.append((slug, u, html))

    added = 0
    total_imgs = 0
    for slug, u, html in sorted(raw_pages):
        soup = BeautifulSoup(html, "html.parser")
        main = soup.find("article") or soup.find("main") or soup.body
        if not main:
            continue
        h1 = main.find("h1")
        title = h1.get_text(" ", strip=True) if h1 else slug.replace("-", " ").title()
        if not title or title.lower() == "page not found":
            continue

        blocks = svf.parse_article_html(html, u)
        if len(blocks) < 3:
            continue
        excerpt, code_count, read_mins, char_count = svf.summarize_blocks(blocks)
        if char_count < 350:
            continue

        img_srcs = [b["src"] for b in blocks if b.get("type") == "image"]
        total_imgs += len(img_srcs)
        rec_id = f"bbd-blog-{slug[:56]}"
        s_idx = zlib.crc32(rec_id.encode("utf-8")) % 20
        category = _infer_bug_category(title)
        bounty_str, bounty_num = _parse_bounty(title)

        shards[s_idx][rec_id] = {
            "id": rec_id,
            "title": title,
            "url": u,
            "source": "pentesterland",
            "sourceLabel": "BugBountyDirectory Blog",
            "category": category,
            "program": "Bug Bounty Research",
            "authors": "BugBountyDirectory Community",
            "bounty": bounty_str,
            "bountyNum": bounty_num,
            "date": "2025",
            "tags": [category, "BugBountyDirectory", "Full Write-Up"],
            "readingMinutes": read_mins,
            "codeCount": code_count,
            "imageCount": len(img_srcs),
            "coverImage": img_srcs[0] if img_srcs else "",
            "excerpt": excerpt,
            "blocks": blocks,
        }

        if rec_id not in existing_ids:
            existing_ids.add(rec_id)
            pentester.append({
                "id": rec_id,
                "source": "pentesterland",
                "sourceLabel": "BugBountyDirectory Blog",
                "category": category,
                "title": title,
                "program": "Bug Bounty Research",
                "authors": "BugBountyDirectory Community",
                "bounty": bounty_str,
                "bountyNum": bounty_num,
                "url": u,
                "date": "2025",
                "year": 2025,
                "upvotes": 20 + len(img_srcs) * 5 + code_count * 3,
                "tags": [category, "BugBountyDirectory", "Full Write-Up"],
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
    print(f"[BBD Blogs Done] Added {added} full visual write-ups ({total_imgs} PoC screenshots extracted!).")


if __name__ == "__main__":
    main()
