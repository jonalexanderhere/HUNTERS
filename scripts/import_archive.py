import csv
import json
import re
import shutil
from pathlib import Path
from bs4 import BeautifulSoup, NavigableString, Tag

SOURCE_DIR = Path(r"C:\Users\jonxa\Downloads\HexBrain-Payloads")
TARGET_PUBLIC = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT\public\archive")


def slugify(value: str) -> str:
    s = value.lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def decode_cfemail(hex_str: str) -> str:
    try:
        raw = bytes.fromhex(hex_str)
        key = raw[0]
        return bytes(b ^ key for b in raw[1:]).decode("utf-8", errors="replace")
    except Exception:
        return "[email]"


def categorize_topic(name: str) -> str:
    n = name.lower()
    if any(
        k in n
        for k in [
            "sql",
            "xxe",
            "command",
            "ldap",
            "xpath",
            "xslt",
            "template",
            "crlf",
            "csv",
            "latex",
            "include",
            "graphql",
            "prompt",
            "code",
        ]
    ):
        return "Injection & Parsing"
    if any(
        k in n
        for k in [
            "xss",
            "csrf",
            "cors",
            "clickjack",
            "dom",
            "css",
            "tabnab",
            "xs-leak",
            "client",
            "redirect",
            "headless",
            "socket",
        ]
    ):
        return "Client-Side & Browser"
    if any(
        k in n
        for k in [
            "auth",
            "account",
            "token",
            "saml",
            "brute",
            "idor",
            "direct object",
            "mass assignment",
            "logic",
            "race",
        ]
    ):
        return "Auth & Access Logic"
    if any(
        k in n
        for k in [
            "request",
            "proxy",
            "cache",
            "dns",
            "virtual",
            "parameter",
            "smuggl",
            "ssrf",
            "server side request",
            "management",
            "denial",
        ]
    ):
        return "Network & Infrastructure"
    if any(
        k in n
        for k in [
            "file",
            "upload",
            "traversal",
            "zip",
            "deserial",
            "rmi",
            "prototype",
            "type",
            "random",
            "regex",
            "variable",
            "orm",
            "toolkit",
        ]
    ):
        return "Runtime & File Handling"
    return "Methodology & Reference"


HTTP_START_RE = re.compile(
    r"^(GET|POST|PUT|DELETE|PATCH|OPTIONS|HEAD|CONNECT|TRACE|HTTP/\d\.\d)\s",
    re.MULTILINE,
)


def normalize_language(raw_lang: str, code_text: str) -> str:
    lang = (raw_lang or "").strip().lower()
    if lang in ("powershell", "ps1", "") and HTTP_START_RE.match(code_text.lstrip()):
        return "http"
    if lang == "ps1":
        return "shell"
    if lang == "html / xml":
        return "html"
    return lang or "text"


def collapse_ws(text: str) -> str:
    text = text.replace("\xa0", " ")
    return re.sub(r"[ \t\r\n]+", " ", text)


def merge_adjacent_text_nodes(nodes: list[dict]) -> list[dict]:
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
    # Trim leading whitespace on first text node and trailing on last text node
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
            val = collapse_ws(str(child))
            if val:
                out.append({"t": "text", "v": val})
        elif isinstance(child, Tag):
            name = child.name.lower()
            if name == "br":
                out.append({"t": "br"})
            elif name == "code":
                code_val = child.get_text().replace("\xa0", " ").strip()
                if code_val:
                    out.append({"t": "code", "v": code_val})
            elif name in ("strong", "b"):
                inner = merge_adjacent_text_nodes(parse_inlines(child.children))
                if inner:
                    out.append({"t": "strong", "c": inner})
            elif name in ("em", "i"):
                inner = merge_adjacent_text_nodes(parse_inlines(child.children))
                if inner:
                    out.append({"t": "em", "c": inner})
            elif name == "a":
                href = (child.get("href") or "").strip()
                inner = merge_adjacent_text_nodes(parse_inlines(child.children))
                if href and not href.startswith("/cdn-cgi/"):
                    out.append({"t": "link", "href": href, "c": inner or [{"t": "text", "v": href}]})
                else:
                    out.extend(inner)
            else:
                out.extend(parse_inlines(child.children))
    return out


def parse_figure(fig: Tag) -> dict | None:
    raw_lang = ""
    fc = fig.find("figcaption")
    if fc:
        spans = [s.get_text(strip=True) for s in fc.find_all("span")]
        if spans:
            raw_lang = spans[0]
    code_el = fig.find("code")
    if not code_el:
        pre_el = fig.find("pre")
        if not pre_el:
            return None
        for g in pre_el.find_all(class_="ewBz1q_gutter"):
            g.decompose()
        code_str = pre_el.get_text()
    else:
        code_str = code_el.get_text()

    code_str = code_str.replace("\xa0", " ").strip("\r\n")
    lang = normalize_language(raw_lang, code_str)
    return {
        "type": "code",
        "language": lang,
        "code": code_str,
    }


def parse_table(tbl: Tag) -> dict | None:
    headers: list[list[dict]] = []
    rows: list[list[list[dict]]] = []

    thead = tbl.find("thead")
    if thead:
        tr = thead.find("tr")
        if tr:
            for cell in tr.find_all(["th", "td"], recursive=False):
                headers.append(merge_adjacent_text_nodes(parse_inlines(cell.children)))

    tbody = tbl.find("tbody") or tbl
    for tr in tbody.find_all("tr", recursive=False):
        row_cells: list[list[dict]] = []
        for cell in tr.find_all(["td", "th"], recursive=False):
            row_cells.append(merge_adjacent_text_nodes(parse_inlines(cell.children)))
        if row_cells:
            if not headers and tr.find("th"):
                headers = row_cells
            else:
                rows.append(row_cells)

    if not headers and rows:
        headers = rows.pop(0)

    if not headers and not rows:
        return None
    return {
        "type": "table",
        "headers": headers,
        "rows": rows,
    }


BLOCK_TAG_NAMES = {"p", "blockquote", "ul", "ol", "figure", "table", "hr", "div"}


def parse_blocks_from_container(container: Tag) -> list[dict]:
    blocks: list[dict] = []
    pending_inline_nodes = []

    def flush_pending_inlines():
        nonlocal pending_inline_nodes
        if not pending_inline_nodes:
            return
        inlines = merge_adjacent_text_nodes(parse_inlines(pending_inline_nodes))
        pending_inline_nodes = []
        if inlines:
            blocks.append({"type": "paragraph", "inlines": inlines})

    for child in container.children:
        if isinstance(child, NavigableString):
            if str(child).strip():
                pending_inline_nodes.append(child)
            elif pending_inline_nodes:
                pending_inline_nodes.append(child)
            continue

        if not isinstance(child, Tag):
            continue

        name = child.name.lower()
        if name not in BLOCK_TAG_NAMES:
            pending_inline_nodes.append(child)
            continue

        flush_pending_inlines()

        if name == "p":
            inlines = merge_adjacent_text_nodes(parse_inlines(child.children))
            if inlines:
                blocks.append({"type": "paragraph", "inlines": inlines})
        elif name == "blockquote":
            inner_blocks = parse_blocks_from_container(child)
            if inner_blocks:
                blocks.append({"type": "blockquote", "blocks": inner_blocks})
        elif name in ("ul", "ol"):
            ordered = name == "ol"
            items: list[list[dict]] = []
            for li in child.find_all("li", recursive=False):
                li_blocks = parse_blocks_from_container(li)
                if li_blocks:
                    items.append(li_blocks)
            if items:
                blocks.append({"type": "list", "ordered": ordered, "items": items})
        elif name == "figure":
            cb = parse_figure(child)
            if cb:
                blocks.append(cb)
        elif name == "table":
            tb = parse_table(child)
            if tb:
                blocks.append(tb)
        elif name == "hr":
            blocks.append({"type": "hr"})
        elif name == "div":
            blocks.extend(parse_blocks_from_container(child))

    flush_pending_inlines()
    return blocks


def inlines_to_plain(inlines: list[dict]) -> str:
    parts: list[str] = []
    for n in inlines:
        t = n["t"]
        if t in ("text", "code"):
            parts.append(n["v"])
        elif t == "br":
            parts.append("\n")
        elif t in ("strong", "em", "link"):
            parts.append(inlines_to_plain(n["c"]))
    return "".join(parts)


def inlines_to_markdown(inlines: list[dict]) -> str:
    parts: list[str] = []
    for n in inlines:
        t = n["t"]
        if t == "text":
            parts.append(n["v"])
        elif t == "code":
            v = n["v"]
            tick = "``" if "`" in v else "`"
            parts.append(f"{tick}{v}{tick}")
        elif t == "br":
            parts.append("  \n")
        elif t == "strong":
            parts.append(f"**{inlines_to_markdown(n['c'])}**")
        elif t == "em":
            parts.append(f"*{inlines_to_markdown(n['c'])}*")
        elif t == "link":
            parts.append(f"[{inlines_to_markdown(n['c'])}]({n['href']})")
    return "".join(parts)


def blocks_to_markdown(blocks: list[dict], indent: str = "") -> str:
    out_chunks: list[str] = []
    for b in blocks:
        btype = b["type"]
        if btype == "paragraph":
            out_chunks.append(indent + inlines_to_markdown(b["inlines"]))
        elif btype == "hr":
            out_chunks.append(indent + "---")
        elif btype == "code":
            lang = b["language"] if b["language"] != "text" else ""
            code_lines = b["code"].split("\n")
            fenced = [f"{indent}```{lang}"] + [f"{indent}{cl}" for cl in code_lines] + [f"{indent}```"]
            out_chunks.append("\n".join(fenced))
        elif btype == "blockquote":
            inner_md = blocks_to_markdown(b["blocks"], "")
            quoted = "\n".join(f"{indent}> {line}" if line.strip() else f"{indent}>" for line in inner_md.split("\n"))
            out_chunks.append(quoted)
        elif btype == "list":
            lines: list[str] = []
            for idx, item_blocks in enumerate(b["items"], start=1):
                marker = f"{idx}. " if b["ordered"] else "- "
                sub_indent = indent + ("   " if b["ordered"] else "  ")
                first_rendered = blocks_to_markdown([item_blocks[0]], "")
                lines.append(f"{indent}{marker}{first_rendered}")
                if len(item_blocks) > 1:
                    rest_rendered = blocks_to_markdown(item_blocks[1:], sub_indent)
                    lines.append(rest_rendered)
            out_chunks.append("\n".join(lines))
        elif btype == "table":
            hdr = [inlines_to_markdown(cell).replace("|", "\\|").replace("\n", " ") for cell in b["headers"]]
            if hdr:
                t_lines = [
                    indent + "| " + " | ".join(hdr) + " |",
                    indent + "| " + " | ".join(["---"] * len(hdr)) + " |",
                ]
                for r in b["rows"]:
                    cells = [inlines_to_markdown(c).replace("|", "\\|").replace("\n", " ") for c in r]
                    while len(cells) < len(hdr):
                        cells.append("")
                    t_lines.append(indent + "| " + " | ".join(cells[: len(hdr)]) + " |")
                out_chunks.append("\n".join(t_lines))
    return "\n\n".join(out_chunks)


def blocks_to_prose_and_stats(blocks: list[dict]) -> tuple[list[str], list[str], int]:
    prose_parts: list[str] = []
    code_snippets: list[str] = []
    table_count = 0

    def walk(blist: list[dict]):
        nonlocal table_count
        for b in blist:
            bt = b["type"]
            if bt == "paragraph":
                txt = inlines_to_plain(b["inlines"]).strip()
                if txt:
                    prose_parts.append(txt)
            elif bt == "blockquote":
                walk(b["blocks"])
            elif bt == "list":
                for item in b["items"]:
                    walk(item)
            elif bt == "code":
                code_snippets.append(b["code"])
            elif bt == "table":
                table_count += 1
                for cell in b["headers"]:
                    t = inlines_to_plain(cell).strip()
                    if t:
                        prose_parts.append(t)
                for row in b["rows"]:
                    for cell in row:
                        t = inlines_to_plain(cell).strip()
                        if t:
                            prose_parts.append(t)

    walk(blocks)
    return prose_parts, code_snippets, table_count


def parse_passage_html(raw_html: str) -> list[dict]:
    soup = BeautifulSoup(raw_html, "html.parser")
    # Decode all Cloudflare email protection links in-place
    for el in soup.find_all(attrs={"data-cfemail": True}):
        decoded = decode_cfemail(el["data-cfemail"])
        el.replace_with(NavigableString(decoded))
    body = soup.find("div", class_="d2O0Ia_body") or soup
    return parse_blocks_from_container(body)


def clean_source_urls(urls: list[str]) -> list[str]:
    seen = set()
    cleaned = []
    for u in urls:
        u_str = (u or "").strip()
        if not u_str or "/cdn-cgi/l/email-protection" in u_str:
            continue
        if u_str not in seen:
            seen.add(u_str)
            cleaned.append(u_str)
    return cleaned


def main() -> None:
    if TARGET_PUBLIC.exists():
        shutil.rmtree(TARGET_PUBLIC)
    (TARGET_PUBLIC / "topics").mkdir(parents=True, exist_ok=True)
    (TARGET_PUBLIC / "markdown").mkdir(parents=True, exist_ok=True)

    with open(SOURCE_DIR / "manifest.json", encoding="utf-8") as f:
        manifest = json.load(f)

    with open(SOURCE_DIR / "payloads.json", encoding="utf-8") as f:
        items = json.load(f)

    grouped: dict[str, list[dict]] = {}
    for item in items:
        grouped.setdefault(item["topic"], []).append(item)

    topics_summary = []
    search_entries = []
    all_clean_records = []
    total_code_blocks = 0
    total_tables = 0
    total_references = 0

    for t in manifest.get("topics", []):
        topic_name = t["topic"]
        slug = slugify(topic_name)
        category = categorize_topic(topic_name)
        passages = sorted(
            grouped.get(topic_name, []),
            key=lambda x: x.get("passage_number", 0),
        )

        clean_passages = []
        topic_code_count = 0
        topic_table_count = 0
        source_set = set()

        md_sections = [
            f"# {topic_name}",
            f"> Kategori: **{category}** · Total Bab: **{len(passages)}** · Sumber: {t.get('url', '')}",
        ]

        for p in passages:
            blocks = parse_passage_html(p.get("raw_html", ""))
            prose_parts, code_snippets, tbl_count = blocks_to_prose_and_stats(blocks)
            urls = clean_source_urls(p.get("source_urls") or [])

            topic_code_count += len(code_snippets)
            topic_table_count += tbl_count
            for u in urls:
                source_set.add(u)

            clean_prose = "\n".join(prose_parts)
            preview_text = re.sub(r"\s+", " ", clean_prose).strip()[:240]
            code_preview = re.sub(r"\s+", " ", " ".join(code_snippets)).strip()[:200]

            passage_num = p.get("passage_number", 0)
            title = p.get("title", "")

            clean_p = {
                "id": p["id"],
                "topic": topic_name,
                "topicSlug": slug,
                "passageNumber": passage_num,
                "title": title,
                "blocks": blocks,
                "codeCount": len(code_snippets),
                "tableCount": tbl_count,
                "sourceUrls": urls,
            }
            clean_passages.append(clean_p)

            search_entries.append({
                "id": p["id"],
                "topic": topic_name,
                "topicSlug": slug,
                "category": category,
                "passageNumber": passage_num,
                "title": title,
                "preview": preview_text or code_preview,
                "codePreview": code_preview,
                "codeCount": len(code_snippets),
                "tableCount": tbl_count,
                "refCount": len(urls),
            })

            # Build clean Markdown section for this passage
            sec_md = [f"## {passage_num}. {title}"]
            body_md = blocks_to_markdown(blocks)
            if body_md:
                sec_md.append(body_md)
            if urls:
                refs_md = "\n".join(f"- {u}" for u in urls)
                sec_md.append(f"**Referensi:**\n{refs_md}")
            md_sections.append("\n\n".join(sec_md))

            all_clean_records.append({
                "id": p["id"],
                "topic": topic_name,
                "category": category,
                "topic_url": t.get("url", ""),
                "passage_number": passage_num,
                "title": title,
                "text": clean_prose,
                "markdown": body_md,
                "code_blocks": code_snippets,
                "table_count": tbl_count,
                "source_urls": urls,
            })

        total_code_blocks += topic_code_count
        total_tables += topic_table_count
        total_references += len(source_set)

        # Write clean regenerated Markdown per topic
        full_topic_md = "\n\n---\n\n".join(md_sections) + "\n"
        with open(TARGET_PUBLIC / "markdown" / f"{slug}.md", "w", encoding="utf-8") as mf:
            mf.write(full_topic_md)

        all_titles = [cp["title"] for cp in clean_passages if cp["title"]]
        first_preview = ""
        for se in search_entries[-len(clean_passages):]:
            if se["preview"]:
                first_preview = se["preview"][:190]
                break

        topic_summary = {
            "topic": topic_name,
            "slug": slug,
            "category": category,
            "sourceUrl": t.get("url", ""),
            "passageCount": len(clean_passages),
            "codeBlockCount": topic_code_count,
            "tableCount": topic_table_count,
            "referenceCount": len(source_set),
            "allTitles": all_titles,
            "preview": first_preview,
            "markdownPath": f"/archive/markdown/{slug}.md",
        }
        topics_summary.append(topic_summary)

        topic_detail = {
            **topic_summary,
            "passages": clean_passages,
        }
        with open(TARGET_PUBLIC / "topics" / f"{slug}.json", "w", encoding="utf-8") as tf:
            json.dump(topic_detail, tf, ensure_ascii=False)

    catalog = {
        "source": manifest.get("source", ""),
        "scrapedAtUtc": manifest.get("scraped_at_utc", ""),
        "licenseNote": manifest.get("license_note", ""),
        "usageNote": manifest.get("usage_note", ""),
        "topicCount": len(topics_summary),
        "passageCount": len(search_entries),
        "codeBlockCount": total_code_blocks,
        "tableCount": total_tables,
        "referenceCount": total_references,
        "topics": topics_summary,
    }

    with open(TARGET_PUBLIC / "catalog.json", "w", encoding="utf-8") as cf:
        json.dump(catalog, cf, ensure_ascii=False, indent=2)

    with open(TARGET_PUBLIC / "search-index.json", "w", encoding="utf-8") as sf:
        json.dump(search_entries, sf, ensure_ascii=False)

    # Export clean full JSON, JSONL, and CSV datasets
    with open(TARGET_PUBLIC / "writeups-full.json", "w", encoding="utf-8") as jf:
        json.dump(all_clean_records, jf, ensure_ascii=False, indent=2)

    with open(TARGET_PUBLIC / "writeups-full.jsonl", "w", encoding="utf-8") as jlf:
        for rec in all_clean_records:
            jlf.write(json.dumps(rec, ensure_ascii=False) + "\n")

    with open(TARGET_PUBLIC / "archive-export.csv", "w", encoding="utf-8", newline="") as csvf:
        writer = csv.writer(csvf)
        writer.writerow([
            "id",
            "topic",
            "category",
            "passage_number",
            "title",
            "text",
            "code_blocks_count",
            "table_count",
            "source_urls",
        ])
        for rec in all_clean_records:
            writer.writerow([
                rec["id"],
                rec["topic"],
                rec["category"],
                rec["passage_number"],
                rec["title"],
                rec["text"],
                len(rec["code_blocks"]),
                rec["table_count"],
                " | ".join(rec["source_urls"]),
            ])

    print(
        f"Imported & cleaned {len(topics_summary)} topics, {len(search_entries)} passages, "
        f"{total_code_blocks} code blocks, {total_tables} tables, {total_references} unique references."
    )


if __name__ == "__main__":
    main()
