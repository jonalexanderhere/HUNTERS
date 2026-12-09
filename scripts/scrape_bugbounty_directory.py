"""Extract all BugBountyDirectory.com programs (310) + multi-platform live bug bounty sources (HackerOne, Bugcrowd, Intigriti, YesWeHack)."""
import json
import re
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
BBD_CACHE = ROOT / ".hexbrain_cache" / "bbd"
OUT_PATH = ROOT / "public" / "archive" / "bounty-directory.json"

ARKADIYT_FEEDS = [
    ("HackerOne", "https://raw.githubusercontent.com/arkadiyt/bounty-targets-data/main/data/hackerone_data.json"),
    ("Bugcrowd", "https://raw.githubusercontent.com/arkadiyt/bounty-targets-data/main/data/bugcrowd_data.json"),
    ("Intigriti", "https://raw.githubusercontent.com/arkadiyt/bounty-targets-data/main/data/intigriti_data.json"),
    ("YesWeHack", "https://raw.githubusercontent.com/arkadiyt/bounty-targets-data/main/data/yeswehack_data.json"),
]

CATEGORY_KEYWORDS = {
    "Web2": ["web2", "web application", "api", "saas"],
    "Web3": ["web3", "blockchain", "smart contract", "defi", "solidity", "crypto", "wallet", "dex"],
    "Mobile": ["mobile", "ios", "android", "apps.apple.com", "play.google.com"],
    "Cloud": ["cloud", "aws", "kubernetes", "infrastructure"],
    "AI": ["ai", "llm", "machine learning"],
    "Hardware": ["hardware", "iot", "firmware"],
}


def _fetch_cached(url: str, cache_name: str) -> str:
    BBD_CACHE.mkdir(parents=True, exist_ok=True)
    fpath = BBD_CACHE / cache_name
    if fpath.exists() and fpath.stat().st_size > 40:
        return fpath.read_text(encoding="utf-8")
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            "Accept": "text/html,application/json,application/xml,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=22) as resp:
            text = resp.read().decode("utf-8", errors="replace")
            if text:
                fpath.write_text(text, encoding="utf-8")
            return text
    except Exception as e:
        print(f"  [WARN] Failed {url}: {e}")
        return ""


def _clean_ref_url(url: str) -> str:
    if not url:
        return ""
    try:
        sp = urllib.parse.urlsplit(url.strip())
        qs = urllib.parse.parse_qsl(sp.query, keep_blank_values=False)
        kept = [(k, v) for k, v in qs if k.lower() not in {"ref", "utm_source", "utm_medium", "utm_campaign"}]
        return urllib.parse.urlunsplit((sp.scheme, sp.netloc, sp.path.rstrip("/") or "/", urllib.parse.urlencode(kept), ""))
    except Exception:
        return url


def _norm_key(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", name.lower()).strip()


def _parse_number(txt: str) -> float:
    cleaned = re.sub(r"[^\d.]", "", txt or "")
    try:
        return float(cleaned) if cleaned else 0.0
    except ValueError:
        return 0.0


def _parse_bbd_page(slug: str, html: str) -> dict | None:
    if not html:
        return None
    soup = BeautifulSoup(html, "html.parser")
    main = soup.find("main") or soup.body
    if not main:
        return None

    # Extract title / name
    h1 = main.find("h1")
    h1_txt = h1.get_text(" ", strip=True) if h1 else ""
    name = re.sub(r"^Bug\s*Bounty\s*\|\s*", "", h1_txt, flags=re.I).strip()
    if not name or name.lower() == "page not found":
        name = slug.replace("-", " ").title()

    # Collect clean visible text blocks excluding nav/footer/promo cards
    for tag in main.find_all(["script", "style", "nav"]):
        tag.decompose()

    full_text = main.get_text("\n", strip=True)
    lines = [ln.strip() for ln in full_text.splitlines() if ln.strip()]

    # Remove leading breadcrumbs & trailing "Your Brand Here" ads
    filtered_lines: list[str] = []
    for ln in lines:
        if ln in {"Bug Bounty Directory", "Programs", "Tools", "Blogs", "Advertise", "Open main menu"}:
            continue
        if ln.startswith("Your Brand Here"):
            break
        filtered_lines.append(ln)

    # Description: first substantial sentence (> 40 chars) that is not nav/URL
    description = ""
    for ln in filtered_lines[:15]:
        if len(ln) > 40 and not ln.startswith("http") and "Please visit the official" not in ln:
            description = ln[:450]
            break

    # Official URL from Visit link or policy link
    official_url = ""
    for a in main.find_all("a", href=True):
        href = a["href"]
        atxt = a.get_text(" ", strip=True).lower()
        if href.startswith("http") and "bugbountydirectory.com" not in href:
            if "visit" in atxt or not official_url:
                if "apps.apple.com" not in href and "play.google.com" not in href:
                    official_url = _clean_ref_url(href)
                    if "visit" in atxt:
                        break

    # Categories & Reward Badges
    badge_zone = " ".join(filtered_lines[:20]).lower()
    categories: list[str] = []
    for cat_name, kws in CATEGORY_KEYWORDS.items():
        if any(kw in badge_zone or kw in description.lower() for kw in kws):
            categories.append(cat_name)
    if not categories:
        categories = ["Web2"]

    offers_swag = bool(re.search(r"\bswag\b", badge_zone, re.I))
    offers_bounty = bool(re.search(r"\bbounty\b", badge_zone, re.I))

    # Reward Tiers (low / medium / high / critical)
    reward_tiers: dict[str, str] = {}
    max_bounty = 0.0
    for idx, ln in enumerate(filtered_lines):
        low_ln = ln.lower()
        if low_ln in {"low", "medium", "high", "critical"} and idx + 1 < len(filtered_lines):
            val = filtered_lines[idx + 1]
            if any(ch.isdigit() for ch in val) or "$" in val or "usdt" in val.lower() or "usd" in val.lower():
                reward_tiers[low_ln] = val[:80]
                nums = [_parse_number(n) for n in re.findall(r"[\d,]+(?:\.\d+)?", val)]
                if nums:
                    max_bounty = max(max_bounty, max(nums))

    if reward_tiers or max_bounty > 0:
        offers_bounty = True

    reward_type = "Paid Bounty" if offers_bounty else ("Swag" if offers_swag else "VDP")

    # Scopes extraction
    scopes: list[str] = []
    seen_sc: set[str] = set()
    for ul in main.find_all("ul"):
        for li in ul.find_all("li"):
            st = re.sub(r"\s+", " ", li.get_text(" ", strip=True)).strip()
            if st and len(st) <= 180 and "Your Brand Here" not in st:
                if st.lower() not in seen_sc:
                    seen_sc.add(st.lower())
                    scopes.append(st)

    # Fallback scope scan between "Scope" and tier labels
    if not scopes and "Scope" in filtered_lines:
        sc_idx = filtered_lines.index("Scope")
        for ln in filtered_lines[sc_idx + 1 : sc_idx + 35]:
            if ln.lower() in {"low", "medium", "high", "critical"}:
                break
            if ("." in ln or ln.startswith("http")) and len(ln) <= 160:
                if ln.lower() not in seen_sc:
                    seen_sc.add(ln.lower())
                    scopes.append(ln)

    # Policy excerpt
    policy_lines: list[str] = []
    capture_policy = False
    for ln in filtered_lines:
        if ln == h1_txt or ln.startswith("Bug Bounty |"):
            capture_policy = True
            continue
        if ln == "Scope":
            break
        if capture_policy and len(ln) > 35 and "Please visit the official" not in ln:
            policy_lines.append(ln)
    policy_excerpt = " ".join(policy_lines)[:1800]
    out_of_scope: list[str] = []
    if "Out of Scope" in filtered_lines:
        oos_i = filtered_lines.index("Out of Scope")
        for ln in filtered_lines[oos_i + 1 : oos_i + 20]:
            if ln.lower() in {"low", "medium", "high", "critical", "rewards"}:
                break
            if len(ln) > 4:
                out_of_scope.append(ln[:160])

    in_scope_detailed = [
        {
            "target": sc,
            "assetType": "MOBILE" if any(m in sc.lower() for m in ("ios", "android", "apps.apple", "play.google")) else "URL",
            "eligibleForBounty": offers_bounty,
            "maxSeverity": "critical" if "critical" in reward_tiers else "",
            "instruction": "",
        }
        for sc in scopes[:25]
    ]

    return {
        "id": f"bbd-{slug}",
        "name": name,
        "slug": slug,
        "sources": ["BugBountyDirectory"],
        "directoryUrl": f"https://www.bugbountydirectory.com/programs/{slug}",
        "officialUrl": official_url or f"https://www.bugbountydirectory.com/programs/{slug}",
        "description": description or policy_excerpt[:240],
        "categories": categories,
        "offersBounty": offers_bounty,
        "offersSwag": offers_swag,
        "rewardType": reward_type,
        "safeHarbor": False,
        "managed": False,
        "allowsSplitting": False,
        "minBounty": 0,
        "maxBounty": round(max_bounty, 2),
        "rewardTiers": reward_tiers,
        "scopes": scopes[:25],
        "inScopeDetailed": in_scope_detailed,
        "outOfScope": out_of_scope[:15],
        "scopeCount": len(scopes),
        "policyExcerpt": policy_excerpt,
        "avgResponseHours": None,
        "avgBountyHours": None,
        "avgResolveHours": None,
        "responseEfficiency": None,
        "submissionState": "open",
    }


def _parse_arkadiyt(platform: str, raw_json: str) -> list[dict]:
    if not raw_json:
        return []
    rows = json.loads(raw_json)
    parsed: list[dict] = []

    for r in rows:
        name = (r.get("name") or r.get("handle") or "").strip()
        if not name:
            continue
        slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "program"
        url = (r.get("url") or "").strip()
        if not url and platform == "HackerOne" and r.get("handle"):
            url = f"https://hackerone.com/{r['handle']}"
        elif not url and platform == "YesWeHack" and r.get("id"):
            url = f"https://yeswehack.com/programs/{r['id']}"

        scopes: list[str] = []
        in_scope_detailed: list[dict] = []
        out_of_scope: list[str] = []
        cats: set[str] = set()
        t_obj = r.get("targets") or {}
        in_scope = t_obj.get("in_scope") or []
        oos_raw = t_obj.get("out_of_scope") or []
        for tgt in in_scope:
            ident = (
                tgt.get("asset_identifier")
                or tgt.get("target")
                or tgt.get("endpoint")
                or ""
            ).strip()
            atype = (tgt.get("asset_type") or tgt.get("type") or "WEB").upper()
            if ident and len(ident) <= 180 and ident not in scopes:
                scopes.append(ident)
                if len(in_scope_detailed) < 25:
                    in_scope_detailed.append({
                        "target": ident,
                        "assetType": atype[:24],
                        "eligibleForBounty": bool(tgt.get("eligible_for_bounty", True)),
                        "maxSeverity": str(tgt.get("max_severity") or "").lower(),
                        "instruction": re.sub(r"\s+", " ", str(tgt.get("instruction") or "")).strip()[:160],
                    })
            if any(x in atype for x in ("ANDROID", "IOS", "APPLE", "GOOGLE_PLAY", "MOBILE")):
                cats.add("Mobile")
            elif "SMART" in atype or "BLOCKCHAIN" in atype:
                cats.add("Web3")
            elif "HARDWARE" in atype or "IOT" in atype:
                cats.add("Hardware")
            else:
                cats.add("Web2")

        for ot in oos_raw[:15]:
            oident = (ot.get("asset_identifier") or ot.get("target") or ot.get("endpoint") or "").strip()
            if oident and oident not in out_of_scope:
                out_of_scope.append(oident[:160])

        min_bounty = 0.0
        managed = False
        allows_splitting = False
        avg_resp = None
        avg_bounty = None
        avg_resolve = None
        resp_eff = None
        sub_state = "open"

        if platform == "HackerOne":
            offers_bounty = bool(r.get("offers_bounties"))
            offers_swag = bool(r.get("offers_swag"))
            max_bounty = 0.0
            safe_harbor = False
            managed = bool(r.get("managed_program"))
            allows_splitting = bool(r.get("allows_bounty_splitting"))
            avg_resp = r.get("average_time_to_first_program_response")
            avg_bounty = r.get("average_time_to_bounty_awarded")
            avg_resolve = r.get("average_time_to_report_resolved")
            resp_eff = r.get("response_efficiency_percentage")
            sub_state = str(r.get("submission_state") or "open")
        elif platform == "Bugcrowd":
            max_bounty = float(r.get("max_payout") or 0)
            offers_bounty = max_bounty > 0
            offers_swag = False
            safe_harbor = bool(r.get("safe_harbor"))
            managed = bool(r.get("managed_by_bugcrowd"))
        elif platform == "Intigriti":
            mx = (r.get("max_bounty") or {}).get("value") if isinstance(r.get("max_bounty"), dict) else r.get("max_bounty")
            mn = (r.get("min_bounty") or {}).get("value") if isinstance(r.get("min_bounty"), dict) else r.get("min_bounty")
            max_bounty = float(mx or 0)
            min_bounty = float(mn or 0)
            offers_bounty = max_bounty > 0
            offers_swag = False
            safe_harbor = False
        else:  # YesWeHack
            max_bounty = float(r.get("max_bounty") or 0)
            min_bounty = float(r.get("min_bounty") or 0)
            offers_bounty = max_bounty > 0
            offers_swag = False
            safe_harbor = False
            managed = bool(r.get("managed"))

        reward_type = "Paid Bounty" if offers_bounty else ("Swag" if offers_swag else "VDP")
        desc = f"Program resmi di {platform} dengan {len(in_scope)} target in-scope & {len(oos_raw)} out-of-scope terverifikasi."
        if safe_harbor:
            desc += " Mendukung Safe Harbor."
        if managed:
            desc += f" Dikelola langsung oleh tim triage {platform}."

        parsed.append({
            "id": f"{platform.lower()}-{slug}",
            "name": name,
            "slug": slug,
            "sources": [platform],
            "directoryUrl": url,
            "officialUrl": url,
            "description": desc,
            "categories": sorted(cats) or ["Web2"],
            "offersBounty": offers_bounty,
            "offersSwag": offers_swag,
            "rewardType": reward_type,
            "safeHarbor": safe_harbor,
            "managed": managed,
            "allowsSplitting": allows_splitting,
            "minBounty": round(min_bounty, 2),
            "maxBounty": round(max_bounty, 2),
            "rewardTiers": {},
            "scopes": scopes[:20],
            "inScopeDetailed": in_scope_detailed,
            "outOfScope": out_of_scope,
            "scopeCount": len(in_scope),
            "policyExcerpt": "",
            "avgResponseHours": avg_resp,
            "avgBountyHours": avg_bounty,
            "avgResolveHours": avg_resolve,
            "responseEfficiency": resp_eff,
            "submissionState": sub_state,
        })
    return parsed


def main():
    # 1. Crawl BugBountyDirectory.com/sitemap.xml & all ~310 /programs/<slug>
    sm = _fetch_cached("https://www.bugbountydirectory.com/sitemap.xml", "sitemap.xml")
    prog_urls = sorted(set(re.findall(r"<loc>(https://www\.bugbountydirectory\.com/programs/[^<]+)</loc>", sm)))
    print(f"[BBD] Discovered {len(prog_urls)} programs in bugbountydirectory.com sitemap.")

    bbd_entries: list[dict] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {}
        for u in prog_urls:
            slug = u.rstrip("/").split("/")[-1]
            futs[pool.submit(_fetch_cached, u, f"prog_{slug}.html")] = slug
        for fut in as_completed(futs):
            slug = futs[fut]
            html = fut.result()
            parsed = _parse_bbd_page(slug, html)
            if parsed:
                bbd_entries.append(parsed)

    bbd_entries.sort(key=lambda x: (-x["maxBounty"], -x["scopeCount"], x["name"].lower()))
    print(f"[BBD] Extracted {len(bbd_entries)} BugBountyDirectory detailed programs.")

    # 2. Fetch live platform feeds (Arkadiyt bounty-targets-data)
    by_norm_key: dict[str, dict] = {}
    for entry in bbd_entries:
        nk = _norm_key(entry["name"])
        by_norm_key[nk] = entry

    platform_raw_counts: dict[str, tuple[int, int]] = {
        "BugBountyDirectory": (
            len(bbd_entries),
            sum(1 for x in bbd_entries if x["offersBounty"]),
        )
    }

    for pname, feed_url in ARKADIYT_FEEDS:
        raw_json = _fetch_cached(feed_url, f"arkadiyt_{pname.lower()}.json")
        plist = _parse_arkadiyt(pname, raw_json)
        paid_cnt = sum(1 for x in plist if x["offersBounty"])
        platform_raw_counts[pname] = (len(plist), paid_cnt)
        print(f"[Feed] {pname}: {len(plist)} programs ({paid_cnt} paid bounty)")

        for item in plist:
            nk = _norm_key(item["name"])
            if nk in by_norm_key:
                existing = by_norm_key[nk]
                if pname not in existing["sources"]:
                    existing["sources"].append(pname)
                existing["offersBounty"] = existing["offersBounty"] or item["offersBounty"]
                existing["offersSwag"] = existing["offersSwag"] or item["offersSwag"]
                existing["safeHarbor"] = existing["safeHarbor"] or item["safeHarbor"]
                if existing["offersBounty"]:
                    existing["rewardType"] = "Paid Bounty"
                if item["maxBounty"] > existing["maxBounty"]:
                    existing["maxBounty"] = item["maxBounty"]
                if item.get("minBounty") and not existing.get("minBounty"):
                    existing["minBounty"] = item["minBounty"]
                existing["managed"] = existing.get("managed") or item.get("managed", False)
                existing["allowsSplitting"] = existing.get("allowsSplitting") or item.get("allowsSplitting", False)
                for sla_f in ("avgResponseHours", "avgBountyHours", "avgResolveHours", "responseEfficiency"):
                    if item.get(sla_f) is not None and existing.get(sla_f) is None:
                        existing[sla_f] = item[sla_f]
                # Enrich structured scopes & out-of-scope
                merged_scopes = list(dict.fromkeys(existing["scopes"] + item["scopes"]))[:20]
                existing["scopes"] = merged_scopes
                if len(item.get("inScopeDetailed") or []) > len(existing.get("inScopeDetailed") or []):
                    existing["inScopeDetailed"] = item["inScopeDetailed"]
                existing["outOfScope"] = list(dict.fromkeys((existing.get("outOfScope") or []) + (item.get("outOfScope") or [])))[:15]
                existing["scopeCount"] = max(existing["scopeCount"], item["scopeCount"])
                existing["categories"] = sorted(set(existing["categories"]) | set(item["categories"]))
            else:
                by_norm_key[nk] = item

    unified = list(by_norm_key.values())
    unified.sort(
        key=lambda x: (
            0 if "BugBountyDirectory" in x["sources"] else 1,
            0 if x["offersBounty"] else 1,
            -x["maxBounty"],
            -x["scopeCount"],
            x["name"].lower(),
        )
    )

    platforms_meta = [
        {
            "id": "BugBountyDirectory",
            "name": "BugBountyDirectory",
            "url": "https://www.bugbountydirectory.com/programs",
            "description": "Direktori independen program bug bounty Web2, Web3 & Crypto lengkap dengan reward tier dan scope.",
            "programCount": platform_raw_counts["BugBountyDirectory"][0],
            "paidCount": platform_raw_counts["BugBountyDirectory"][1],
        },
        {
            "id": "HackerOne",
            "name": "HackerOne",
            "url": "https://hackerone.com/directory/programs",
            "description": "Platform bug bounty terbesar untuk program SaaS, enterprise, open-source & VDP publik.",
            "programCount": platform_raw_counts.get("HackerOne", (0, 0))[0],
            "paidCount": platform_raw_counts.get("HackerOne", (0, 0))[1],
        },
        {
            "id": "Bugcrowd",
            "name": "Bugcrowd",
            "url": "https://bugcrowd.com/engagements",
            "description": "Platform crowdsourced security dengan dukungan Safe Harbor & payout tiering terstruktur.",
            "programCount": platform_raw_counts.get("Bugcrowd", (0, 0))[0],
            "paidCount": platform_raw_counts.get("Bugcrowd", (0, 0))[1],
        },
        {
            "id": "Intigriti",
            "name": "Intigriti",
            "url": "https://app.intigriti.com/programs",
            "description": "Platform bug bounty Eropa dengan ratusan program Web2/API terverifikasi.",
            "programCount": platform_raw_counts.get("Intigriti", (0, 0))[0],
            "paidCount": platform_raw_counts.get("Intigriti", (0, 0))[1],
        },
        {
            "id": "YesWeHack",
            "name": "YesWeHack",
            "url": "https://yeswehack.com/programs",
            "description": "Platform bug bounty global dengan scope publik lintas aplikasi web dan mobile.",
            "programCount": platform_raw_counts.get("YesWeHack", (0, 0))[0],
            "paidCount": platform_raw_counts.get("YesWeHack", (0, 0))[1],
        },
    ]

    bundle = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "totalPrograms": len(unified),
        "paidBountyCount": sum(1 for x in unified if x["offersBounty"]),
        "vdpCount": sum(1 for x in unified if not x["offersBounty"]),
        "totalScopes": sum(x["scopeCount"] for x in unified),
        "platforms": platforms_meta,
        "programs": unified,
    }
    OUT_PATH.write_text(json.dumps(bundle, ensure_ascii=False), encoding="utf-8")
    size_mb = OUT_PATH.stat().st_size / (1024 * 1024)
    print(
        f"[BBD Done] Wrote {len(unified)} unique bug bounty programs ({bundle['paidBountyCount']} paid, "
        f"{bundle['totalScopes']} total scopes) to {OUT_PATH} ({size_mb:.2f} MB)"
    )


if __name__ == "__main__":
    main()
