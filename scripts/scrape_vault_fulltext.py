import concurrent.futures
import glob
import hashlib
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib
from pathlib import Path
from bs4 import BeautifulSoup, NavigableString, Tag

BASE_DIR = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
ARCHIVE_DIR = BASE_DIR / "public" / "archive"
VAULT_DIR = ARCHIVE_DIR / "vault"
REPORTS_DIR = ARCHIVE_DIR / "reports"
ARTICLES_DIR = VAULT_DIR / "articles"
CACHE_DIR = BASE_DIR / ".hexbrain_cache"
HTML_CACHE_DIR = CACHE_DIR / "vault_html"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; HuntersResearchReader/2.0)",
    "Accept": "text/html,application/json,*/*",
}

EXCLUDED_HOSTS = (
    "medium.com",
    "infosecwriteups.com",
    "systemweakness.com",
    "web.archive.org",
    "twitter.com",
    "x.com",
    "youtube.com",
    "youtu.be",
    "linkedin.com",
    "hackerone.com",
    "bugcrowd.com",
    "drive.google.com",
    "docs.google.com",
    "facebook.com",
    "vimeo.com",
)

SKIP_EXTS = (".pdf", ".mp4", ".png", ".jpg", ".jpeg", ".gif", ".zip", ".webp", ".svg")

BLOCK_TAGS = {
    "p",
    "pre",
    "figure",
    "blockquote",
    "ul",
    "ol",
    "table",
    "hr",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "div",
    "section",
    "article",
    "img",
    "picture",
}

BAD_IMG_SUBSTRINGS = (
    "gravatar.com",
    "avatar",
    "emoji",
    "pixel",
    "analytics",
    "doubleclick",
    "shields.io",
    "badge",
    "favicon",
    "1x1",
    "spinner",
    "ads",
)

NOISE_CLASS_RE = re.compile(
    r"(comment|sidebar|related|share|social|newsletter|cookie|menu|nav|breadcrumb|author-bio|pagination|footer|header)",
    re.I,
)
HTTP_RE = re.compile(r"^(GET|POST|PUT|DELETE|PATCH|OPTIONS|HEAD|HTTP/\d\.\d)\s", re.M)

_host_locks_guard = threading.Lock()
_host_locks: dict[str, threading.Lock] = {}
_host_last_ts: dict[str, float] = {}


def get_host_lock(host: str) -> threading.Lock:
    with _host_locks_guard:
        if host not in _host_locks:
            _host_locks[host] = threading.Lock()
        return _host_locks[host]


def fetch_with_rate_limit(url: str, cache_path: Path, min_gap: float = 0.4, timeout: int = 10) -> str:
    if cache_path.exists() and cache_path.stat().st_size > 0:
        content = cache_path.read_text(encoding="utf-8", errors="replace")
        if content == "__SKIP__":
            return ""
        return content

    host = urllib.parse.urlparse(url).netloc.lower()
    lock = get_host_lock(host)
    with lock:
        now = time.time()
        last = _host_last_ts.get(host, 0.0)
        if now - last < min_gap:
            time.sleep(min_gap - (now - last))
        _host_last_ts[host] = time.time()

    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            if ctype and not any(t in ctype for t in ("text/", "json", "xml", "xhtml")):
                cache_path.write_text("__SKIP__", encoding="utf-8")
                return ""
            raw = resp.read(2_000_000).decode("utf-8", errors="replace")
            if any(
                marker in raw[:4000]
                for marker in (
                    "Just a moment...",
                    "cf-browser-verification",
                    "Attention Required! | Cloudflare",
                )
            ):
                cache_path.write_text("__SKIP__", encoding="utf-8")
                return ""
            cache_path.write_text(raw, encoding="utf-8")
            return raw
    except Exception:
        cache_path.write_text("__SKIP__", encoding="utf-8")
        return ""


def decode_cfemail(hex_str: str) -> str:
    try:
        raw = bytes.fromhex(hex_str)
        key = raw[0]
        return bytes(b ^ key for b in raw[1:]).decode("utf-8", errors="replace")
    except Exception:
        return "[email]"


def collapse_ws(text: str) -> str:
    return re.sub(r"[ \t\r\n]+", " ", text.replace("\xa0", " "))


def merge_inlines(nodes: list[dict]) -> list[dict]:
    merged: list[dict] = []
    for node in nodes:
        if node["t"] == "text":
            if not node["v"]:
                continue
            if merged and merged[-1]["t"] == "text":
                merged[-1]["v"] += node["v"]
            else:
                merged.append({"t": "text", "v": node["v"]})
        else:
            merged.append(node)
    if merged and merged[0]["t"] == "text":
        merged[0]["v"] = merged[0]["v"].lstrip()
        if not merged[0]["v"]:
            merged.pop(0)
    if merged and merged[-1]["t"] == "text":
        merged[-1]["v"] = merged[-1]["v"].rstrip()
        if not merged[-1]["v"]:
            merged.pop()
    return merged


def parse_inlines(children) -> list[dict]:
    out: list[dict] = []
    for child in children:
        if isinstance(child, NavigableString):
            v = collapse_ws(str(child))
            if v:
                out.append({"t": "text", "v": v})
        elif isinstance(child, Tag):
            name = child.name.lower()
            if name == "br":
                out.append({"t": "br"})
            elif name in ("code", "kbd", "samp"):
                cv = child.get_text().replace("\xa0", " ").strip()
                if cv:
                    out.append({"t": "code", "v": cv})
            elif name in ("strong", "b"):
                inner = merge_inlines(parse_inlines(child.children))
                if inner:
                    out.append({"t": "strong", "c": inner})
            elif name in ("em", "i"):
                inner = merge_inlines(parse_inlines(child.children))
                if inner:
                    out.append({"t": "em", "c": inner})
            elif name == "a":
                href = (child.get("href") or "").strip()
                inner = merge_inlines(parse_inlines(child.children))
                if href.startswith(("http://", "https://")) and "/cdn-cgi/" not in href:
                    out.append({"t": "link", "href": href, "c": inner or [{"t": "text", "v": href}]})
                else:
                    out.extend(inner)
            else:
                out.extend(parse_inlines(child.children))
    return out


def detect_code_lang(tag: Tag, code_str: str) -> str:
    classes = " ".join(tag.get("class") or [])
    code_child = tag.find("code")
    if code_child:
        classes += " " + " ".join(code_child.get("class") or [])
    m = re.search(r"(?:language-|lang-|brush:\s*)([a-zA-Z0-9_+#-]+)", classes)
    if m:
        return m.group(1).lower()
    if HTTP_RE.match(code_str.lstrip()):
        return "http"
    if code_str.lstrip().startswith(("{", "[")) and ":" in code_str:
        return "json"
    if "import " in code_str or "def " in code_str:
        return "python"
    if "function " in code_str or "const " in code_str:
        return "javascript"
    if "SELECT " in code_str.upper() or "UNION " in code_str.upper():
        return "sql"
    return "code"


def extract_img_block(img_tag: Tag, base_url: str = "", caption: str = "") -> dict | None:
    raw = (
        img_tag.get("data-src")
        or img_tag.get("data-lazy-src")
        or img_tag.get("data-original")
        or img_tag.get("src")
        or ""
    ).strip()
    if not raw and img_tag.get("srcset"):
        raw = str(img_tag.get("srcset")).split(",")[0].strip().split(" ")[0].strip()
    if not raw or raw.startswith(("data:", "blob:", "javascript:")):
        return None
    full_url = urllib.parse.urljoin(base_url, raw) if base_url else raw
    if not full_url.startswith(("http://", "https://")):
        return None
    low = full_url.lower()
    if low.endswith(".svg") or any(b in low for b in BAD_IMG_SUBSTRINGS):
        return None
    try:
        w = int(re.sub(r"[^\d]", "", str(img_tag.get("width") or "")) or "0")
        h = int(re.sub(r"[^\d]", "", str(img_tag.get("height") or "")) or "0")
        if (0 < w < 80) or (0 < h < 50):
            return None
    except ValueError:
        pass
    alt = (img_tag.get("alt") or "").strip()[:180]
    return {"type": "image", "src": full_url, "alt": alt, "caption": caption.strip()[:220]}


def html_to_blocks(container: Tag, base_url: str = "") -> list[dict]:
    blocks: list[dict] = []
    pending = []

    def flush():
        nonlocal pending
        if not pending:
            return
        inlines = merge_inlines(parse_inlines(pending))
        pending = []
        if inlines:
            blocks.append({"type": "paragraph", "inlines": inlines})

    for child in container.children:
        if isinstance(child, NavigableString):
            if str(child).strip() or pending:
                pending.append(child)
            continue
        if not isinstance(child, Tag):
            continue

        name = child.name.lower()
        if name in ("script", "style", "svg", "noscript", "iframe", "form", "button", "nav", "header", "footer", "aside"):
            continue

        if name not in BLOCK_TAGS:
            pending.append(child)
            continue

        flush()

        if name in ("h1", "h2", "h3", "h4", "h5", "h6"):
            txt = child.get_text(" ", strip=True)
            if txt:
                blocks.append({"type": "heading", "level": min(int(name[1]), 4), "text": txt})
        elif name == "p":
            inlines = merge_inlines(parse_inlines(child.children))
            if inlines:
                blocks.append({"type": "paragraph", "inlines": inlines})
            for img in child.find_all("img"):
                ib = extract_img_block(img, base_url)
                if ib:
                    blocks.append(ib)
        elif name in ("img", "picture"):
            img = child if name == "img" else child.find("img")
            if img:
                ib = extract_img_block(img, base_url)
                if ib:
                    blocks.append(ib)
        elif name == "pre":
            for g in child.find_all(class_=re.compile(r"gutter|line-numbers|lineno")):
                g.decompose()
            code_txt = child.get_text().replace("\xa0", " ").strip("\r\n")
            if code_txt:
                blocks.append({"type": "code", "language": detect_code_lang(child, code_txt), "code": code_txt})
        elif name == "figure":
            pre = child.find("pre")
            if pre:
                for g in pre.find_all(class_=re.compile(r"gutter|line-numbers|lineno")):
                    g.decompose()
                code_txt = pre.get_text().replace("\xa0", " ").strip("\r\n")
                if code_txt:
                    blocks.append({"type": "code", "language": detect_code_lang(pre, code_txt), "code": code_txt})
            else:
                fc = child.find("figcaption")
                cap = fc.get_text(" ", strip=True) if fc else ""
                imgs = child.find_all("img")
                emitted_img = False
                for idx_i, img in enumerate(imgs):
                    ib = extract_img_block(img, base_url, cap if idx_i == 0 else "")
                    if ib:
                        blocks.append(ib)
                        emitted_img = True
                if cap and not emitted_img:
                    blocks.append({"type": "paragraph", "inlines": [{"t": "em", "c": [{"t": "text", "v": cap}]}]})
        elif name == "blockquote":
            inner = html_to_blocks(child, base_url)
            if inner:
                blocks.append({"type": "blockquote", "blocks": inner})
        elif name in ("ul", "ol"):
            ordered = name == "ol"
            items = []
            for li in child.find_all("li", recursive=False):
                li_b = html_to_blocks(li, base_url)
                if li_b:
                    items.append(li_b)
            if items:
                blocks.append({"type": "list", "ordered": ordered, "items": items})
        elif name == "table":
            headers = []
            rows = []
            thead = child.find("thead")
            if thead and thead.find("tr"):
                for cell in thead.find("tr").find_all(["th", "td"], recursive=False):
                    headers.append(merge_inlines(parse_inlines(cell.children)))
            tbody = child.find("tbody") or child
            for tr in tbody.find_all("tr", recursive=False):
                rc = [merge_inlines(parse_inlines(c.children)) for c in tr.find_all(["td", "th"], recursive=False)]
                if rc:
                    if not headers and tr.find("th"):
                        headers = rc
                    else:
                        rows.append(rc)
            if not headers and rows:
                headers = rows.pop(0)
            if headers or rows:
                blocks.append({"type": "table", "headers": headers, "rows": rows})
        elif name == "hr":
            blocks.append({"type": "hr"})
        elif name in ("div", "section", "article"):
            direct_pre = child.find("pre", recursive=False)
            if direct_pre and len(child.find_all(True, recursive=False)) == 1:
                code_txt = direct_pre.get_text().replace("\xa0", " ").strip("\r\n")
                if code_txt:
                    blocks.append({"type": "code", "language": detect_code_lang(child, code_txt), "code": code_txt})
            else:
                blocks.extend(html_to_blocks(child, base_url))

    flush()
    return blocks


def summarize_blocks(blocks: list[dict]) -> tuple[str, int, int, int]:
    texts: list[str] = []
    code_count = 0
    word_count = 0
    char_count = 0

    def walk_inlines(inlines: list[dict]) -> str:
        out = []
        for n in inlines:
            if n["t"] in ("text", "code"):
                out.append(n["v"])
            elif n["t"] in ("strong", "em", "link"):
                out.append(walk_inlines(n["c"]))
        return "".join(out)

    def walk(blist: list[dict]):
        nonlocal code_count, word_count, char_count
        for b in blist:
            bt = b["type"]
            if bt == "paragraph":
                s = walk_inlines(b["inlines"]).strip()
                if s:
                    texts.append(s)
                    word_count += len(s.split())
                    char_count += len(s)
            elif bt == "heading":
                word_count += len(b["text"].split())
                char_count += len(b["text"])
            elif bt == "blockquote":
                walk(b["blocks"])
            elif bt == "list":
                for it in b["items"]:
                    walk(it)
            elif bt == "code":
                code_count += 1
                word_count += len(b["code"].split())

    walk(blocks)
    excerpt = re.sub(r"\s+", " ", " ".join(texts)).strip()[:220]
    read_mins = max(2, round(word_count / 210))
    return excerpt, code_count, read_mins, char_count


def parse_article_html(raw_html: str, base_url: str = "") -> list[dict]:
    soup = BeautifulSoup(raw_html, "html.parser")
    for el in soup.find_all(attrs={"data-cfemail": True}):
        el.replace_with(NavigableString(decode_cfemail(el["data-cfemail"])))

    for tag in soup(["script", "style", "nav", "header", "footer", "aside", "form", "svg", "noscript", "iframe"]):
        tag.decompose()

    for el in list(soup.find_all(True)):
        if not el.attrs:
            continue
        cls_id = " ".join(el.get("class") or []) + " " + str(el.get("id") or "")
        if cls_id.strip() and NOISE_CLASS_RE.search(cls_id):
            if el.name not in ("html", "body", "main", "article"):
                el.decompose()

    container = (
        soup.find("article")
        or soup.find("main")
        or soup.find("div", class_=re.compile(r"entry-content|post-content|article-content|markdown-body|prose|post-body|blog-post", re.I))
        or soup.body
        or soup
    )
    return html_to_blocks(container, base_url)


def part_a_hackerone(lampung: list[dict], hackerone: list[dict]) -> tuple[int, int]:
    print("=== Part A: Linking & Fetching HackerOne Reports from LampungCySec ===")
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    shards: dict[int, dict[str, dict]] = {}
    local_ids: set[int] = set()

    for s_idx in range(20):
        spath = REPORTS_DIR / f"shard-{s_idx}.json"
        if spath.exists():
            data = json.loads(spath.read_text(encoding="utf-8"))
        else:
            data = {}
        shards[s_idx] = data
        for k in data.keys():
            if str(k).isdigit():
                local_ids.add(int(k))

    missing_candidates: dict[int, float] = {}
    for rec in lampung:
        m = re.search(r"hackerone\.com/reports/(\d+)", rec.get("url") or "")
        if m:
            rid = int(m.group(1))
            rec["reportId"] = rid
            if rid in local_ids:
                rec["hasLocalWriteup"] = True
            else:
                prev_b = missing_candidates.get(rid, -1.0)
                if rec.get("bountyNum", 0.0) > prev_b:
                    missing_candidates[rid] = float(rec.get("bountyNum", 0.0))

    sorted_missing = [
        rid for rid, _ in sorted(missing_candidates.items(), key=lambda kv: -kv[1])
    ][:260]

    print(f"  Already local: {len(local_ids)} | Missing LampungCySec H1 targets: {len(missing_candidates)} | Fetching up to {len(sorted_missing)}...")
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    added = 0

    for idx, rid in enumerate(sorted_missing, start=1):
        cfile = CACHE_DIR / f"report_{rid}.json"
        raw = fetch_with_rate_limit(
            f"https://hexbrainai.com/report/{rid}.json",
            cfile,
            min_gap=0.30,
            timeout=12,
        )
        if not raw:
            continue
        try:
            rdata = json.loads(raw)
        except Exception:
            continue
        if not ((rdata.get("writeup") or "").strip() or (rdata.get("summary") or "").strip()):
            continue

        s_idx = rid % 20
        shards[s_idx][str(rid)] = {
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
        local_ids.add(rid)
        added += 1
        if idx % 65 == 0:
            print(f"    -> Checked {idx}/{len(sorted_missing)} reports (+{added} full write-ups saved)")

    for s_idx, smap in shards.items():
        (REPORTS_DIR / f"shard-{s_idx}.json").write_text(
            json.dumps(smap, ensure_ascii=False), encoding="utf-8"
        )

    for rec in lampung:
        rid = rec.get("reportId")
        if rid and rid in local_ids:
            rec["hasLocalWriteup"] = True

    for rec in hackerone:
        rid = rec.get("reportId")
        if rid and rid in local_ids:
            rec["hasLocalWriteup"] = True

    hackerone.sort(
        key=lambda r: (
            0 if r.get("hasLocalWriteup") else 1,
            -r.get("bountyNum", 0.0),
            -r.get("upvotes", 0),
        )
    )

    rep_index_path = ARCHIVE_DIR / "reports-index.json"
    if rep_index_path.exists():
        rep_idx = json.loads(rep_index_path.read_text(encoding="utf-8"))
        for r in rep_idx.get("reports", []):
            if r.get("id") in local_ids:
                r["hasLocalWriteup"] = True
        rep_idx["fullLocalWriteupCount"] = len(local_ids)
        rep_index_path.write_text(json.dumps(rep_idx, ensure_ascii=False), encoding="utf-8")

    print(f"  -> Part A complete: +{added} new HackerOne write-ups | {len(local_ids)} total local HackerOne reports.")
    return len(local_ids), added


def is_eligible_blog_url(url: str) -> bool:
    if not url or not url.startswith(("http://", "https://")):
        return False
    parsed = urllib.parse.urlparse(url)
    host = parsed.netloc.lower()
    path = parsed.path.lower()
    if any(h == host or host.endswith("." + h) or h in host for h in EXCLUDED_HOSTS):
        return False
    if path.endswith(SKIP_EXTS):
        return False
    return True


def scrape_single_record(rec: dict) -> tuple[dict, dict | None]:
    url = rec["url"]
    h = hashlib.sha1(url.encode("utf-8")).hexdigest()[:12]
    cpath = HTML_CACHE_DIR / f"{h}.html"
    raw = fetch_with_rate_limit(url, cpath, min_gap=0.40, timeout=10)
    if not raw or len(raw) < 600:
        return rec, None

    blocks = parse_article_html(raw, url)
    if len(blocks) < 3:
        return rec, None

    excerpt, code_count, read_mins, char_count = summarize_blocks(blocks)
    if char_count < 500:
        return rec, None

    img_srcs = [b["src"] for b in blocks if b.get("type") == "image"]
    shard_idx = zlib.crc32(rec["id"].encode("utf-8")) % 20
    article_obj = {
        "id": rec["id"],
        "title": rec["title"],
        "url": rec["url"],
        "source": rec["source"],
        "sourceLabel": rec["sourceLabel"],
        "category": rec["category"],
        "program": rec["program"],
        "authors": rec["authors"],
        "bounty": rec["bounty"],
        "bountyNum": rec["bountyNum"],
        "date": rec["date"],
        "tags": rec["tags"],
        "details": rec.get("details"),
        "readingMinutes": read_mins,
        "codeCount": code_count,
        "imageCount": len(img_srcs),
        "coverImage": img_srcs[0] if img_srcs else "",
        "excerpt": excerpt,
        "blocks": blocks,
    }
    return rec, {"shard": shard_idx, "article": article_obj}


def part_b_open_blogs(lampung: list[dict], target_articles: int = 450, max_attempts: int = 900) -> int:
    print(f"=== Part B: Scraping up to {target_articles} Full Researcher Blog Articles ===")
    HTML_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    ARTICLES_DIR.mkdir(parents=True, exist_ok=True)

    # Group eligible records by category sorted by bounty descending, then round-robin
    by_cat: dict[str, list[dict]] = {}
    for rec in lampung:
        if rec.get("hasLocalWriteup"):
            continue
        if is_eligible_blog_url(rec.get("url", "")):
            by_cat.setdefault(rec["category"], []).append(rec)

    for cat in by_cat:
        by_cat[cat].sort(key=lambda r: (-r.get("bountyNum", 0.0), -r.get("year", 0)))

    candidates: list[dict] = []
    seen_urls: set[str] = set()
    max_len = max((len(v) for v in by_cat.values()), default=0)
    for i in range(max_len):
        for cat in sorted(by_cat.keys()):
            if i < len(by_cat[cat]):
                r = by_cat[cat][i]
                u = r["url"]
                if u not in seen_urls:
                    seen_urls.add(u)
                    candidates.append(r)

    candidates = candidates[:max_attempts]
    print(f"  Eligible candidates queued: {len(candidates)} across {len(by_cat)} categories.")

    shards: dict[int, dict[str, dict]] = {i: {} for i in range(20)}
    accepted = 0
    attempted = 0
    batch_size = 40

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        for start in range(0, len(candidates), batch_size):
            if accepted >= target_articles:
                break
            batch = candidates[start : start + batch_size]
            futures = [pool.submit(scrape_single_record, r) for r in batch]
            for fut in concurrent.futures.as_completed(futures):
                attempted += 1
                rec, res = fut.result()
                if res and accepted < target_articles:
                    s_idx = res["shard"]
                    art = res["article"]
                    shards[s_idx][rec["id"]] = art
                    rec["hasFullArticle"] = True
                    rec["articleShard"] = s_idx
                    rec["codeCount"] = art["codeCount"]
                    rec["imageCount"] = art.get("imageCount", 0)
                    rec["coverImage"] = art.get("coverImage", "")
                    rec["readingMinutes"] = art["readingMinutes"]
                    rec["excerpt"] = art["excerpt"]
                    accepted += 1
            print(f"    -> Attempted {attempted}/{len(candidates)} | Accepted {accepted} full articles")

    for s_idx, smap in shards.items():
        (ARTICLES_DIR / f"shard-{s_idx}.json").write_text(
            json.dumps(smap, ensure_ascii=False), encoding="utf-8"
        )

    print(f"  -> Part B complete: {accepted} full researcher blog articles saved across 20 shards.")
    return accepted


def main() -> None:
    import sys

    blogs_only = "--blogs-only" in sys.argv
    lampung_path = VAULT_DIR / "lampungcysec.json"
    pentester_path = VAULT_DIR / "pentesterland.json"
    github_path = VAULT_DIR / "github-curated.json"
    hackerone_path = VAULT_DIR / "hackerone.json"
    manifest_path = VAULT_DIR / "manifest.json"

    lampung = json.loads(lampung_path.read_text(encoding="utf-8"))
    pentester = json.loads(pentester_path.read_text(encoding="utf-8"))
    github_rows = json.loads(github_path.read_text(encoding="utf-8"))
    hackerone = json.loads(hackerone_path.read_text(encoding="utf-8"))
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    if not blogs_only:
        local_h1_count, _ = part_a_hackerone(lampung, hackerone)
    else:
        local_h1_count = int(manifest.get("localReportWriteupCount", 0))

    # Pool eligible open blog records from lampungcysec + pentesterland + github-curated -> up to 1,900 full visual writeups!
    combined_blog_pool = (
        lampung
        + [r for r in pentester if not r.get("hasLocalWriteup")]
        + [r for r in github_rows if not r.get("hasLocalWriteup")]
    )
    lampung_full_blogs = part_b_open_blogs(combined_blog_pool, target_articles=1900, max_attempts=3400)

    lampung_path.write_text(json.dumps(lampung, ensure_ascii=False), encoding="utf-8")
    pentester_path.write_text(json.dumps(pentester, ensure_ascii=False), encoding="utf-8")
    github_path.write_text(json.dumps(github_rows, ensure_ascii=False), encoding="utf-8")
    if not blogs_only:
        hackerone_path.write_text(json.dumps(hackerone, ensure_ascii=False), encoding="utf-8")

    print(f"\nALL DONE! Full visual blog articles saved across 20 shards: {lampung_full_blogs}")


if __name__ == "__main__":
    main()
