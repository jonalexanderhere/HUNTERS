import hashlib
import json
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from bs4 import BeautifulSoup, NavigableString, Tag

TARGET_PUBLIC = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT\public\archive")
CACHE_DIR = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT\.hexbrain_cache\external")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; HuntersResearchAggregator/2.0)",
    "Accept": "application/atom+xml,application/rss+xml,application/xml,application/json,text/html,*/*",
}


def fetch_cached(url: str, key: str, timeout: int = 20) -> str:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cfile = CACHE_DIR / key
    if cfile.exists() and cfile.stat().st_size > 32:
        return cfile.read_text(encoding="utf-8")
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            text = resp.read().decode("utf-8", errors="replace")
            cfile.write_text(text, encoding="utf-8")
            return text
    except Exception as e:
        print(f"  [WARN] Could not fetch {url}: {e}")
        return ""


def slugify(value: str) -> str:
    s = value.lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:72] or "writeup"


def collapse_ws(text: str) -> str:
    text = text.replace("\xa0", " ")
    return re.sub(r"[ \t\r\n]+", " ", text)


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
                if href.startswith(("http://", "https://")):
                    out.append({"t": "link", "href": href, "c": inner or [{"t": "text", "v": href}]})
                else:
                    out.extend(inner)
            else:
                out.extend(parse_inlines(child.children))
    return out


HTTP_RE = re.compile(r"^(GET|POST|PUT|DELETE|PATCH|OPTIONS|HEAD|HTTP/\d\.\d)\s", re.M)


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
    "logo-small",
)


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
            if str(child).strip():
                pending.append(child)
            elif pending:
                pending.append(child)
            continue
        if not isinstance(child, Tag):
            continue

        name = child.name.lower()
        if name in ("script", "style", "svg", "noscript", "iframe", "form", "button"):
            continue

        if name not in BLOCK_TAGS:
            pending.append(child)
            continue

        flush()

        if name in ("h1", "h2", "h3", "h4", "h5", "h6"):
            txt = child.get_text(" ", strip=True)
            if txt:
                lvl = min(int(name[1]), 4)
                blocks.append({"type": "heading", "level": lvl, "text": txt})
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
                lang = detect_code_lang(child, code_txt)
                blocks.append({"type": "code", "language": lang, "code": code_txt})
        elif name == "figure":
            pre = child.find("pre")
            if pre:
                for g in pre.find_all(class_=re.compile(r"gutter|line-numbers|lineno")):
                    g.decompose()
                code_txt = pre.get_text().replace("\xa0", " ").strip("\r\n")
                if code_txt:
                    lang = detect_code_lang(pre, code_txt)
                    blocks.append({"type": "code", "language": lang, "code": code_txt})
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
            # Some blogs use <div class="highlight"><pre>...</pre></div>
            direct_pre = child.find("pre", recursive=False)
            if direct_pre and len(child.find_all(True, recursive=False)) == 1:
                code_txt = direct_pre.get_text().replace("\xa0", " ").strip("\r\n")
                if code_txt:
                    blocks.append({"type": "code", "language": detect_code_lang(child, code_txt), "code": code_txt})
            else:
                blocks.extend(html_to_blocks(child, base_url))

    flush()
    return blocks


def summarize_blocks(blocks: list[dict]) -> tuple[str, int, int]:
    texts: list[str] = []
    code_count = 0
    word_count = 0

    def walk_inlines(inlines: list[dict]) -> str:
        out = []
        for n in inlines:
            if n["t"] in ("text", "code"):
                out.append(n["v"])
            elif n["t"] in ("strong", "em", "link"):
                out.append(walk_inlines(n["c"]))
        return "".join(out)

    def walk(blist: list[dict]):
        nonlocal code_count, word_count
        for b in blist:
            bt = b["type"]
            if bt == "paragraph":
                s = walk_inlines(b["inlines"]).strip()
                if s:
                    texts.append(s)
                    word_count += len(s.split())
            elif bt == "heading":
                word_count += len(b["text"].split())
            elif bt == "blockquote":
                walk(b["blocks"])
            elif bt == "list":
                for it in b["items"]:
                    walk(it)
            elif bt == "code":
                code_count += 1
                word_count += len(b["code"].split())

    walk(blocks)
    excerpt = re.sub(r"\s+", " ", " ".join(texts)).strip()[:260]
    read_mins = max(2, round(word_count / 210))
    return excerpt, code_count, read_mins


CVE_RE = re.compile(r"\bCVE-\d{4}-\d{4,7}\b", re.I)


def extract_cves_and_tags(title: str, raw_html: str, feed_tags: list[str]) -> tuple[list[str], list[str]]:
    cves = sorted({m.upper() for m in CVE_RE.findall(title + " " + raw_html[:15000])})[:10]
    clean_tags = []
    seen = set()
    for t in feed_tags:
        ts = t.strip()
        if ts and len(ts) <= 36 and ts.lower() not in seen:
            seen.add(ts.lower())
            clean_tags.append(ts)

    # Auto-detect bug classes / PoC tags
    combined = (title + " " + " ".join(clean_tags)).lower()
    auto_map = [
        ("rce", "RCE"),
        ("remote code", "RCE"),
        ("command injection", "Command Injection"),
        ("auth", "Auth Bypass"),
        ("ssrf", "SSRF"),
        ("xss", "XSS"),
        ("sql", "SQLi"),
        ("deserial", "Deserialization"),
        ("traversal", "Path Traversal"),
        ("oauth", "OAuth"),
        ("saml", "SAML"),
        ("graphql", "GraphQL"),
        ("race", "Race Condition"),
        ("smuggl", "Request Smuggling"),
        ("cache", "Cache Poisoning"),
        ("idor", "IDOR"),
        ("kernel", "Kernel / Memory"),
        ("zero-day", "0-Day"),
        ("0-day", "0-Day"),
    ]
    for kw, label in auto_map:
        if kw in combined and label.lower() not in seen:
            seen.add(label.lower())
            clean_tags.append(label)

    return cves, clean_tags[:8]


def parse_xml_feed(source_name: str, source_badge: str, url: str, cache_name: str) -> list[dict]:
    print(f"Fetching {source_name} ({url})...")
    xml_text = fetch_cached(url, cache_name)
    if not xml_text:
        return []

    articles = []
    try:
        root = ET.fromstring(xml_text)
    except Exception:
        # Fallback with BeautifulSoup XML/HTML tolerant parsing if malformed XML entity
        soup_xml = BeautifulSoup(xml_text, "xml")
        items = soup_xml.find_all(["item", "entry"])
        for it in items:
            title = it.find("title").get_text(strip=True) if it.find("title") else ""
            link_el = it.find("link")
            link = (link_el.get("href") or link_el.get_text(strip=True)) if link_el else ""
            pub = ""
            for dt_tag in ("published", "pubDate", "updated"):
                if it.find(dt_tag):
                    pub = it.find(dt_tag).get_text(strip=True)[:10]
                    break
            content_el = it.find("encoded") or it.find("content") or it.find("description")
            html_body = content_el.get_text() if content_el else ""
            if len(html_body) < 350 or not title:
                continue
            articles.append((title, link, pub, "", [], html_body))
        return build_article_objects(source_name, source_badge, articles)

    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "content": "http://purl.org/rss/1.0/modules/content/",
        "dc": "http://purl.org/dc/elements/1.1/",
    }

    # RSS 2.0 <item>
    for item in root.findall(".//item"):
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        pub = (item.findtext("pubDate") or "").strip()
        author = (item.findtext("dc:creator", namespaces=ns) or item.findtext("author") or "").strip()
        tags = [c.text.strip() for c in item.findall("category") if c.text]
        html_body = (
            item.findtext("content:encoded", namespaces=ns)
            or item.findtext("description")
            or ""
        )
        if len(html_body) >= 350 and title:
            articles.append((title, link, pub, author, tags, html_body))

    # Atom <entry>
    for entry in root.findall(".//atom:entry", namespaces=ns) + root.findall(".//entry"):
        t_el = entry.find("atom:title", ns) if entry.find("atom:title", ns) is not None else entry.find("title")
        title = (t_el.text if t_el is not None and t_el.text else "").strip()

        link = ""
        for l_el in entry.findall("atom:link", ns) + entry.findall("link"):
            rel = l_el.attrib.get("rel", "alternate")
            if rel == "alternate" and l_el.attrib.get("href"):
                link = l_el.attrib["href"]
                break
            if not link and l_el.attrib.get("href"):
                link = l_el.attrib["href"]

        pub_el = (
            entry.find("atom:published", ns)
            if entry.find("atom:published", ns) is not None
            else entry.find("atom:updated", ns)
            if entry.find("atom:updated", ns) is not None
            else entry.find("published")
            if entry.find("published") is not None
            else entry.find("updated")
        )
        pub = (pub_el.text if pub_el is not None and pub_el.text else "").strip()

        author = ""
        auth_el = entry.find("atom:author/atom:name", ns) or entry.find("author/name")
        if auth_el is not None and auth_el.text:
            author = auth_el.text.strip()

        tags = []
        for c_el in entry.findall("atom:category", ns) + entry.findall("category"):
            term = c_el.attrib.get("term") or (c_el.text or "")
            if term:
                tags.append(term)

        c_el = (
            entry.find("atom:content", ns)
            if entry.find("atom:content", ns) is not None
            else entry.find("content")
            if entry.find("content") is not None
            else entry.find("atom:summary", ns)
            if entry.find("atom:summary", ns) is not None
            else entry.find("summary")
        )
        html_body = (c_el.text if c_el is not None and c_el.text else "").strip()
        if len(html_body) >= 350 and title:
            articles.append((title, link, pub, author, tags, html_body))

    return build_article_objects(source_name, source_badge, articles)


def parse_blogger_json_feed(source_name: str, source_badge: str, url: str, cache_name: str) -> list[dict]:
    print(f"Fetching {source_name} ({url})...")
    raw = fetch_cached(url, cache_name)
    if not raw:
        return []
    try:
        data = json.loads(raw)
    except Exception:
        return []

    entries = data.get("feed", {}).get("entry", [])
    tuples = []
    for e in entries:
        title = e.get("title", {}).get("$t", "").strip()
        html_body = e.get("content", {}).get("$t", "") or e.get("summary", {}).get("$t", "")
        pub = e.get("published", {}).get("$t", "")[:10]
        authors = [a.get("name", {}).get("$t", "") for a in e.get("author", [])]
        author = ", ".join(a for a in authors if a)
        tags = [c.get("term", "") for c in e.get("category", []) if c.get("term")]
        link = ""
        for l in e.get("link", []):
            if l.get("rel") == "alternate":
                link = l.get("href", "")
                break
        if len(html_body) >= 350 and title:
            tuples.append((title, link, pub, author, tags, html_body))

    return build_article_objects(source_name, source_badge, tuples)


def normalize_date(raw_date: str) -> str:
    if not raw_date:
        return ""
    m_iso = re.match(r"^(\d{4}-\d{2}-\d{2})", raw_date)
    if m_iso:
        return m_iso.group(1)
    # RFC 2822 e.g. Tue, 12 Nov 2024 ...
    months = {
        "jan": "01", "feb": "02", "mar": "03", "apr": "04",
        "may": "05", "jun": "06", "jul": "07", "aug": "08",
        "sep": "09", "oct": "10", "nov": "11", "dec": "12",
    }
    m_rfc = re.search(r"(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})", raw_date)
    if m_rfc:
        day = m_rfc.group(1).zfill(2)
        mon = months.get(m_rfc.group(2).lower(), "01")
        yr = m_rfc.group(3)
        return f"{yr}-{mon}-{day}"
    return raw_date[:16]


def build_article_objects(source_name: str, source_badge: str, raw_items: list[tuple]) -> list[dict]:
    built = []
    seen_urls = set()
    for title, link, pub, author, tags, html_body in raw_items:
        key = link or title
        if key in seen_urls:
            continue
        seen_urls.add(key)

        soup = BeautifulSoup(html_body, "html.parser")
        blocks = html_to_blocks(soup, link)
        if not blocks:
            continue
        excerpt, code_count, read_mins = summarize_blocks(blocks)
        img_srcs = [b["src"] for b in blocks if b.get("type") == "image"]
        cves, clean_tags = extract_cves_and_tags(title, html_body, tags)

        short_hash = hashlib.sha1(key.encode("utf-8")).hexdigest()[:8]
        slug = f"{slugify(source_badge)}-{slugify(title)[:52]}-{short_hash}"

        built.append({
            "id": short_hash,
            "slug": slug,
            "source": source_name,
            "sourceBadge": source_badge,
            "title": title,
            "url": link,
            "publishedAt": normalize_date(pub),
            "author": author or source_name,
            "cves": cves,
            "tags": clean_tags,
            "excerpt": excerpt,
            "codeCount": code_count,
            "hasPoc": code_count > 0,
            "imageCount": len(img_srcs),
            "coverImage": img_srcs[0] if img_srcs else "",
            "readingMinutes": read_mins,
            "blocks": blocks,
        })
    print(f"  -> Parsed {len(built)} full write-ups from {source_name} ({sum(1 for a in built if a['codeCount']>0)} with PoC code blocks).")
    return built


def scrape_open_blog_writeups_from_pentesterland(pl_data: list[dict], max_articles: int = 32) -> list[dict]:
    print(f"Scraping up to {max_articles} full-text open researcher write-ups from PentesterLand links...")
    # Pick high-signal RCE / Auth Bypass / SSRF / SQLi / OAuth write-ups hosted on open static blogs (not Medium/paywalled)
    skip_hosts = (
        "medium.com",
        "twitter.com",
        "x.com",
        "youtube.com",
        "youtu.be",
        "hackerone.com",
        "linkedin.com",
        "drive.google.com",
        "docs.google.com",
    )
    candidates = []
    for entry in pl_data:
        links = entry.get("Links") or []
        if not links:
            continue
        url = links[0].get("Link", "")
        title = links[0].get("Title", "")
        if not url.startswith("https://") or any(h in url.lower() for h in skip_hosts):
            continue
        bugs = entry.get("Bugs") or []
        bounty = entry.get("Bounty") or "-"
        # Prefer posts with bounties or high-impact bug classes
        if bounty != "-" or any(
            any(k in b.lower() for k in ("rce", "ssrf", "bypass", "injection", "takeover", "idor", "deserial"))
            for b in bugs
        ):
            candidates.append((title, url, entry))
        if len(candidates) >= max_articles * 2:
            break

    scraped_tuples = []
    count = 0
    for title, url, meta in candidates:
        if count >= max_articles:
            break
        h = hashlib.sha1(url.encode("utf-8")).hexdigest()[:10]
        html = fetch_cached(url, f"blog_{h}.html", timeout=8)
        if not html or len(html) < 2000:
            continue
        # Skip Cloudflare challenge / anti-bot pages strictly
        if "Just a moment..." in html[:1500] or "cf-browser-verification" in html[:3000]:
            continue
        soup = BeautifulSoup(html, "html.parser")
        main = (
            soup.find("article")
            or soup.find("main")
            or soup.find(class_=re.compile(r"post-content|article-content|entry-content|markdown-body"))
        )
        if not main:
            continue
        # Ensure it actually has PoC code blocks (<pre> or <code>) and substantial text
        if not main.find("pre") or len(main.get_text()) < 900:
            continue

        authors = ", ".join(meta.get("Authors") or []) or "Security Researcher"
        pub = meta.get("PublicationDate") or ""
        tags = list(meta.get("Bugs") or [])
        bounty = meta.get("Bounty") or "-"
        if bounty and bounty != "-":
            tags.insert(0, f"Bounty {bounty}")

        scraped_tuples_item = (title, url, pub, authors, tags, str(main))
        scraped_list_obj = build_article_objects("Community Bug Bounty Blog", "BugBounty", [scraped_tuples_item])
        if scraped_list_obj and scraped_list_obj[0]["codeCount"] > 0:
            scraped_tuples.extend(scraped_list_obj)
            count += 1
        time.sleep(0.2)

    print(f"  -> Extracted {len(scraped_tuples)} full-text researcher blog write-ups with PoC blocks.")
    return scraped_tuples


def main():
    TARGET_PUBLIC.mkdir(parents=True, exist_ok=True)
    lab_dir = TARGET_PUBLIC / "lab-writeups"
    lab_dir.mkdir(parents=True, exist_ok=True)

    all_articles: list[dict] = []

    # 1. Doyensec Research Atom Feed (3.15 MB full AppSec & Bug Bounty write-ups + PoCs)
    all_articles.extend(
        parse_xml_feed(
            "Doyensec Security Research",
            "Doyensec",
            "https://blog.doyensec.com/atom.xml",
            "doyensec_atom.xml",
        )
    )

    # 2. WatchTowr Labs RSS Feed (Full zero-day / RCE deep-dives + HTTP/Python PoCs)
    all_articles.extend(
        parse_xml_feed(
            "watchTowr Labs",
            "watchTowr",
            "https://labs.watchtowr.com/rss/",
            "watchtowr_rss.xml",
        )
    )

    # 3. GitHub Security Lab Vulnerability Research Feed
    all_articles.extend(
        parse_xml_feed(
            "GitHub Security Lab",
            "GitHub SecLab",
            "https://github.blog/security/vulnerability-research/feed/",
            "github_seclab.xml",
        )
    )

    # 4. Trail of Bits Research Feed
    all_articles.extend(
        parse_xml_feed(
            "Trail of Bits Research",
            "Trail of Bits",
            "https://blog.trailofbits.com/feed/",
            "trailofbits.xml",
        )
    )

    # 5. Google Project Zero Blogger JSON Feed
    all_articles.extend(
        parse_blogger_json_feed(
            "Google Project Zero",
            "Project Zero",
            "https://googleprojectzero.blogspot.com/feeds/posts/default?alt=json&max-results=30",
            "project_zero.json",
        )
    )

    # 6. Code White Security Blogger JSON Feed
    all_articles.extend(
        parse_blogger_json_feed(
            "Code White Security",
            "Code White",
            "https://codewhitesec.blogspot.com/feeds/posts/default?alt=json&max-results=30",
            "code_white.json",
        )
    )

    # 6b. PortSwigger Research, ProjectDiscovery & Rhino Security Labs RSS Feeds
    all_articles.extend(
        parse_xml_feed(
            "PortSwigger Research",
            "PortSwigger",
            "https://portswigger.net/research/rss",
            "portswigger_research.xml",
        )
    )
    all_articles.extend(
        parse_xml_feed(
            "ProjectDiscovery Research",
            "ProjectDiscovery",
            "https://blog.projectdiscovery.io/rss/",
            "projectdiscovery.xml",
        )
    )
    all_articles.extend(
        parse_xml_feed(
            "Rhino Security Labs",
            "Rhino Labs",
            "https://rhinosecuritylabs.com/feed/",
            "rhinoseclabs.xml",
        )
    )

    # 7. PentesterLand Community Bug Bounty Archive (6,421 Write-Ups + Open Researcher Full-Text PoCs)
    print("Fetching PentesterLand 6,421 Bug Bounty Write-Ups Index...")
    pl_raw = fetch_cached("https://pentester.land/writeups.json", "pentesterland.json")
    pl_records = []
    if pl_raw:
        pl_json = json.loads(pl_raw)
        pl_data = pl_json.get("data", []) if isinstance(pl_json, dict) else pl_json
        all_articles.extend(scrape_open_blog_writeups_from_pentesterland(pl_data, max_articles=28))

        for idx, item in enumerate(pl_data, start=1):
            links = item.get("Links") or []
            if not links:
                continue
            pl_records.append({
                "id": idx,
                "title": links[0].get("Title", ""),
                "url": links[0].get("Link", ""),
                "authors": item.get("Authors") or [],
                "programs": item.get("Programs") or [],
                "bugs": item.get("Bugs") or [],
                "bounty": item.get("Bounty") or "-",
                "publishedAt": item.get("PublicationDate") or "",
            })

    # Sort full articles newest first, prioritizing articles with PoC code blocks
    all_articles.sort(key=lambda a: (a.get("publishedAt") or "", a.get("codeCount", 0)), reverse=True)

    # Shard full lab articles into 12 shards so loading any writeup is instant & compact
    shards: dict[int, dict[str, dict]] = {i: {} for i in range(12)}
    summaries = []
    total_poc_blocks = 0

    for idx, art in enumerate(all_articles):
        shard_id = idx % 12
        art["shard"] = shard_id
        total_poc_blocks += art["codeCount"]
        shards[shard_id][art["slug"]] = art

        summaries.append({
            "id": art["id"],
            "slug": art["slug"],
            "shard": shard_id,
            "source": art["source"],
            "sourceBadge": art["sourceBadge"],
            "title": art["title"],
            "url": art["url"],
            "publishedAt": art["publishedAt"],
            "author": art["author"],
            "cves": art["cves"],
            "tags": art["tags"],
            "excerpt": art["excerpt"],
            "codeCount": art["codeCount"],
            "hasPoc": art["hasPoc"],
            "imageCount": art.get("imageCount", 0),
            "coverImage": art.get("coverImage", ""),
            "readingMinutes": art["readingMinutes"],
        })

    for s_id, s_data in shards.items():
        with open(lab_dir / f"shard-{s_id}.json", "w", encoding="utf-8") as sf:
            json.dump(s_data, sf, ensure_ascii=False)

    sources_breakdown = {}
    for s in summaries:
        sources_breakdown[s["sourceBadge"]] = sources_breakdown.get(s["sourceBadge"], 0) + 1

    with open(TARGET_PUBLIC / "lab-writeups-index.json", "w", encoding="utf-8") as f:
        json.dump(
            {
                "totalArticles": len(summaries),
                "totalPocBlocks": total_poc_blocks,
                "sources": sources_breakdown,
                "articles": summaries,
            },
            f,
            ensure_ascii=False,
        )

    with open(TARGET_PUBLIC / "community-writeups.json", "w", encoding="utf-8") as f:
        json.dump(
            {
                "totalCount": len(pl_records),
                "items": pl_records,
            },
            f,
            ensure_ascii=False,
        )

    print(
        f"DONE! Saved {len(summaries)} FULL Research & PoC Write-Ups ({total_poc_blocks} PoC/code blocks) "
        f"across {len(sources_breakdown)} sources + {len(pl_records)} PentesterLand Community Write-Ups!"
    )


if __name__ == "__main__":
    main()
