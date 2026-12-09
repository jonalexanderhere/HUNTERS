"""Fetch 100% of remaining indexed HackerOne reports (including summary-only disclosures like #639684) from HexBrain Open Data + HackerOne JSON fallback."""
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scrape_hexbrain_all as hb  # noqa: E402

hb.MIN_INTERVAL_SEC = 0.28

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
PUBLIC_ARCHIVE = ROOT / "public" / "archive"
REPORTS_DIR = PUBLIC_ARCHIVE / "reports"
REPORTS_INDEX_PATH = PUBLIC_ARCHIVE / "reports-index.json"
BYPASSES_PATH = PUBLIC_ARCHIVE / "bypasses.json"
PROGRAMS_PATH = PUBLIC_ARCHIVE / "programs.json"
RAW_CACHE = ROOT / ".hexbrain_cache"


def _redact_text(s: str) -> str:
    if not s:
        return s
    s = re.sub(r"\b((?:AKIA|ASIA)[0-9A-Z]{4})[0-9A-Z]{12}\b", r"\1[REDACTED_KEY]", s)
    s = re.sub(
        r"(?i)(secret(?:_?access)?_?key|aws_secret|secretaccesskey|access_key_id|SessionToken|x-amz-security-token)([^\n]{0,120}?)\b([A-Za-z0-9/+=]{38,44})\b",
        lambda m: f"{m.group(1)}{m.group(2)}[REDACTED_SECRET]",
        s,
    )
    s = re.sub(
        r"(\[REDACTED_KEY\][^\n]{0,160}?)\b([A-Za-z0-9/+=]{40})\b",
        lambda m: f"{m.group(1)}[REDACTED_SECRET]",
        s,
    )
    s = re.sub(r"\b(00D[0-9A-Za-z]{4})[0-9A-Za-z]{8,11}![0-9A-Za-z_.]{20,}\b", r"\1![REDACTED_SF_TOKEN]", s)
    s = re.sub(r"\b((?:sk|rk)_live_)[0-9a-zA-Z]{16,}\b", r"\1[REDACTED]", s)
    s = re.sub(r"\b(xox[baprs]-)[0-9A-Za-z-]{15,}\b", r"\1[REDACTED]", s)
    s = re.sub(r"\b(AIza)[0-9A-Za-z\-_]{35}\b", r"\1[REDACTED]", s)
    return s


def _fetch_h1_fallback(rid: int) -> dict | None:
    cache_path = RAW_CACHE / f"h1_raw_{rid}.json"
    if cache_path.exists() and cache_path.stat().st_size > 20:
        try:
            return json.loads(cache_path.read_text(encoding="utf-8"))
        except Exception:
            return None
    time.sleep(0.35)
    url = f"https://hackerone.com/reports/{rid}.json"
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (compatible; HuntersArchiveSync/1.0)",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            cache_path.write_text(raw, encoding="utf-8")
            return json.loads(raw)
    except Exception:
        return None


def _load_json(path: Path, default):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    shards: dict[int, dict[str, dict]] = {}
    existing_ids: set[int] = set()
    for s in range(20):
        spath = REPORTS_DIR / f"shard-{s}.json"
        smap = _load_json(spath, {})
        shards[s] = smap
        for k in smap:
            try:
                existing_ids.add(int(k))
            except ValueError:
                pass

    raw_idx = _load_json(REPORTS_INDEX_PATH, {"reports": []})
    reports_bundle = raw_idx if isinstance(raw_idx, dict) else {"reports": raw_idx}
    reports_list: list[dict] = reports_bundle.get("reports") or []
    catalog_by_id: dict[int, dict] = {
        int(r["id"]): r for r in reports_list if isinstance(r, dict) and r.get("id")
    }

    # Collect union of all reportIds across reports-index, bypasses, and programs
    union_ids: list[int] = []
    seen_union: set[int] = set()

    def _add_id(rid_val, meta_fallback=None):
        if not isinstance(rid_val, int) or rid_val <= 0:
            return
        if rid_val not in seen_union:
            seen_union.add(rid_val)
            union_ids.append(rid_val)
        if rid_val not in catalog_by_id and meta_fallback:
            catalog_by_id[rid_val] = meta_fallback

    # Guarantee #639684 is processed early
    _add_id(639684)

    for r in reports_list:
        _add_id(r.get("id"))

    for b in _load_json(BYPASSES_PATH, []):
        for r in b.get("reports") or []:
            _add_id(r.get("id"), {
                "id": r.get("id"),
                "title": r.get("title") or f"Report #{r.get('id')}",
                "program": r.get("program") or "",
                "bounty": r.get("bounty") or "",
                "votes": r.get("votes") or 0,
                "classSlug": hb.slugify(r.get("weakness") or "other"),
                "className": r.get("weakness") or "Other",
                "bypassTags": [b.get("slug")] if b.get("slug") else [],
            })

    progs_bundle = _load_json(PROGRAMS_PATH, {})
    for pr in progs_bundle.get("detailed") or []:
        for r in pr.get("topReports") or []:
            _add_id(r.get("id"), {
                "id": r.get("id"),
                "title": r.get("title") or f"Report #{r.get('id')}",
                "program": pr.get("name") or "",
                "bounty": r.get("bounty") or "",
                "votes": r.get("votes") or 0,
                "classSlug": hb.slugify(r.get("weakness") or "other"),
                "className": r.get("weakness") or "Other",
                "bypassTags": [],
            })

    missing_ids = [rid for rid in union_ids if rid not in existing_ids]
    print(
        f"[H1 Complete] Union indexed IDs: {len(union_ids)} | Already in local shards: {len(existing_ids)} | "
        f"Missing to fetch: {len(missing_ids)}"
    )

    added = 0
    failed = 0
    for idx, rid in enumerate(missing_ids, start=1):
        rdata = None
        raw = hb.fetch_url(f"/report/{rid}.json", f"report_{rid}.json")
        if raw:
            try:
                rdata = json.loads(raw)
            except Exception:
                rdata = None

        writeup = _redact_text((rdata.get("writeup") or "").strip()) if rdata else ""
        summary = _redact_text((rdata.get("summary") or "").strip()) if rdata else ""
        note = _redact_text((rdata.get("note") or "").strip()) if rdata else ""

        # Fallback to HackerOne public JSON if HexBrain had neither writeup nor summary
        h1_raw = None
        if not writeup and not summary:
            h1_raw = _fetch_h1_fallback(rid)
            if h1_raw:
                vuln_info = _redact_text((h1_raw.get("vulnerability_information") or "").strip())
                h1_sums = [
                    _redact_text((s.get("content") or "").strip())
                    for s in (h1_raw.get("summaries") or [])
                    if isinstance(s, dict) and (s.get("content") or "").strip()
                ]
                if vuln_info:
                    writeup = vuln_info
                if h1_sums and not summary:
                    summary = "\n\n".join(h1_sums)

        if not writeup and not summary and not note:
            failed += 1
            if idx % 100 == 0:
                print(f"  -> Progress {idx}/{len(missing_ids)} | added={added}, failed={failed}")
            continue

        # Fallback metadata from catalog_by_id / h1_raw if rdata was None
        cat_meta = catalog_by_id.get(rid, {})
        if not rdata and h1_raw:
            team = h1_raw.get("team") or {}
            rep = h1_raw.get("reporter") or {}
            rdata = {
                "id": rid,
                "title": h1_raw.get("title") or cat_meta.get("title") or f"Report #{rid}",
                "url": f"https://hexbrainai.com/report/{rid}",
                "source": h1_raw.get("url") or f"https://hackerone.com/reports/{rid}",
                "program": (team.get("profile") or {}).get("name") or team.get("handle") or cat_meta.get("program") or "",
                "weakness": (h1_raw.get("weakness") or {}).get("name") or cat_meta.get("className") or "",
                "vuln_class": cat_meta.get("className") or "",
                "severity": (h1_raw.get("severity_rating") or "none").lower(),
                "bounty_usd": None,
                "votes": h1_raw.get("vote_count") or cat_meta.get("votes") or 0,
                "status": h1_raw.get("readable_substate") or h1_raw.get("substate") or "",
                "reporter": rep.get("username") or "",
                "asset": (h1_raw.get("structured_scope") or {}).get("asset_identifier") or "",
                "asset_type": (h1_raw.get("structured_scope") or {}).get("asset_type") or "",
                "cve_ids": h1_raw.get("cve_ids") or [],
                "submitted_at": h1_raw.get("submitted_at") or "",
                "disclosed_at": h1_raw.get("disclosed_at") or "",
            }

        shard_idx = rid % 20
        entry_obj = {
            "id": rdata.get("id", rid),
            "title": _redact_text(rdata.get("title") or cat_meta.get("title") or f"Report #{rid}"),
            "url": rdata.get("url") or f"https://hexbrainai.com/report/{rid}",
            "source": rdata.get("source") or f"https://hackerone.com/reports/{rid}",
            "program": rdata.get("program") or cat_meta.get("program") or "",
            "weakness": rdata.get("weakness") or "",
            "vulnClass": rdata.get("vuln_class") or "",
            "severity": (rdata.get("severity") or "none").lower(),
            "bountyUsd": rdata.get("bounty_usd"),
            "votes": rdata.get("votes") or cat_meta.get("votes") or 0,
            "status": rdata.get("status") or "",
            "reporter": rdata.get("reporter") or "",
            "asset": rdata.get("asset") or "",
            "assetType": rdata.get("asset_type") or "",
            "cveIds": rdata.get("cve_ids") or [],
            "submittedAt": rdata.get("submitted_at") or "",
            "disclosedAt": rdata.get("disclosed_at") or "",
            "summary": summary,
            "writeup": writeup,
        }
        if note:
            entry_obj["note"] = note

        shards[shard_idx][str(rid)] = entry_obj

        if rid in catalog_by_id:
            item = catalog_by_id[rid]
            item["hasLocalWriteup"] = True
            prev_text = re.sub(r"\s+", " ", summary or writeup or note).strip()[:220]
            if prev_text:
                item["summaryPreview"] = prev_text
            if entry_obj["reporter"]:
                item["reporter"] = entry_obj["reporter"]
            if entry_obj["disclosedAt"]:
                item["disclosedAt"] = entry_obj["disclosedAt"][:10]
            b_usd = entry_obj.get("bountyUsd")
            if isinstance(b_usd, (int, float)) and b_usd > 0 and not item.get("bounty"):
                item["bounty"] = f"${int(b_usd):,}"

        added += 1
        if idx % 100 == 0:
            print(f"  -> Progress {idx}/{len(missing_ids)} | added={added}, failed={failed}")

    # Ensure every existing shard ID is also marked hasLocalWriteup=True in reports-index.json
    all_local_now: set[int] = set()
    for s_idx, s_map in shards.items():
        (REPORTS_DIR / f"shard-{s_idx}.json").write_text(
            json.dumps(s_map, ensure_ascii=False), encoding="utf-8"
        )
        for k in s_map:
            try:
                all_local_now.add(int(k))
            except ValueError:
                pass

    for rid, item in catalog_by_id.items():
        if rid in all_local_now:
            item["hasLocalWriteup"] = True

    merged_catalog = sorted(
        catalog_by_id.values(),
        key=lambda r: (0 if r.get("hasLocalWriteup") else 1, -int(r.get("votes") or 0)),
    )
    reports_bundle["reports"] = merged_catalog
    reports_bundle["indexedCount"] = len(merged_catalog)
    reports_bundle["fullLocalWriteupCount"] = sum(
        1 for r in merged_catalog if r.get("hasLocalWriteup")
    )
    REPORTS_INDEX_PATH.write_text(
        json.dumps(reports_bundle, ensure_ascii=False), encoding="utf-8"
    )
    print(
        f"[H1 Complete Done] Added +{added} reports (failed={failed}). "
        f"Total local shards: {len(all_local_now)} | Indexed hasLocalWriteup: {reports_bundle['fullLocalWriteupCount']}/{reports_bundle['indexedCount']}"
    )


if __name__ == "__main__":
    main()
