import json
import os
import re
import shutil
from pathlib import Path

SOURCE_DIR = Path(r"C:\Users\jonxa\Downloads\HexBrain-Payloads")
TARGET_PUBLIC = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT\public\archive")


def slugify(value: str) -> str:
    s = value.lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def categorize_topic(name: str) -> str:
    n = name.lower()
    if any(k in n for k in ["sql", "xxe", "Command".lower(), "ldap", "xpath", "xslt", "template", "crlf", "csv", "latex", "include", "graphql", "prompt", "code"]):
        return "Injection & Parsing"
    if any(k in n for k in ["xss", "csrf", "cors", "clickjack", "dom", "css", "tabnab", "xs-leak", "client", "redirect", "headless", "socket"]):
        return "Client-Side & Browser"
    if any(k in n for k in ["auth", "account", "token", "saml", "brute", "idor", "direct object", "mass assignment", "logic", "race"]):
        return "Auth & Access Logic"
    if any(k in n for k in ["request", "proxy", "cache", "dns", "virtual", "parameter", "smuggl", "ssrf", "server side request", "management", "denial"]):
        return "Network & Infrastructure"
    if any(k in n for k in ["file", "upload", "traversal", "zip", "deserial", "rmi", "prototype", "type", "random", "regex", "variable", "orm", "toolkit"]):
        return "Runtime & File Handling"
    return "Methodology & Reference"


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
    total_code_blocks = 0
    total_tables = 0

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

        for p in passages:
            cbs = p.get("code_blocks") or []
            tbs = p.get("tables") or []
            urls = p.get("source_urls") or []
            topic_code_count += len(cbs)
            topic_table_count += len(tbs)
            for u in urls:
                source_set.add(u)

            clean_p = {
                "id": p["id"],
                "topic": topic_name,
                "topicSlug": slug,
                "passageNumber": p.get("passage_number", 0),
                "title": p.get("title", ""),
                "text": p.get("text", ""),
                "codeBlocks": cbs,
                "tables": tbs,
                "sourceUrls": urls,
            }
            clean_passages.append(clean_p)

            preview_text = re.sub(r"\s+", " ", p.get("text", "")).strip()[:220]
            search_entries.append({
                "id": p["id"],
                "topic": topic_name,
                "topicSlug": slug,
                "category": category,
                "passageNumber": p.get("passage_number", 0),
                "title": p.get("title", ""),
                "preview": preview_text,
                "codeCount": len(cbs),
                "tableCount": len(tbs),
            })

        total_code_blocks += topic_code_count
        total_tables += topic_table_count

        md_rel = t.get("markdown_file", f"markdown/{topic_name}.md")
        md_src = SOURCE_DIR / md_rel
        has_md = md_src.exists()
        if has_md:
            shutil.copyfile(md_src, TARGET_PUBLIC / "markdown" / f"{slug}.md")

        sample_titles = [cp["title"] for cp in clean_passages[:4] if cp["title"]]
        first_preview = ""
        for cp in clean_passages:
            txt = re.sub(r"\s+", " ", cp["text"]).strip()
            if txt:
                first_preview = txt[:180]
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
            "sampleTitles": sample_titles,
            "preview": first_preview,
            "markdownPath": f"/archive/markdown/{slug}.md" if has_md else None,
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
        "topics": topics_summary,
    }

    with open(TARGET_PUBLIC / "catalog.json", "w", encoding="utf-8") as cf:
        json.dump(catalog, cf, ensure_ascii=False, indent=2)

    with open(TARGET_PUBLIC / "search-index.json", "w", encoding="utf-8") as sf:
        json.dump(search_entries, sf, ensure_ascii=False)

    print(
        f"Imported {len(topics_summary)} topics, {len(search_entries)} passages, "
        f"{total_code_blocks} code blocks, {total_tables} tables."
    )


if __name__ == "__main__":
    main()
