"""Scrape open CTF competition Markdown write-ups from public GitHub repositories."""
import hashlib
import json
import posixpath
import re
import urllib.error
import urllib.parse
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
CTF_CACHE = ROOT / ".hexbrain_cache" / "ctf"
CTF_OUT_INDEX = ROOT / "public" / "archive" / "vault" / "ctf.json"
CTF_SHARDS_DIR = ROOT / "public" / "archive" / "vault" / "ctf-articles"

REPOS = [
    {
        "owner": "TCP1P",
        "repo": "TCP1P-CTF-2023-Challenges",
        "branch": "main",
        "team": "TCP1P",
        "defaultEvent": "TCP1P CTF 2023",
        "defaultYear": 2023,
        "limit": 276,
    },
    {
        "owner": "DownUnderCTF",
        "repo": "Challenges_2024_Public",
        "branch": "main",
        "team": "DownUnderCTF",
        "defaultEvent": "DownUnderCTF 2024",
        "defaultYear": 2024,
        "limit": 120,
    },
    {
        "owner": "p4-team",
        "repo": "ctf",
        "branch": "master",
        "team": "p4-team",
        "defaultEvent": "p4-team CTF",
        "defaultYear": 2022,
        "limit": 613,
    },
    {
        "owner": "perfectblue",
        "repo": "ctf-writeups",
        "branch": "master",
        "team": "perfectblue",
        "defaultEvent": "perfectblue CTF",
        "defaultYear": 2023,
        "limit": 202,
    },
    {
        "owner": "justCatTheFish",
        "repo": "ctf-writeups",
        "branch": "master",
        "team": "justCatTheFish",
        "defaultEvent": "justCatTheFish CTF",
        "defaultYear": 2023,
        "limit": 151,
    },
    {
        "owner": "balsn",
        "repo": "ctf_writeup",
        "branch": "master",
        "team": "Balsn",
        "defaultEvent": "Balsn CTF",
        "defaultYear": 2022,
        "limit": 73,
    },
    {
        "owner": "maple3142",
        "repo": "My-CTF-Challenges",
        "branch": "master",
        "team": "maple3142",
        "defaultEvent": "CTF Challenges Archive",
        "defaultYear": 2023,
        "limit": 103,
    },
    {
        "owner": "HackTheBox",
        "repo": "cyber-apocalypse-2024",
        "branch": "main",
        "team": "HackTheBox",
        "defaultEvent": "HTB Cyber Apocalypse 2024",
        "defaultYear": 2024,
        "limit": 67,
    },
    {
        "owner": "ctfs",
        "repo": "write-ups-2017",
        "branch": "master",
        "team": "CTFtime Archive",
        "defaultEvent": "CTF Write-Ups 2017",
        "defaultYear": 2017,
        "limit": 100,
    },
    {
        "owner": "ctfs",
        "repo": "write-ups-2016",
        "branch": "master",
        "team": "CTFtime Archive",
        "defaultEvent": "CTF Write-Ups 2016",
        "defaultYear": 2016,
        "limit": 360,
    },
    {
        "owner": "ctfs",
        "repo": "write-ups-2015",
        "branch": "master",
        "team": "CTFtime Archive",
        "defaultEvent": "CTF Write-Ups 2015",
        "defaultYear": 2015,
        "limit": 480,
    },
    {
        "owner": "D13David",
        "repo": "ctf-writeups",
        "branch": "main",
        "team": "D13David",
        "defaultEvent": "CTF Competition Archive",
        "defaultYear": 2023,
        "limit": 400,
    },
    {
        "owner": "EmpireCTF",
        "repo": "empirectf",
        "branch": "master",
        "team": "EmpireCTF",
        "defaultEvent": "EmpireCTF Write-Ups",
        "defaultYear": 2021,
        "limit": 50,
    },
    {
        "owner": "DownUnderCTF",
        "repo": "Challenges_2023_Public",
        "branch": "main",
        "team": "DownUnderCTF",
        "defaultEvent": "DownUnderCTF 2023",
        "defaultYear": 2023,
        "limit": 40,
    },
    {
        "owner": "DownUnderCTF",
        "repo": "Challenges_2022_Public",
        "branch": "main",
        "team": "DownUnderCTF",
        "defaultEvent": "DownUnderCTF 2022",
        "defaultYear": 2022,
        "limit": 40,
    },
    {
        "owner": "TCP1P",
        "repo": "TCP1P-CTF-2024-Challenges-Public",
        "branch": "main",
        "team": "TCP1P",
        "defaultEvent": "TCP1P CTF 2024",
        "defaultYear": 2024,
        "limit": 40,
    },
    {
        "owner": "BSidesSF",
        "repo": "ctf-2023-release",
        "branch": "main",
        "team": "BSidesSF",
        "defaultEvent": "BSidesSF CTF 2023",
        "defaultYear": 2023,
        "limit": 40,
    },
    {
        "owner": "ctfs",
        "repo": "write-ups-2014",
        "branch": "master",
        "team": "CTFtime Archive",
        "defaultEvent": "CTF Write-Ups 2014",
        "defaultYear": 2014,
        "limit": 350,
    },
    {
        "owner": "sajjadium",
        "repo": "ctf-writeups",
        "branch": "master",
        "team": "sajjadium",
        "defaultEvent": "sajjadium CTF Write-Ups",
        "defaultYear": 2022,
        "limit": 300,
    },
    # === 2026 & 2025 Fresh Competition Write-Ups ===
    {
        "owner": "hackthebox",
        "repo": "cyber-apocalypse-ctf-2026",
        "branch": "main",
        "team": "HackTheBox",
        "defaultEvent": "HTB Cyber Apocalypse 2026",
        "defaultYear": 2026,
        "limit": 120,
    },
    {
        "owner": "ushoxa",
        "repo": "HI-Cyber-Con-2026-CTF",
        "branch": "main",
        "team": "HI CyberCon",
        "defaultEvent": "HI CyberCon CTF 2026",
        "defaultYear": 2026,
        "limit": 120,
    },
    {
        "owner": "XDSEC",
        "repo": "MoeCTF_2026",
        "branch": "main",
        "team": "XDSEC",
        "defaultEvent": "MoeCTF 2026",
        "defaultYear": 2026,
        "limit": 120,
    },
    {
        "owner": "zhameersheraz",
        "repo": "POCTF-Writeups",
        "branch": "main",
        "team": "POCTF",
        "defaultEvent": "Pointer Overflow CTF 2026",
        "defaultYear": 2026,
        "limit": 120,
    },
    {
        "owner": "turan-sec",
        "repo": "cyberhackconf-2026-writeups",
        "branch": "main",
        "team": "CyberHackConf",
        "defaultEvent": "CyberHackConf CTF 2026",
        "defaultYear": 2026,
        "limit": 80,
    },
    {
        "owner": "aymanbenayad",
        "repo": "MCSC2026-CTF",
        "branch": "main",
        "team": "MCSC",
        "defaultEvent": "MCSC v13 CTF 2026",
        "defaultYear": 2026,
        "limit": 80,
    },
    {
        "owner": "neteye-platform",
        "repo": "wpctf-2026",
        "branch": "main",
        "team": "NetEye",
        "defaultEvent": "WPCTF 2026",
        "defaultYear": 2026,
        "limit": 80,
    },
    {
        "owner": "hackthebox",
        "repo": "cyber-apocalypse-2025",
        "branch": "main",
        "team": "HackTheBox",
        "defaultEvent": "HTB Cyber Apocalypse 2025",
        "defaultYear": 2025,
        "limit": 120,
    },
    {
        "owner": "ZeroDaysCTF",
        "repo": "ZeroDaysCTF_2025_Public",
        "branch": "main",
        "team": "ZeroDays",
        "defaultEvent": "ZeroDays CTF 2025",
        "defaultYear": 2025,
        "limit": 100,
    },
    {
        "owner": "project-sekai-ctf",
        "repo": "sekaictf-2025",
        "branch": "main",
        "team": "Project Sekai",
        "defaultEvent": "SekaiCTF 2025",
        "defaultYear": 2025,
        "limit": 100,
    },
    {
        "owner": "hackthebox",
        "repo": "business-ctf-2025",
        "branch": "master",
        "team": "HackTheBox",
        "defaultEvent": "HTB Business CTF 2025",
        "defaultYear": 2025,
        "limit": 100,
    },
    {
        "owner": "Cryptonite-MIT",
        "repo": "niteCTF-2025",
        "branch": "main",
        "team": "Cryptonite",
        "defaultEvent": "niteCTF 2025",
        "defaultYear": 2025,
        "limit": 80,
    },
    {
        "owner": "Lil-House",
        "repo": "LilCTF-2025",
        "branch": "main",
        "team": "Lil-House",
        "defaultEvent": "LilCTF 2025",
        "defaultYear": 2025,
        "limit": 80,
    },
]

SKIP_FILENAMES = {
    "contributing.md",
    "license.md",
    "code_of_conduct.md",
    "changelog.md",
    "summary.md",
    "template.md",
    "todo.md",
    "security.md",
    "history.md",
    "authors.md",
    "contributors.md",
    "pull_request_template.md",
    "issue_template.md",
    "upgrading.md",
    "upgrade.md",
    "migration.md",
    "roadmap.md",
    "sponsor.md",
    "funding.md",
    "conduct.md",
    "notice.md",
    "patents.md",
    "trademark.md",
    "acknowledgements.md",
}

SKIP_PATH_SEGMENTS = {
    "node_modules",
    "vendor",
    "third_party",
    "third-party",
    "site-packages",
    "__pycache__",
    "bower_components",
    "jspm_packages",
    "changelogs",
    "dist-info",
    "egg-info",
    ".git",
    ".github",
    ".vscode",
    ".idea",
    "venv",
    ".venv",
    "codeigniter4",
    "phpunit",
    "laminas",
    "composer",
    "symfony",
    "doctrine",
}


def _http_get(url: str) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "HuntersCtfArchiveSync/1.0",
            "Accept": "application/vnd.github+json, text/plain, */*",
        },
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read().decode("utf-8", errors="replace")


def fetch_tree(owner: str, repo: str, branch: str) -> list[dict]:
    CTF_CACHE.mkdir(parents=True, exist_ok=True)
    cache_path = CTF_CACHE / f"tree_{owner}_{repo}_{branch}.json"
    if cache_path.exists() and cache_path.stat().st_size > 100:
        data = json.loads(cache_path.read_text(encoding="utf-8"))
        return data.get("tree", [])

    api_url = f"https://api.github.com/repos/{owner}/{repo}/git/trees/{branch}?recursive=1"
    raw = _http_get(api_url)
    cache_path.write_text(raw, encoding="utf-8")
    data = json.loads(raw)
    return data.get("tree", [])


def fetch_raw_file(owner: str, repo: str, branch: str, rel_path: str) -> str:
    h = hashlib.sha1(f"{owner}/{repo}/{branch}/{rel_path}".encode("utf-8")).hexdigest()
    files_dir = CTF_CACHE / "files"
    files_dir.mkdir(parents=True, exist_ok=True)
    cache_file = files_dir / f"{h}.md"
    if cache_file.exists() and cache_file.stat().st_size > 20:
        return cache_file.read_text(encoding="utf-8")

    quoted = "/".join(urllib.parse.quote(seg) for seg in rel_path.split("/"))
    url = f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{quoted}"
    try:
        text = _http_get(url)
        if text:
            cache_file.write_text(text, encoding="utf-8")
        return text
    except Exception:
        return ""


def normalize_category(path: str, fm_cat: str, text: str) -> str:
    hay = f"{path.lower()} {fm_cat.lower()}"
    if any(k in hay for k in ("web", "web3", "xss", "sqli", "ssrf", "http")) and "web3" not in hay and "blockchain" not in hay:
        return "Web"
    if any(k in hay for k in ("pwn", "binary", "heap", "rop", "kernel", "bof", "shellcode")):
        return "Pwn"
    if any(k in hay for k in ("crypto", "rsa", "aes", "ecc", "lattice", "zkp", "cipher")):
        return "Crypto"
    if any(k in hay for k in ("rev", "reverse", "reversing", "deobfusc", "wasm")):
        return "Reverse"
    if any(k in hay for k in ("forensic", "pcap", "memory", "volatility", "stego", "dfir", "osint")):
        return "Forensics"
    if any(k in hay for k in ("blockchain", "web3", "solidity", "smart-contract", "evm", "defi")):
        return "Blockchain"
    if any(k in hay for k in ("ai", "llm", "ml", "prompt")):
        return "AI/LLM"
    if any(k in hay for k in ("hardware", "iot", "firmware", "rf", "ics")):
        return "Hardware"

    low = text[:1200].lower()
    if "pwntools" in low or "rop" in low or "libc" in low:
        return "Pwn"
    if "burp" in low or "csrf" in low or "sql injection" in low or "xss" in low:
        return "Web"
    if "sagemath" in low or "rsa" in low or "modulus" in low:
        return "Crypto"
    if "ghidra" in low or "ida pro" in low or "disassembly" in low:
        return "Reverse"
    if "wireshark" in low or "pcap" in low or "volatility" in low:
        return "Forensics"
    return "Misc"


def parse_frontmatter(md: str) -> tuple[dict[str, str], str]:
    fm: dict[str, str] = {}
    if md.startswith("---\n") or md.startswith("---\r\n"):
        m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n(.*)$", md, flags=re.S)
        if m:
            raw_fm, rest = m.group(1), m.group(2)
            for line in raw_fm.splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    fm[k.strip().lower()] = v.strip().strip('"').strip("'")
            return fm, rest.lstrip()
    return fm, md


def infer_event_and_year(repo_cfg: dict, rel_path: str, fm: dict[str, str]) -> tuple[str, int, str]:
    parts = rel_path.split("/")
    year = repo_cfg["defaultYear"]
    date_str = ""
    event = repo_cfg["defaultEvent"]

    if fm.get("date"):
        m_d = re.search(r"(20\d{2})(-\d{2}-\d{2})?", fm["date"])
        if m_d:
            year = int(m_d.group(1))
            date_str = m_d.group(0)

    # Check path segments like 2023-06-16-justctf or 2022/plaidctf
    for seg in parts[:-1]:
        m_full = re.match(r"^(20\d{2})[-_](\d{2})[-_](\d{2})[-_](.+)$", seg)
        if m_full:
            year = int(m_full.group(1))
            date_str = f"{m_full.group(1)}-{m_full.group(2)}-{m_full.group(3)}"
            ev_name = m_full.group(4).replace("-", " ").replace("_", " ").strip()
            if len(ev_name) >= 3:
                event = ev_name.title()
            break
        m_yr_ev = re.match(r"^(20\d{2})[-_](.+)$", seg)
        if m_yr_ev:
            year = int(m_yr_ev.group(1))
            ev_name = m_yr_ev.group(2).replace("-", " ").replace("_", " ").strip()
            if len(ev_name) >= 3:
                event = ev_name.title()
            break
        if re.fullmatch(r"20\d{2}", seg):
            year = int(seg)

    if repo_cfg["repo"] == "perfectblue/ctf-writeups" or repo_cfg["owner"] == "perfectblue":
        if len(parts) >= 2 and re.fullmatch(r"20\d{2}", parts[0]):
            year = int(parts[0])
            ev_clean = parts[1].replace("-", " ").replace("_", " ").strip()
            if ev_clean:
                event = f"{ev_clean} ({year})"
    elif repo_cfg["owner"] == "p4-team":
        if len(parts) >= 2 and "writeup" in parts[0].lower():
            m_seg = re.match(r"^(20\d{2})[-_](\d{2})[-_](\d{2})[-_](.+)$", parts[1])
            if m_seg:
                year = int(m_seg.group(1))
                date_str = f"{m_seg.group(1)}-{m_seg.group(2)}-{m_seg.group(3)}"
                event = m_seg.group(4).replace("-", " ").replace("_", " ").strip()

    if not date_str:
        date_str = f"{year}-01-01"
    return event, year, date_str


def infer_title(rel_path: str, md: str, fm: dict[str, str]) -> str:
    if fm.get("title") and len(fm["title"]) >= 3:
        return fm["title"][:180]

    for line in md.splitlines()[:20]:
        s = line.strip()
        if s.startswith("# "):
            cand = re.sub(r"[`*_\[\]]+", "", s[2:]).strip()
            if cand and cand.lower() not in {"writeup", "write-up", "solution", "readme", "challenge"}:
                return cand[:180]

    parts = rel_path.split("/")
    fname = Path(parts[-1]).stem
    if fname.lower() in {"readme", "writeup", "write-up", "solution", "sol", "index"} and len(parts) >= 2:
        fname = parts[-2]
    cleaned = re.sub(r"[-_]+", " ", fname).strip()
    return cleaned.title()[:180] or "CTF Challenge Write-Up"


def extract_excerpt(md: str) -> str:
    lines: list[str] = []
    in_code = False
    for raw_line in md.splitlines():
        s = raw_line.strip()
        if s.startswith("```"):
            in_code = not in_code
            continue
        if in_code or not s or s.startswith("#") or s.startswith("![") or s.startswith("|") or s.startswith("<"):
            continue
        clean = re.sub(r"\\([\[\]\\*_`])", r"\1", s)
        clean = re.sub(r"<[^>]+>", " ", clean)
        clean = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", clean)
        clean = re.sub(r"[`*_>#$]", "", clean).strip()
        if len(clean) >= 20:
            lines.append(clean)
        if sum(len(x) for x in lines) >= 220:
            break
    joined = re.sub(r"\s+", " ", " ".join(lines)).strip()
    return joined[:210] + ("..." if len(joined) > 210 else "")


def _resolve_repo_url(owner: str, repo: str, branch: str, parent: str, target: str, is_image: bool) -> str:
    cleaned = target.strip().strip("<>").strip()
    if not cleaned or cleaned.startswith(("http://", "https://", "#", "mailto:", "data:", "//")):
        return target
    # Strip trailing title if inside markdown image/link without quotes mismatch
    if cleaned.startswith("/"):
        joined = posixpath.normpath(cleaned.lstrip("/"))
    else:
        joined = posixpath.normpath(f"{parent}/{cleaned}" if parent else cleaned)
    joined = joined.lstrip("/")
    while joined.startswith("../"):
        joined = joined[3:]
    quoted = "/".join(urllib.parse.quote(seg) for seg in joined.split("/") if seg)
    if is_image:
        return f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{quoted}"
    return f"https://github.com/{owner}/{repo}/blob/{branch}/{quoted}"


def rewrite_relative_links(md: str, owner: str, repo: str, branch: str, rel_path: str) -> str:
    parent = "/".join(rel_path.split("/")[:-1])

    def _repl_md(match: re.Match) -> str:
        prefix, label, target = match.group(1), match.group(2), match.group(3).strip()
        if target.startswith(("http://", "https://", "#", "mailto:", "data:", "//")):
            return match.group(0)
        resolved = _resolve_repo_url(owner, repo, branch, parent, target, prefix == "!")
        return f"{prefix}[{label}]({resolved})"

    md = re.sub(r"(!?)\[([^\]]*)\]\(([^\)\n]+)\)", _repl_md, md)

    def _repl_img(match: re.Match) -> str:
        before, quote, src, after = match.group(1), match.group(2), match.group(3), match.group(4)
        resolved = _resolve_repo_url(owner, repo, branch, parent, src, True)
        return f"<img{before}src={quote}{resolved}{quote}{after}>"

    md = re.sub(r"<img([^>]*?)\bsrc=([\"'])([^\"']+)\2([^>]*)>", _repl_img, md, flags=re.I)

    def _repl_anchor(match: re.Match) -> str:
        before, quote, href, after = match.group(1), match.group(2), match.group(3), match.group(4)
        resolved = _resolve_repo_url(owner, repo, branch, parent, href, False)
        return f"<a{before}href={quote}{resolved}{quote}{after}>"

    md = re.sub(r"<a([^>]*?)\bhref=([\"'])([^\"']+)\2([^>]*)>", _repl_anchor, md, flags=re.I)
    return md


def redact_ctf_secrets(md: str) -> str:
    # Prevent challenge tokens or dummy secrets from tripping secret scanners on publish
    md = re.sub(r"[MN][A-Za-z\d]{23,28}\.[A-Za-z\d_-]{6}\.[A-Za-z\d_-]{27,}", "[REDACTED_DISCORD_TOKEN]", md)
    md = re.sub(r"\bGOCSPX-[A-Za-z0-9_-]{20,}\b", "GOCSPX-[REDACTED_SECRET]", md)
    md = re.sub(r"\b1//[0-9A-Za-z_-]{35,}\b", "1//[REDACTED_REFRESH_TOKEN]", md)
    md = re.sub(r"\b[0-9]{10,}-[a-z0-9]+\.apps\.googleusercontent\.com\b", "[REDACTED_GOOGLE_CLIENT_ID]", md)
    md = re.sub(r"\bgh[pousr]_[A-Za-z0-9]{30,}\b", "[REDACTED_GITHUB_TOKEN]", md)
    md = re.sub(r"\bxox[baprs]-[A-Za-z0-9-]{10,}\b", "[REDACTED_SLACK_TOKEN]", md)
    md = re.sub(r"\bAKIA[0-9A-Z]{16}\b", "[REDACTED_AWS_ACCESS_KEY]", md)
    return md


def score_tree_candidate(path: str) -> tuple[int, str]:
    low = path.lower()
    fname = Path(low).name
    score = 0
    if "writeup" in low or "solution" in low or "sol." in fname:
        score += 50
    elif fname == "readme.md":
        score += 20
    else:
        score += 30
    # Deeper files inside challenge directory usually contain real writeups rather than root index readmes
    depth = path.count("/")
    score += min(depth, 5) * 5
    return (-score, path)


def scrape_all_ctf():
    candidates: list[tuple[dict, str]] = []
    for cfg in REPOS:
        owner, repo, branch = cfg["owner"], cfg["repo"], cfg["branch"]
        try:
            tree = fetch_tree(owner, repo, branch)
        except Exception as e:
            print(f"[CTF Tree SKIP] {owner}/{repo} ({branch}): {e}")
            continue
        md_paths: list[str] = []
        for item in tree:
            if item.get("type") != "blob":
                continue
            p = item.get("path", "")
            sz = int(item.get("size") or 0)
            low = p.lower()
            fname = Path(low).name
            if not low.endswith(".md") or sz < 800 or sz > 180_000:
                continue
            if "/" not in p and fname == "readme.md":
                continue
            if fname in SKIP_FILENAMES:
                continue
            path_segs = [seg for seg in low.split("/")[:-1] if seg]
            if any(seg in SKIP_PATH_SEGMENTS or seg.endswith((".dist-info", ".egg-info")) for seg in path_segs):
                continue
            if any(bad in low for bad in ("/node_modules/", "/vendor/", "/third_party/", "/site-packages/")):
                continue
            md_paths.append(p)

        md_paths.sort(key=score_tree_candidate)
        picked = md_paths[: cfg["limit"]]
        print(f"[CTF Tree] {owner}/{repo}: {len(md_paths)} candidate .md >= 800B -> selected {len(picked)}")
        for p in picked:
            candidates.append((cfg, p))

    print(f"[CTF Download] Downloading {len(candidates)} markdown writeups across {len(REPOS)} repositories...")
    raw_results: list[tuple[dict, str, str]] = []
    with ThreadPoolExecutor(max_workers=12) as pool:
        futs = {
            pool.submit(fetch_raw_file, cfg["owner"], cfg["repo"], cfg["branch"], p): (cfg, p)
            for cfg, p in candidates
        }
        for fut in as_completed(futs):
            cfg, p = futs[fut]
            txt = fut.result()
            if txt and len(txt.strip()) >= 600:
                raw_results.append((cfg, p, txt))

    print(f"[CTF Parse] Fetched {len(raw_results)} non-empty markdown files. Parsing & deduplicating...")

    seen_title_event: set[str] = set()
    seen_content_hash: set[str] = set()
    vault_rows: list[dict] = []
    shards: dict[int, dict[str, dict]] = {s: {} for s in range(20)}

    # Sort deterministically so IDs & shards stay stable
    raw_results.sort(key=lambda x: (x[0]["owner"], x[0]["repo"], x[1]))

    dup_skipped = 0
    low_quality_skipped = 0

    for cfg, rel_path, raw_md in raw_results:
        normalized_md = raw_md.replace("\r\n", "\n").replace("\r", "\n")
        fm, body_md = parse_frontmatter(normalized_md)
        body_clean = rewrite_relative_links(
            body_md.strip(), cfg["owner"], cfg["repo"], cfg["branch"], rel_path
        )
        body_clean = redact_ctf_secrets(body_clean)
        words = re.findall(r"\S+", body_clean)
        if len(words) < 95:
            low_quality_skipped += 1
            continue

        title = infer_title(rel_path, body_clean, fm)
        ctf_event, year, date_str = infer_event_and_year(cfg, rel_path, fm)
        category = normalize_category(rel_path, fm.get("category", ""), body_clean)
        author = fm.get("author") or cfg["team"]
        code_count = len(re.findall(r"```", body_clean)) // 2
        img_urls = [
            m[0] or m[1]
            for m in re.findall(
                r"!\[[^\]]*\]\((https?://[^\)\s]+)\)|<img[^>]+src=[\"'](https?://[^\"']+)[\"']",
                body_clean,
                flags=re.I,
            )
            if not any(bad in (m[0] or m[1]).lower() for bad in ("shields.io", "badge", ".svg", "gravatar"))
        ]
        cover_image = img_urls[0] if img_urls else ""
        image_count = len(img_urls)
        reading_minutes = max(2, round(len(words) / 180))
        excerpt = extract_excerpt(body_clean)

        # Dedup 1: content fingerprint
        norm_body = re.sub(r"\s+", " ", body_clean[:2500].lower()).strip()
        c_hash = hashlib.sha256(norm_body.encode("utf-8")).hexdigest()[:24]
        title_ev_key = f"{re.sub(r'[^a-z0-9]+', '', title.lower())}::{re.sub(r'[^a-z0-9]+', '', ctf_event.lower())}"
        if c_hash in seen_content_hash or title_ev_key in seen_title_event:
            dup_skipped += 1
            continue
        seen_content_hash.add(c_hash)
        seen_title_event.add(title_ev_key)

        slug_base = re.sub(r"[^a-z0-9]+", "-", f"{cfg['team']}-{title}".lower()).strip("-")[:56]
        short_h = hashlib.sha1(f"{cfg['owner']}/{cfg['repo']}/{rel_path}".encode("utf-8")).hexdigest()[:8]
        rec_id = f"ctf-{slug_base}-{short_h}"
        shard_idx = zlib.crc32(rec_id.encode("utf-8")) % 20
        github_url = f"https://github.com/{cfg['owner']}/{cfg['repo']}/blob/{cfg['branch']}/" + "/".join(
            urllib.parse.quote(seg) for seg in rel_path.split("/")
        )

        tags = [category, cfg["team"], str(year), "CTF"]
        if code_count > 0:
            tags.append("Solver Script")

        shards[shard_idx][rec_id] = {
            "id": rec_id,
            "title": title,
            "ctfEvent": ctf_event,
            "team": cfg["team"],
            "category": category,
            "year": year,
            "date": date_str,
            "author": author,
            "url": github_url,
            "repo": f"{cfg['owner']}/{cfg['repo']}",
            "path": rel_path,
            "readingMinutes": reading_minutes,
            "codeCount": code_count,
            "imageCount": image_count,
            "coverImage": cover_image,
            "tags": tags,
            "markdown": body_clean,
        }

        vault_rows.append({
            "id": rec_id,
            "source": "ctf",
            "sourceLabel": "CTF Competition",
            "category": category,
            "title": title,
            "program": ctf_event,
            "authors": author,
            "bounty": "",
            "bountyNum": 0,
            "url": github_url,
            "date": date_str,
            "year": year,
            "upvotes": code_count * 10 + min(reading_minutes, 20) + (15 if image_count > 0 else 0),
            "tags": tags,
            "hasFullCtf": True,
            "ctfShard": shard_idx,
            "ctfEvent": ctf_event,
            "readingMinutes": reading_minutes,
            "codeCount": code_count,
            "imageCount": image_count,
            "coverImage": cover_image,
            "excerpt": excerpt,
        })

    CTF_SHARDS_DIR.mkdir(parents=True, exist_ok=True)
    for s_idx, s_map in shards.items():
        (CTF_SHARDS_DIR / f"shard-{s_idx}.json").write_text(
            json.dumps(s_map, ensure_ascii=False), encoding="utf-8"
        )

    vault_rows.sort(key=lambda r: (-int(r.get("year") or 0), -int(r.get("codeCount") or 0), r.get("title") or ""))
    CTF_OUT_INDEX.parent.mkdir(parents=True, exist_ok=True)
    CTF_OUT_INDEX.write_text(json.dumps(vault_rows, ensure_ascii=False), encoding="utf-8")

    print(
        f"[CTF Done] Saved {len(vault_rows)} unique CTF write-ups across 20 shards "
        f"(skipped {dup_skipped} dupes, {low_quality_skipped} short/stub files)."
    )


if __name__ == "__main__":
    scrape_all_ctf()
