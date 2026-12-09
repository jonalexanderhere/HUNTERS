"""Aggregate Global & Indonesia Cybersecurity Data Breach News with FULL article content + editorial images + RansomWatch threat dossiers."""
import hashlib
import html
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
OUT_PATH = ROOT / "public" / "archive" / "breach-news.json"

# Direct feeds: (source, region, kind, url, max_items, filter_cyber_only)
RSS_FEEDS = [
    ("BleepingComputer", "global", "breach-news", "https://www.bleepingcomputer.com/feed/", 15, False),
    ("The Hacker News", "global", "breach-news", "https://feeds.feedburner.com/TheHackersNews", 40, False),
    ("Dark Reading", "global", "breach-news", "https://www.darkreading.com/rss.xml", 30, False),
    ("SecurityWeek", "global", "breach-news", "https://www.securityweek.com/feed/", 12, False),
    ("DataBreaches.net", "global", "breach-news", "https://www.databreaches.net/feed/", 12, False),
    ("Krebs on Security", "global", "breach-news", "https://krebsonsecurity.com/feed/", 10, False),
    ("The Record", "global", "breach-news", "https://therecord.media/feed", 8, False),
    ("CISA Advisories", "global", "advisory", "https://www.cisa.gov/cybersecurity-advisories/all.xml", 25, False),
    # Direct Indonesian feeds with real full URLs, real editorial photos & full Bahasa Indonesia text
    ("Detik Inet Security", "indonesia", "breach-news", "https://inet.detik.com/security/rss", 55, False),
    ("CNN Indonesia Tekno", "indonesia", "breach-news", "https://www.cnnindonesia.com/teknologi/rss", 100, True),
    ("CNBC Indonesia Tech", "indonesia", "breach-news", "https://www.cnbcindonesia.com/tech/rss", 100, True),
    ("Antara Tekno", "indonesia", "breach-news", "https://www.antaranews.com/rss/tekno.xml", 25, True),
]

RANSOMWARE_FEEDS = [
    "https://raw.githubusercontent.com/joshhighet/ransomwatch/main/posts.json",
    "https://data.ransomware.live/posts.json",
]

ID_CYBER_KEYWORDS = (
    "siber", "cyber", "kebocoran data", "data bocor", "bocor data", "retas", "peretas",
    "hacker", "hack", "ransomware", "malware", "phishing", "scam", "penipuan online",
    "bssn", "csirt", "data breach", "breach", "ddos", "trojan", "spyware", "keamanan siber",
    "keamanan data", "celah keamanan", "kerentanan", "zero-day", "cve-", "bobol", "dibobol",
    "data pribadi", "enkripsi", "virus", "botnet", "exploit", "serangan siber",
    "pencurian data", "pdns", "dark web", "kredensial", "rekening dibobol", "otp",
)

ID_EXCLUDE_KEYWORDS = (
    "galaxy s2", "iphone 1", "xiaomi", "oppo", "vivo", "realme", "review hp", "spesifikasi hp",
    "bocoran desain", "bocoran spesifikasi", "kamera hp", "harga hp",
)

BAD_IMAGE_SUBSTRINGS = (
    "favicon", "gravatar", "pixel", "1x1", "spacer",
    "doubleclick", "googlesyndication", "feedburner", "statcounter",
    "emoji", "smilies", "spinner", "loader", "placeholder", "default-share",
    "ads/", "/ads/", "adserver", "twitter.com/i/", "facebook.com/tr",
    "data:image/", ".svg", "blank.gif",
)

NOISE_LINE_PATTERNS = [
    re.compile(r"^(baca juga|lihat juga|simak juga|saksikan juga|read also|related|also read)\b", re.I),
    re.compile(r"^(advertisement|sponsored|scroll to continue|continue reading|follow us on)\b", re.I),
    re.compile(r"^(share this|tweet|subscribe|sign up for|newsletter|copyright|all rights reserved)", re.I),
    re.compile(r"^(foto:|ilustrasi:|dok\.|gambar:|source:|sumber:)\s*$", re.I),
    re.compile(r"^[\(\[]?(gambas|detik|cnn|cnbc|video)[:\s]", re.I),
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
}


def _fetch(url: str, timeout: int = 16) -> tuple[str, str]:
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            final_url = r.geturl()
            raw = r.read()
            return raw.decode("utf-8", errors="replace"), final_url
    except Exception:
        return "", url


def _clean_text(raw: str) -> str:
    s = html.unescape(raw or "")
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def _is_valid_image(url: str) -> bool:
    if not url:
        return False
    u = url.strip()
    if not (u.startswith("http://") or u.startswith("https://")):
        return False
    low = u.lower()
    if any(b in low for b in BAD_IMAGE_SUBSTRINGS):
        return False
    if len(u) > 650:
        return False
    return True


def _abs_url(base: str, src: str) -> str:
    if not src:
        return ""
    s = src.strip()
    if s.startswith("//"):
        return "https:" + s
    if s.startswith("http://") or s.startswith("https://"):
        return s
    return urllib.parse.urljoin(base, s)


def _parse_iso(date_str: str) -> str:
    if not date_str:
        return ""
    try:
        dt = parsedate_to_datetime(date_str)
        return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        m = re.match(r"(\d{4}-\d{2}-\d{2})", date_str)
        return m.group(1) + "T00:00:00Z" if m else ""


def _infer_tags(title: str, text: str, region: str) -> list[str]:
    hay = f"{title} {text[:800]}".lower()
    tags: list[str] = ["Indonesia" if region == "indonesia" else "Global"]
    for kw, lbl in [
        ("ransomware", "Ransomware"),
        ("breach", "Data Breach"),
        ("bocor", "Kebocoran Data"),
        ("kebocoran", "Kebocoran Data"),
        ("leak", "Data Leak"),
        ("zero-day", "Zero-Day"),
        ("cve-", "CVE"),
        ("csirt", "CSIRT"),
        ("bssn", "BSSN"),
        ("phish", "Phishing"),
        ("malware", "Malware"),
        ("spyware", "Spyware"),
        ("ddos", "DDoS"),
        ("apt", "APT"),
        ("scam", "Scam"),
        ("ai ", "AI Security"),
        ("cloud", "Cloud"),
    ]:
        if kw in hay and lbl not in tags:
            tags.append(lbl)
    return tags[:4]


def _extract_rss_image_and_content(item: ET.Element, link: str) -> tuple[str, list[str], str]:
    img = ""
    # Check enclosure
    enc = item.find("enclosure")
    if enc is not None:
        etyp = (enc.attrib.get("type") or "").lower()
        eurl = _abs_url(link, enc.attrib.get("url") or "")
        if ("image" in etyp or re.search(r"\.(jpg|jpeg|png|webp)(\?|$)", eurl, re.I)) and _is_valid_image(eurl):
            img = eurl

    # Check media:content / media:thumbnail
    if not img:
        for el in item.iter():
            tag_low = el.tag.lower()
            if tag_low.endswith("content") or tag_low.endswith("thumbnail"):
                cand = _abs_url(link, el.attrib.get("url") or "")
                if _is_valid_image(cand):
                    img = cand
                    break

    desc_html = item.findtext("description") or ""
    encoded_html = ""
    for el in item:
        if el.tag.lower().endswith("encoded") and el.text:
            encoded_html = el.text
            break

    # Extract <img> from description or content:encoded
    raw_html = encoded_html or desc_html
    if not img and raw_html:
        for m in re.finditer(r'<img[^>]+src=["\']([^"\']+)["\']', raw_html, re.I):
            cand = _abs_url(link, html.unescape(m.group(1)))
            if _is_valid_image(cand):
                img = cand
                break

    # Extract paragraphs if content:encoded is substantial
    paras: list[str] = []
    if encoded_html and len(encoded_html) > 350:
        soup = BeautifulSoup(encoded_html, "html.parser")
        for tag in soup.find_all(["h2", "h3", "p", "blockquote", "li"]):
            txt = _clean_text(tag.get_text(" ", strip=True))
            if len(txt) < 28 or any(p.search(txt) for p in NOISE_LINE_PATTERNS):
                continue
            if tag.name in ("h2", "h3"):
                paras.append(f"## {txt}")
            elif tag.name == "blockquote":
                paras.append(f"> {txt}")
            else:
                paras.append(txt)

    author = ""
    for el in item:
        if el.tag.lower().endswith("creator") or el.tag.lower() == "author":
            if el.text and el.text.strip():
                author = _clean_text(el.text)[:80]
                break

    return img, paras, author


def _parse_rss(source: str, region: str, kind: str, xml_text: str, max_items: int, filter_cyber: bool) -> list[dict]:
    if not xml_text:
        return []
    out: list[dict] = []
    try:
        root = ET.fromstring(xml_text)
    except Exception:
        return []

    for item in root.findall(".//item")[:max_items]:
        title = _clean_text(item.findtext("title") or "")
        link = (item.findtext("link") or "").strip()
        pub = _parse_iso(item.findtext("pubDate") or "")
        desc = _clean_text(item.findtext("description") or "")[:360]
        if not title or not link:
            continue

        if filter_cyber:
            hay = f"{title} {desc}".lower()
            if any(ex in hay for ex in ID_EXCLUDE_KEYWORDS):
                continue
            if not any(kw in hay for kw in ID_CYBER_KEYWORDS):
                continue

        pub_source = source
        src_el = item.find("source")
        if src_el is not None and src_el.text:
            pub_source = src_el.text.strip()

        rss_img, rss_paras, author = _extract_rss_image_and_content(item, link)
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
            "coverImage": rss_img,
            "images": [{"src": rss_img, "alt": title}] if rss_img else [],
            "author": author,
            "content": rss_paras,
            "hasFullContent": len(rss_paras) >= 3,
            "tags": _infer_tags(title, desc, region),
        })
    return out


def _scrape_full_article(item: dict) -> dict:
    """Fetch live article HTML and extract high-res cover image, inline photos, author, and full readable body."""
    url = item.get("url") or ""
    if not url or "news.google.com/rss/articles" in url:
        return item

    html_text, final_url = _fetch(url, timeout=14)
    if not html_text or len(html_text) < 400:
        return item

    try:
        soup = BeautifulSoup(html_text, "html.parser")
    except Exception:
        return item

    # 1. Extract OG / Twitter cover image (high-res editorial photography)
    cover = item.get("coverImage") or ""
    meta_img_selectors = [
        ("meta", {"property": "og:image"}),
        ("meta", {"name": "twitter:image"}),
        ("meta", {"name": "twitter:image:src"}),
        ("meta", {"property": "og:image:secure_url"}),
    ]
    for tag_name, attrs in meta_img_selectors:
        m = soup.find(tag_name, attrs=attrs)
        if m and m.get("content"):
            cand = _abs_url(final_url, m["content"])
            if _is_valid_image(cand):
                cover = cand
                break

    # 2. Extract author metadata if missing
    author = item.get("author") or ""
    if not author:
        for attrs in ({"name": "author"}, {"property": "article:author"}, {"name": "dtk:author"}):
            m = soup.find("meta", attrs=attrs)
            if m and m.get("content"):
                val = _clean_text(m["content"])
                if val and not val.startswith("http"):
                    author = val[:80]
                    break

    # 3. Extract meta description if summary is thin
    if len(item.get("summary") or "") < 60:
        for attrs in ({"property": "og:description"}, {"name": "description"}):
            m = soup.find("meta", attrs=attrs)
            if m and m.get("content"):
                d = _clean_text(m["content"])
                if len(d) > 45:
                    item["summary"] = d[:360]
                    break

    # 4. Locate main article body container (site-specific priority then semantic fallback)
    container = None
    selectors = [
        ".detail__body-text",          # Detik Inet
        ".detail-text",                # CNN & CNBC Indonesia
        ".post-content",               # Antara / WordPress
        ".articlebody",                # The Hacker News
        ".articleBody",                # BleepingComputer
        ".article_section",            # BleepingComputer alt
        ".entry-content",              # Krebs / DataBreaches / SecurityWeek
        ".article-content",
        ".ContentModule",              # DarkReading
        "article .content",
        "article",
        "main",
    ]
    for sel in selectors:
        found = soup.select_one(sel)
        if found and len(found.get_text(" ", strip=True)) > 260:
            container = found
            break

    if container is None:
        container = soup.body

    images_out: list[dict] = []
    seen_imgs: set[str] = set()
    if cover and _is_valid_image(cover):
        images_out.append({"src": cover, "alt": item["title"]})
        seen_imgs.add(cover)

    paragraphs: list[str] = []
    seen_p: set[str] = set()

    if container is not None:
        # Remove obvious non-content elements inside the container
        for bad in container.select(
            "script, style, noscript, iframe, nav, footer, aside, form, button, "
            ".related, .related-articles, .share, .social, .advertisement, .ads, "
            ".detail__body-tag, .sisip_embed_sosmed, .linksisip, .paradetail, .newsletter"
        ):
            bad.decompose()

        # Collect inline editorial images
        for img_el in container.find_all("img"):
            raw_src = (
                img_el.get("data-src")
                or img_el.get("data-lazy-src")
                or img_el.get("data-original")
                or img_el.get("src")
                or ""
            )
            cand = _abs_url(final_url, raw_src)
            if not _is_valid_image(cand) or cand in seen_imgs:
                continue
            # Filter tiny icons by explicit width/height attributes
            w_attr = str(img_el.get("width") or "").replace("px", "").strip()
            if w_attr.isdigit() and int(w_attr) < 160:
                continue
            alt = _clean_text(img_el.get("alt") or "")[:140]
            seen_imgs.add(cand)
            images_out.append({"src": cand, "alt": alt or item["title"]})
            if not cover:
                cover = cand
            if len(images_out) >= 6:
                break

        # Collect structured text blocks
        for el in container.find_all(["h2", "h3", "p", "blockquote", "pre"]):
            if el.find_parent(["blockquote", "pre"]) is not None:
                continue
            if el.name == "pre":
                code_txt = el.get_text("\n").strip()
                if 16 <= len(code_txt) <= 1800:
                    paragraphs.append(f"```\n{code_txt}\n```")
                continue

            txt = _clean_text(el.get_text(" ", strip=True))
            if len(txt) < 28 or len(txt) > 2200:
                continue
            if any(pat.search(txt) for pat in NOISE_LINE_PATTERNS):
                continue
            norm = re.sub(r"\W+", "", txt.lower())[:64]
            if not norm or norm in seen_p:
                continue
            seen_p.add(norm)

            if el.name in ("h2", "h3"):
                if len(txt) <= 140:
                    paragraphs.append(f"## {txt}")
            elif el.name == "blockquote":
                paragraphs.append(f"> {txt}")
            else:
                paragraphs.append(txt)

            if len(paragraphs) >= 42:
                break

    # Keep whichever content is richer (scraped HTML vs RSS content:encoded)
    existing_paras = item.get("content") or []
    best_paras = paragraphs if sum(len(x) for x in paragraphs) >= sum(len(x) for x in existing_paras) else existing_paras

    word_count = sum(len(p.split()) for p in best_paras)
    read_minutes = max(1, round(word_count / 210)) if word_count > 60 else 1

    item["coverImage"] = cover
    item["images"] = images_out
    if author:
        item["author"] = author
    item["content"] = best_paras
    item["hasFullContent"] = len(best_paras) >= 3 and word_count >= 120
    item["readMinutes"] = read_minutes
    if not item.get("summary") and best_paras:
        first_prose = next((p for p in best_paras if not p.startswith(("## ", "```"))), best_paras[0])
        item["summary"] = first_prose.lstrip("> ").strip()[:320]
    item["tags"] = _infer_tags(item["title"], " ".join(best_paras[:4]) or item.get("summary", ""), item["region"])
    return item


def _fetch_ransomware_watch() -> list[dict]:
    posts = []
    for feed_u in RANSOMWARE_FEEDS:
        raw, _ = _fetch(feed_u, timeout=25)
        if raw and raw.lstrip().startswith("["):
            try:
                posts = json.loads(raw)
                if posts:
                    break
            except Exception:
                continue
    if not posts:
        return []

    posts.sort(key=lambda x: str(x.get("discovered") or x.get("published") or ""), reverse=True)
    global_pick = posts[:110]
    id_pick = [
        p
        for p in posts
        if (p.get("country") or "").upper() == "ID"
        or any(
            kw in f"{p.get('post_title','')} {p.get('website','')} {p.get('description','')}".lower()
            for kw in (".go.id", ".ac.id", ".co.id", ".or.id", "indonesia", "jakarta", "bandung", "surabaya", "pt ")
        )
    ][:90]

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
        website = (p.get("website") or "").strip()
        key = f"{victim.lower()}::{group.lower()}"
        if not victim or key in seen:
            continue
        seen.add(key)
        region = "indonesia" if country == "ID" else "global"
        hid = hashlib.sha1(key.encode("utf-8")).hexdigest()[:12]
        raw_desc = _clean_text(p.get("description") or "")
        summary = raw_desc[:280] if raw_desc else (
            f"Klaim insiden ransomware / kebocoran data pada {victim} oleh kelompok {group}"
            + (f" di sektor {activity}" if activity else "")
            + "."
        )

        # Build rich full structured threat briefing directly readable in-app
        briefing = [
            "## Ringkasan Insiden & Klaim Kebocoran",
            summary,
            "## Profil Threat Actor & Target",
            f"Target / Organisasi Terdampak: {victim}. Kelompok Ransomware / Extortion: {group}. Wilayah / Kode Negara: {country or 'GLOBAL'}. Sektor Industri: {activity or 'Umum / Lintas Sektor'}.",
        ]
        if website:
            briefing.append(f"Domain / Referensi Entitas Tercatat: {website}")
        if raw_desc and len(raw_desc) > 280:
            briefing.extend(["## Keterangan Tambahan dari Feed Intelijen", raw_desc[:1400]])
        briefing.extend([
            "## Rekomendasi Mitigasi & Respon Cepat (CSIRT / SOC)",
            "1. Verifikasi eksposur kredensial karyawan, VPN, RDP, serta layanan publik organisasi terhadap IOC terkait kelompok " + group + ".",
            "2. Lakukan audit log autentikasi, isolasi endpoint mencurigakan, dan pastikan backup offline (immutable) terverifikasi bebas enkripsi.",
            "3. Untuk entitas Indonesia, laporkan koordinasi insiden melalui CSIRT sektoral terkait atau BSSN (Id-SIRTII/CC) sesuai protokol tanggap insiden.",
        ])

        incidents.append({
            "id": f"rw-{hid}",
            "title": f"{victim} — Claimed by {group}",
            "victim": victim,
            "group": group,
            "country": country or "GLOBAL",
            "sector": activity or "General",
            "url": f"https://www.ransomware.live/id/{p.get('id')}" if p.get("id") else "https://www.ransomware.live/",
            "source": "RansomWatch Intel",
            "region": region,
            "kind": "ransomware-watch",
            "publishedAt": disc,
            "summary": summary,
            "coverImage": "",
            "images": [],
            "author": f"{group} Leak Monitor",
            "readMinutes": 2,
            "content": briefing,
            "hasFullContent": True,
            "tags": [t for t in [group, country or "Global", activity or "Ransomware"] if t][:4],
        })
    return incidents


def main():
    rss_items: list[dict] = []
    with ThreadPoolExecutor(max_workers=10) as pool:
        futs = {
            pool.submit(_fetch, u, 18): (src, reg, knd, mx, flt)
            for src, reg, knd, u, mx, flt in RSS_FEEDS
        }
        rw_fut = pool.submit(_fetch_ransomware_watch)
        for fut in as_completed(futs):
            src, reg, knd, mx, flt = futs[fut]
            xml_text, _ = fut.result()
            parsed = _parse_rss(src, reg, knd, xml_text, mx, flt)
            print(f"[RSS] {src:22s}: {len(parsed)} articles")
            rss_items.extend(parsed)
        rw_items = rw_fut.result()
        print(f"[RSS] RansomWatch Intel     : {len(rw_items)} incidents (ID={sum(1 for x in rw_items if x['region']=='indonesia')})")

    # Deduplicate RSS articles before parallel full-article scraping
    seen_rss: set[str] = set()
    unique_rss: list[dict] = []
    for it in rss_items:
        tk = re.sub(r"[^a-z0-9]+", "", it["title"].lower())[:64]
        if not tk or tk in seen_rss:
            continue
        seen_rss.add(tk)
        unique_rss.append(it)

    print(f"[Scrape] Fetching full article text & images for {len(unique_rss)} news articles in parallel...")
    enriched_rss: list[dict] = []
    with ThreadPoolExecutor(max_workers=14) as pool:
        futs = [pool.submit(_scrape_full_article, it) for it in unique_rss]
        for fut in as_completed(futs):
            enriched_rss.append(fut.result())

    # Combine enriched RSS + RansomWatch and deduplicate globally
    all_items = enriched_rss + rw_items
    seen_key: set[str] = set()
    unique_items: list[dict] = []
    for it in all_items:
        tk = re.sub(r"[^a-z0-9]+", "", it["title"].lower())[:64]
        if not tk or tk in seen_key:
            continue
        seen_key.add(tk)
        unique_items.append(it)

    # Keep only items that actually have full content OR real summary/image (avoid empty shells)
    unique_items = [x for x in unique_items if x.get("hasFullContent") or len(x.get("summary") or "") >= 50]
    unique_items.sort(key=lambda x: x.get("publishedAt") or "", reverse=True)

    with_images = sum(1 for x in unique_items if x.get("coverImage"))
    with_full = sum(1 for x in unique_items if x.get("hasFullContent"))
    news_only = [x for x in unique_items if x["kind"] != "ransomware-watch"]
    news_with_img = sum(1 for x in news_only if x.get("coverImage"))
    news_with_full = sum(1 for x in news_only if x.get("hasFullContent"))

    bundle = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "totalItems": len(unique_items),
        "globalCount": sum(1 for x in unique_items if x["region"] == "global"),
        "indonesiaCount": sum(1 for x in unique_items if x["region"] == "indonesia"),
        "ransomwareCount": sum(1 for x in unique_items if x["kind"] == "ransomware-watch"),
        "advisoryCount": sum(1 for x in unique_items if x["kind"] == "advisory"),
        "withImagesCount": with_images,
        "fullArticleCount": with_full,
        "items": unique_items,
    }
    OUT_PATH.write_text(json.dumps(bundle, ensure_ascii=False), encoding="utf-8")
    sz_kb = OUT_PATH.stat().st_size / 1024
    print(
        f"[BreachNews Done] Total={len(unique_items)} | News={len(news_only)} "
        f"(Full={news_with_full}, Images={news_with_img}) | "
        f"Global={bundle['globalCount']}, ID={bundle['indonesiaCount']}, RW={bundle['ransomwareCount']} | {sz_kb:.0f} KB"
    )


if __name__ == "__main__":
    main()
