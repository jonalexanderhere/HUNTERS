"""Deduplicate all vault JSON datasets internally and across sources, propagate full-offline flags, and rebuild manifest.json."""
import json
import re
import urllib.parse
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
ARCHIVE_DIR = ROOT / "public" / "archive"
VAULT_DIR = ARCHIVE_DIR / "vault"
REPORTS_DIR = ARCHIVE_DIR / "reports"
ARTICLES_DIR = VAULT_DIR / "articles"
CTF_SHARDS_DIR = VAULT_DIR / "ctf-articles"
MANIFEST_PATH = VAULT_DIR / "manifest.json"
LABS_INDEX_PATH = ARCHIVE_DIR / "lab-writeups-index.json"
CATALOG_PATH = ARCHIVE_DIR / "catalog.json"

SOURCE_FILES = [
    ("lampungcysec", VAULT_DIR / "lampungcysec.json"),
    ("ctf", VAULT_DIR / "ctf.json"),
    ("hackerone", VAULT_DIR / "hackerone.json"),
    ("pentesterland", VAULT_DIR / "pentesterland.json"),
    ("github", VAULT_DIR / "github-curated.json"),
]

TRACKING_PARAMS = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "ref",
    "fbclid",
    "gclid",
    "mc_cid",
    "mc_eid",
    "source",
    "s",
    "t",
}


def canonical_key(url: str, report_id=None) -> str:
    if isinstance(report_id, int) and report_id > 0:
        return f"h1:{report_id}"
    raw = (url or "").strip()
    if raw:
        m_h1 = re.search(r"(?:hackerone\.com/reports|hexbrainai\.com/report)/(\d+)", raw, re.I)
        if m_h1:
            return f"h1:{int(m_h1.group(1))}"

    try:
        sp = urllib.parse.urlsplit(raw)
        host = sp.netloc.lower().strip()
        if host.startswith("www."):
            host = host[4:]
        path = re.sub(r"/+$", "", sp.path or "")
        # Normalize youtu.be/<id> -> youtube.com/watch?v=<id>
        if host == "youtu.be" and len(path) > 1:
            return f"youtube.com/watch?v={path.lstrip('/')}"
        q_pairs = urllib.parse.parse_qsl(sp.query, keep_blank_values=False)
        filtered_q = sorted(
            (k.lower(), v) for k, v in q_pairs if k.lower() not in TRACKING_PARAMS
        )
        q_str = urllib.parse.urlencode(filtered_q)
        base = f"{host}{path}".lower()
        return f"{base}?{q_str}" if q_str else base
    except Exception:
        return raw.lower().rstrip("/")


def _load_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def _record_priority(r: dict) -> tuple:
    return (
        1 if r.get("hasFullCtf") else 0,
        1 if r.get("hasFullArticle") else 0,
        1 if r.get("hasLocalWriteup") else 0,
        float(r.get("bountyNum") or 0),
        len(r.get("excerpt") or ""),
        int(r.get("upvotes") or 0),
        len(r.get("details") or {}),
    )


def _merge_rows(group: list[dict], ckey: str) -> dict:
    if len(group) == 1:
        row = dict(group[0])
        row["canonicalKey"] = ckey
        return row

    ranked = sorted(group, key=_record_priority, reverse=True)
    primary = dict(ranked[0])
    primary["canonicalKey"] = ckey

    # Collect merged unique tags + secondary category names
    merged_tags: list[str] = []
    seen_tags: set[str] = set()
    primary_cat = (primary.get("category") or "").strip()

    for r in ranked:
        cat = (r.get("category") or "").strip()
        if cat and cat.lower() != primary_cat.lower():
            k = cat.lower()
            if k not in seen_tags:
                seen_tags.add(k)
                merged_tags.append(cat)
        for t in r.get("tags") or []:
            ts = str(t).strip()
            if ts and ts.lower() not in seen_tags:
                seen_tags.add(ts.lower())
                merged_tags.append(ts)

    primary["tags"] = merged_tags[:16]

    # Merge details dict cleanly
    merged_details: dict[str, str] = {}
    for r in ranked:
        for k, v in (r.get("details") or {}).items():
            if v and k not in merged_details:
                merged_details[k] = str(v)
    if merged_details:
        primary["details"] = merged_details

    # Preserve highest numeric metadata & any offline flags
    max_bounty = max(float(r.get("bountyNum") or 0) for r in ranked)
    if max_bounty > float(primary.get("bountyNum") or 0):
        primary["bountyNum"] = max_bounty
        for r in ranked:
            if float(r.get("bountyNum") or 0) == max_bounty and r.get("bounty"):
                primary["bounty"] = r["bounty"]
                break

    primary["upvotes"] = max(int(r.get("upvotes") or 0) for r in ranked)
    for r in ranked:
        if r.get("hasFullArticle") and not primary.get("hasFullArticle"):
            primary["hasFullArticle"] = True
            primary["articleShard"] = r.get("articleShard")
            primary["fullArticleId"] = r.get("fullArticleId") or r.get("id")
        if r.get("hasLocalWriteup") and not primary.get("hasLocalWriteup"):
            primary["hasLocalWriteup"] = True
            primary["reportId"] = r.get("reportId") or primary.get("reportId")
        if r.get("hasFullCtf") and not primary.get("hasFullCtf"):
            primary["hasFullCtf"] = True
            primary["ctfShard"] = r.get("ctfShard")
            primary["ctfEvent"] = r.get("ctfEvent")
        if not primary.get("excerpt") and r.get("excerpt"):
            primary["excerpt"] = r["excerpt"]
        if not primary.get("readingMinutes") and r.get("readingMinutes"):
            primary["readingMinutes"] = r["readingMinutes"]

    return primary


def run_dedup():
    # 1. Index all local H1 report IDs
    local_h1_ids: set[int] = set()
    for s in range(20):
        spath = REPORTS_DIR / f"shard-{s}.json"
        if spath.exists():
            smap = _load_json(spath, {})
            for k in smap:
                try:
                    local_h1_ids.add(int(k))
                except ValueError:
                    pass

    # 2. Index all local scraped researcher blog articles (id -> shard)
    article_meta_by_id: dict[str, dict] = {}
    for s in range(20):
        apath = ARTICLES_DIR / f"shard-{s}.json"
        if apath.exists():
            amap = _load_json(apath, {})
            for aid, aobj in amap.items():
                article_meta_by_id[str(aid)] = {
                    "id": str(aid),
                    "shard": s,
                    "url": aobj.get("url", ""),
                    "readingMinutes": aobj.get("readingMinutes"),
                    "excerpt": aobj.get("excerpt", ""),
                    "coverImage": aobj.get("coverImage", ""),
                    "imageCount": int(aobj.get("imageCount") or 0),
                }

    # 3. Load all 5 source files and map article URLs to canonicalKeys
    raw_by_source: dict[str, list[dict]] = {}
    article_by_ckey: dict[str, dict] = {}
    raw_counts: dict[str, int] = {}

    for src_id, fpath in SOURCE_FILES:
        rows = _load_json(fpath, [])
        raw_by_source[src_id] = rows
        raw_counts[src_id] = len(rows)
        for r in rows:
            ck = canonical_key(r.get("url", ""), r.get("reportId"))
            rid_str = str(r.get("fullArticleId") or r.get("id") or "")
            if r.get("hasFullArticle") or rid_str in article_meta_by_id:
                meta = article_meta_by_id.get(rid_str)
                if meta and ck not in article_by_ckey:
                    article_by_ckey[ck] = meta

    for aid, meta in article_meta_by_id.items():
        if meta.get("url"):
            ck = canonical_key(meta["url"])
            article_by_ckey.setdefault(ck, meta)

    # 4. Internal deduplication per source + flag propagation
    deduped_by_source: dict[str, list[dict]] = {}
    per_source_removed: dict[str, int] = {}

    for src_id, fpath in SOURCE_FILES:
        rows = raw_by_source[src_id]
        buckets: dict[str, list[dict]] = defaultdict(list)
        order_keys: list[str] = []

        for r in rows:
            # Normalize reportId from URL if missing
            rid = r.get("reportId")
            if not rid and r.get("url"):
                m_h1 = re.search(r"(?:hackerone\.com/reports|hexbrainai\.com/report)/(\d+)", r["url"], re.I)
                if m_h1:
                    rid = int(m_h1.group(1))
                    r["reportId"] = rid

            ck = canonical_key(r.get("url", ""), rid)

            # Propagate offline H1 flag
            if isinstance(rid, int) and rid in local_h1_ids:
                r["hasLocalWriteup"] = True

            # Propagate offline Blog Article flag
            if ck in article_by_ckey:
                am = article_by_ckey[ck]
                r["hasFullArticle"] = True
                r["articleShard"] = am["shard"]
                if str(r.get("id")) != am["id"]:
                    r["fullArticleId"] = am["id"]
                if not r.get("readingMinutes") and am.get("readingMinutes"):
                    r["readingMinutes"] = am["readingMinutes"]
                if not r.get("excerpt") and am.get("excerpt"):
                    r["excerpt"] = am["excerpt"]
                if not r.get("coverImage") and am.get("coverImage"):
                    r["coverImage"] = am["coverImage"]
                if not r.get("imageCount") and am.get("imageCount"):
                    r["imageCount"] = am["imageCount"]

            if ck not in buckets:
                order_keys.append(ck)
            buckets[ck].append(r)

        merged_list = [_merge_rows(buckets[ck], ck) for ck in order_keys]
        # Hard assertion: 0 internal duplicates!
        ckeys = [row["canonicalKey"] for row in merged_list]
        assert len(set(ckeys)) == len(ckeys), f"Internal duplicate canonicalKey in {src_id}!"

        removed = len(rows) - len(merged_list)
        per_source_removed[src_id] = removed
        deduped_by_source[src_id] = merged_list

        fpath.write_text(json.dumps(merged_list, ensure_ascii=False), encoding="utf-8")
        print(
            f"[Dedup {src_id:13s}] {len(rows):6d} -> {len(merged_list):6d} unique "
            f"(removed {removed:4d} internal dupes)"
        )

    # 5. Cross-source global deduplication metrics (priority: ctf -> lampungcysec -> hackerone -> pentesterland -> github)
    priority_sources = ["ctf", "lampungcysec", "hackerone", "pentesterland", "github"]
    global_unique: dict[str, dict] = {}
    for src_id in priority_sources:
        for r in deduped_by_source[src_id]:
            ck = r["canonicalKey"]
            if ck not in global_unique:
                global_unique[ck] = r
            else:
                # Ensure higher bounty/offline flags survive on global representative too
                existing = global_unique[ck]
                if float(r.get("bountyNum") or 0) > float(existing.get("bountyNum") or 0):
                    existing["bountyNum"] = r["bountyNum"]

    total_vault_rows = sum(len(v) for v in deduped_by_source.values())
    unique_vault_total = len(global_unique)
    cross_overlaps = total_vault_rows - unique_vault_total

    # 6. Compute auxiliary dataset counts
    labs_raw = _load_json(LABS_INDEX_PATH, {})
    labs_list = labs_raw.get("articles") if isinstance(labs_raw, dict) else labs_raw
    lab_count = len(labs_list or [])
    lab_poc_blocks = (
        int(
            labs_raw.get("totalPocBlocks")
            or labs_raw.get("totalCodeBlocks")
            or sum(int(x.get("codeCount") or 0) for x in (labs_list or []))
        )
        if isinstance(labs_raw, dict)
        else sum(int(x.get("codeCount") or 0) for x in (labs_list or []))
    )

    cat_raw = _load_json(CATALOG_PATH, {})
    payload_passages = int(
        cat_raw.get("totalPassages")
        or sum(int(t.get("passageCount") or 0) for t in (cat_raw.get("topics") or []))
    )

    ctf_count = len(deduped_by_source["ctf"])
    lampung_rows = deduped_by_source["lampungcysec"]
    lampung_full_count = sum(
        1 for r in lampung_rows if r.get("hasFullArticle") or r.get("hasLocalWriteup")
    )

    h1_rows = deduped_by_source["hackerone"]
    h1_local_count = sum(1 for r in h1_rows if r.get("hasLocalWriteup"))

    unique_readable_vault = sum(
        1
        for r in global_unique.values()
        if r.get("hasFullCtf") or r.get("hasFullArticle") or r.get("hasLocalWriteup")
    )

    total_bounty_usd = round(
        sum(float(r.get("bountyNum") or 0) for r in global_unique.values()), 2
    )
    total_writeups = unique_vault_total + lab_count
    full_offline_count = lab_count + unique_readable_vault + payload_passages

    # Categories breakdown (from deduplicated LampungCySec & deduplicated global vault)
    lamp_cat_counts: Counter = Counter()
    lamp_cat_bounty: defaultdict[str, float] = defaultdict(float)
    for r in lampung_rows:
        c = r.get("category") or "Other"
        lamp_cat_counts[c] += 1
        lamp_cat_bounty[c] += float(r.get("bountyNum") or 0)

    lampung_categories = [
        {"name": name, "count": cnt, "bountyUsd": round(lamp_cat_bounty[name], 2)}
        for name, cnt in lamp_cat_counts.most_common()
    ]

    glob_cat_counts: Counter = Counter()
    for r in global_unique.values():
        c = r.get("category") or "Other"
        glob_cat_counts[c] += 1
    global_categories = [
        {"name": name, "count": cnt}
        for name, cnt in glob_cat_counts.most_common(32)
    ]

    def _sum_bounty(rows: list[dict]) -> float:
        return round(sum(float(r.get("bountyNum") or 0) for r in rows), 2)

    sources_meta = [
        {
            "id": "lampungcysec",
            "label": "LampungCySec",
            "count": len(lampung_rows),
            "bountyUsd": _sum_bounty(lampung_rows),
            "description": (
                f"{len(lampung_rows):,} write-up unik terkurasi ({lampung_full_count:,} full offline artikel & H1 report) "
                "lintas kategori payload & bypass."
            ),
        },
        {
            "id": "ctf",
            "label": "CTF Write-Ups",
            "count": ctf_count,
            "bountyUsd": 0,
            "description": (
                f"{ctf_count:,} write-up lomba CTF open-source (TCP1P, DownUnderCTF, p4-team, perfectblue) "
                "lengkap dengan penjelasan Markdown & solver script."
            ),
        },
        {
            "id": "labs",
            "label": "Lab Full PoC",
            "count": lab_count,
            "bountyUsd": 0,
            "description": f"{lab_count:,} artikel riset deep-dive & {lab_poc_blocks:,} blok PoC penuh tersimpan lokal.",
        },
        {
            "id": "hackerone",
            "label": "HackerOne",
            "count": len(h1_rows),
            "bountyUsd": _sum_bounty(h1_rows),
            "description": (
                f"{len(h1_rows):,} laporan publik HackerOne ({h1_local_count:,} dilengkapi full write-up & timeline lokal)."
            ),
        },
        {
            "id": "pentesterland",
            "label": "PentesterLand",
            "count": len(deduped_by_source["pentesterland"]),
            "bountyUsd": _sum_bounty(deduped_by_source["pentesterland"]),
            "description": (
                f"{len(deduped_by_source['pentesterland']):,} arsip write-up bug bounty komunitas lintas program & peneliti."
            ),
        },
        {
            "id": "github",
            "label": "GitHub Curated",
            "count": len(deduped_by_source["github"]),
            "bountyUsd": _sum_bounty(deduped_by_source["github"]),
            "description": (
                f"{len(deduped_by_source['github']):,} kurasi Awesome-Bugbounty-Writeups, Bug-Bounty-Reference & Awesome-BB."
            ),
        },
    ]

    prev_manifest = _load_json(MANIFEST_PATH, {})
    prev_dedup = prev_manifest.get("dedupReport") or {}

    manifest = {
        "totalWriteups": total_writeups,
        "totalVaultRows": total_vault_rows,
        "totalBountyUsd": total_bounty_usd,
        "fullOfflineCount": full_offline_count,
        "labArticleCount": lab_count,
        "labPocBlocks": lab_poc_blocks,
        "localReportWriteupCount": len(local_h1_ids),
        "lampungFullCount": lampung_full_count,
        "ctfFullCount": ctf_count,
        "payloadPassageCount": payload_passages,
        "sources": sources_meta,
        "lampungCategories": lampung_categories,
        "globalCategories": global_categories,
        "dedupReport": {
            "rawRowsBeforeDedup": sum(raw_counts.values()),
            "internalDuplicatesRemoved": sum(per_source_removed.values()),
            "crossSourceOverlaps": cross_overlaps,
            "uniqueVaultTotal": unique_vault_total,
            "perSourceRemoved": per_source_removed,
            "previousInternalRemoved": prev_dedup.get("internalDuplicatesRemoved", 0),
        },
    }

    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"[Manifest] uniqueVault={unique_vault_total:,} + labs={lab_count} -> totalWriteups={total_writeups:,} | "
        f"localH1={len(local_h1_ids):,} | ctf={ctf_count:,} | lampungFull={lampung_full_count:,} | "
        f"internalDupesRemoved={sum(per_source_removed.values()):,} | crossOverlaps={cross_overlaps:,}"
    )


if __name__ == "__main__":
    run_dedup()
