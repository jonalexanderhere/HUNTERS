"""Scrape BugBountyDirectory.com/tools/* (55 tools) + curated essential offensive/CTF tools with CLI usage snippets."""
import json
import re
import urllib.parse
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
BBD_CACHE = ROOT / ".hexbrain_cache" / "bbd"
OUT_PATH = ROOT / "public" / "archive" / "tools.json"

CLI_SNIPPETS: dict[str, dict] = {
    "burp-suite": {
        "category": "Proxy",
        "installCmd": "Download installer dari https://portswigger.net/burp/releases",
        "usageExample": "Set browser proxy ke 127.0.0.1:8080 -> Intercept / Repeater / Intruder",
    },
    "caido": {
        "name": "Caido",
        "category": "Proxy",
        "tags": ["Proxy", "Web2", "Interception"],
        "officialUrl": "https://caido.io/",
        "description": "Lightweight modern web security auditing proxy written in Rust, alternative cepat untuk Burp Suite dengan workflow HTTPQL & Automate.",
        "installCmd": "Download binary / desktop app dari https://caido.io/download",
        "usageExample": "caido-cli --listen 127.0.0.1:8080",
    },
    "nuclei": {
        "name": "Nuclei",
        "category": "Scanner",
        "tags": ["Scanner", "CVE", "Templates", "Automation"],
        "officialUrl": "https://github.com/projectdiscovery/nuclei",
        "description": "Fast, customizable YAML-template vulnerability scanner untuk CVE, misconfig, exposed panels, takeover, dan secret detection.",
        "installCmd": "go install -v github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest",
        "usageExample": "nuclei -l live-urls.txt -t cves/ -severity critical,high -rl 50",
    },
    "subfinder": {
        "category": "Recon",
        "installCmd": "go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest",
        "usageExample": "subfinder -d target.com -all -silent -o subs.txt",
    },
    "httpx": {
        "name": "httpx",
        "category": "Recon",
        "tags": ["Recon", "Probing", "HTTP"],
        "officialUrl": "https://github.com/projectdiscovery/httpx",
        "description": "Multi-purpose HTTP toolkit cepat untuk probing live hosts, title, status code, tech stack, TLS/CDN, dan response hash.",
        "installCmd": "go install -v github.com/projectdiscovery/httpx/cmd/httpx@latest",
        "usageExample": "cat subs.txt | httpx -sc -title -td -cl -silent -o live.txt",
    },
    "katana": {
        "name": "Katana",
        "category": "Recon",
        "tags": ["Recon", "Crawler", "JavaScript"],
        "officialUrl": "https://github.com/projectdiscovery/katana",
        "description": "Next-generation crawling & spidering framework dengan dukungan headless browser JS rendering untuk mengekstrak endpoint tersembunyi.",
        "installCmd": "go install github.com/projectdiscovery/katana/cmd/katana@latest",
        "usageExample": "katana -u https://target.com -jc -kf all -d 3 -o endpoints.txt",
    },
    "ffuf": {
        "name": "ffuf",
        "category": "Fuzzing",
        "tags": ["Fuzzing", "Directory", "VHost", "Parameters"],
        "officialUrl": "https://github.com/ffuf/ffuf",
        "description": "Fast web fuzzer ditulis dengan Go untuk directory brute-forcing, vhost discovery, parameter fuzzing, dan API endpoint enumeration.",
        "installCmd": "go install github.com/ffuf/ffuf/v2@latest",
        "usageExample": "ffuf -u https://target.com/FUZZ -w wordlist.txt -mc 200,204,301,302,403 -ac",
    },
    "feroxbuster": {
        "name": "Feroxbuster",
        "category": "Fuzzing",
        "tags": ["Fuzzing", "Recursive", "Rust"],
        "officialUrl": "https://github.com/epi052/feroxbuster",
        "description": "Recursive content discovery tool super cepat berbasis Rust dengan auto-filtering wildcard dan dukungan ekstraksi link.",
        "installCmd": "cargo install feroxbuster",
        "usageExample": "feroxbuster -u https://target.com -w common.txt -x php,js,json --auto-tune",
    },
    "amass": {
        "category": "Recon",
        "installCmd": "go install -v github.com/owasp-amass/amass/v4/...@master",
        "usageExample": "amass enum -passive -d target.com -o amass_subs.txt",
    },
    "assetfinder": {
        "category": "Recon",
        "installCmd": "go install github.com/tomnomnom/assetfinder@latest",
        "usageExample": "assetfinder --subs-only target.com | sort -u",
    },
    "sublist3r": {
        "category": "Recon",
        "installCmd": "git clone https://github.com/aboul3la/Sublist3r.git && pip install -r requirements.txt",
        "usageExample": "python3 sublist3r.py -d target.com -o subs.txt",
    },
    "nmap": {
        "category": "Network",
        "installCmd": "apt install nmap  # atau winget install Insecure.Nmap",
        "usageExample": "nmap -sC -sV -Pn -T4 --top-ports 1000 target.com -oA scan",
    },
    "metasploit": {
        "category": "Exploit",
        "installCmd": "curl https://raw.githubusercontent.com/rapid7/metasploit-omnibus/master/config/templates/metasploit-framework-wrappers/msfupdate.erb > msfinstall",
        "usageExample": "msfconsole -q -x 'search cve:2024; exit'",
    },
    "sqlmap": {
        "category": "Exploit",
        "installCmd": "pip install sqlmap  # atau apt install sqlmap",
        "usageExample": "sqlmap -r request.txt --batch --level=3 --risk=2 --dbs",
    },
    "dalfox": {
        "name": "Dalfox",
        "category": "Scanner",
        "tags": ["XSS", "Scanner", "Parameter"],
        "officialUrl": "https://github.com/hahwul/dalfox",
        "description": "Parameter analysis dan XSS scanner cepat dengan dukungan DOM verification, blind XSS callback, dan custom payload.",
        "installCmd": "go install github.com/hahwul/dalfox/v2@latest",
        "usageExample": "cat params.txt | dalfox pipe --silence --skip-bav -o xss_hits.txt",
    },
    "gau": {
        "name": "gau (GetAllURLs)",
        "category": "Recon",
        "tags": ["Recon", "Archive", "Wayback"],
        "officialUrl": "https://github.com/lc/gau",
        "description": "Mengambil seluruh URL historis domain dari AlienVault OTX, Wayback Machine, Common Crawl, dan URLScan.",
        "installCmd": "go install github.com/lc/gau/v2/cmd/gau@latest",
        "usageExample": "gau target.com --blacklist png,jpg,gif,css,woff | sort -u > urls.txt",
    },
    "waybackurls": {
        "name": "waybackurls",
        "category": "Recon",
        "tags": ["Recon", "Wayback", "OSINT"],
        "officialUrl": "https://github.com/tomnomnom/waybackurls",
        "description": "Utility ringkas karya tomnomnom untuk mengekstrak seluruh endpoint arsip Wayback Machine dari daftar domain.",
        "installCmd": "go install github.com/tomnomnom/waybackurls@latest",
        "usageExample": "echo target.com | waybackurls | grep -E '\\.js|api|admin'",
    },
    "arjun": {
        "name": "Arjun",
        "category": "Fuzzing",
        "tags": ["Parameters", "HTTP", "API"],
        "officialUrl": "https://github.com/s0md3v/Arjun",
        "description": "HTTP parameter discovery suite untuk menemukan query, JSON, dan form parameters tersembunyi di endpoint API.",
        "installCmd": "pip install arjun",
        "usageExample": "arjun -u https://api.target.com/v1/user -m GET,POST",
    },
    "interactsh": {
        "name": "Interactsh",
        "category": "Exploit",
        "tags": ["OOB", "SSRF", "Blind-XSS", "DNS"],
        "officialUrl": "https://github.com/projectdiscovery/interactsh",
        "description": "Out-of-band (OOB) interaction gathering server & client open-source untuk mendeteksi Blind SSRF, XXE, RCE, dan SQLi via DNS/HTTP/SMTP.",
        "installCmd": "go install -v github.com/projectdiscovery/interactsh/cmd/interactsh-client@latest",
        "usageExample": "interactsh-client -v",
    },
    "trufflehog": {
        "name": "TruffleHog",
        "category": "Scanner",
        "tags": ["Secrets", "Git", "Leak"],
        "officialUrl": "https://github.com/trufflesecurity/trufflehog",
        "description": "Secret scanner dengan verifikasi live credential otomatis di repository Git, S3 buckets, Docker images, dan filesystem.",
        "installCmd": "brew install trufflehog  # atau docker run trufflesecurity/trufflehog",
        "usageExample": "trufflehog git https://github.com/org/repo --only-verified",
    },
    "ghidra": {
        "name": "Ghidra",
        "category": "Mobile/Reverse",
        "tags": ["Reverse", "Decompiler", "CTF", "Binary"],
        "officialUrl": "https://ghidra-sre.org/",
        "description": "Software Reverse Engineering (SRE) suite open-source buatan NSA lengkap dengan decompiler C multi-arsitektur untuk riset binary & CTF.",
        "installCmd": "Download rilis resmi JDK + Ghidra dari https://github.com/NationalSecurityAgency/ghidra/releases",
        "usageExample": "./ghidraRun  # atau analyzeHeadless untuk batch decompile",
    },
    "pwntools": {
        "name": "Pwntools",
        "category": "Exploit",
        "tags": ["CTF", "Pwn", "ROP", "Binary"],
        "officialUrl": "https://github.com/Gallopsled/pwntools",
        "description": "Framework eksploitasi Python standar industri untuk lomba CTF Pwn, pengembangan shellcode, ROP chain otomatis, dan ELF/GDB scripting.",
        "installCmd": "pip install pwntools",
        "usageExample": "python3 -c 'from pwn import *; p = remote(\"ctf.host\", 1337); p.interactive()'",
    },
    "cyberchef": {
        "name": "CyberChef",
        "category": "Misc",
        "tags": ["Crypto", "Encoding", "Forensics", "CTF"],
        "officialUrl": "https://gchq.github.io/CyberChef/",
        "description": "The Cyber Swiss Army Knife dari GCHQ untuk decoding, kriptografi, kompresi, parsing JWT/protobuf, dan analisis forensik langsung di browser.",
        "installCmd": "Akses langsung di https://gchq.github.io/CyberChef/ atau self-host Docker",
        "usageExample": "Drag-and-drop recipe: From Base64 -> Gunzip -> JWT Decode",
    },
    "frida": {
        "name": "Frida",
        "category": "Mobile/Reverse",
        "tags": ["Mobile", "Android", "iOS", "Hooking"],
        "officialUrl": "https://frida.re/",
        "description": "Dynamic instrumentation toolkit untuk menyuntikkan JavaScript ke proses native/Android/iOS, SSL pinning bypass, dan root detection bypass.",
        "installCmd": "pip install frida-tools",
        "usageExample": "frida -U -f com.target.app -l ssl-pinning-bypass.js",
    },
    "jadx": {
        "name": "JADX",
        "category": "Mobile/Reverse",
        "tags": ["Android", "APK", "Decompiler"],
        "officialUrl": "https://github.com/skylot/jadx",
        "description": "Dex to Java decompiler dengan GUI & CLI untuk menganalisis source code APK Android, mencari hardcoded API key, dan exported components.",
        "installCmd": "brew install jadx  # atau download rilis GitHub skylot/jadx",
        "usageExample": "jadx -d out_src/ target.apk",
    },
    "slither": {
        "name": "Slither",
        "category": "Web3",
        "tags": ["Web3", "Solidity", "Smart Contract", "Audit"],
        "officialUrl": "https://github.com/crytic/slither",
        "description": "Static analysis framework untuk Smart Contract Solidity buatan Trail of Bits guna mendeteksi reentrancy, access control, dan accounting bugs.",
        "installCmd": "pip install slither-analyzer",
        "usageExample": "slither . --detect reentrancy-eth,arbitrary-send-eth",
    },
    "foundry": {
        "name": "Foundry (Forge & Cast)",
        "category": "Web3",
        "tags": ["Web3", "Smart Contract", "PoC", "EVM"],
        "officialUrl": "https://book.getfoundry.sh/",
        "description": "Toolchain pengembangan & pengujian Smart Contract berbasis Rust super cepat untuk menulis PoC eksploitasi DeFi dengan mainnet forking.",
        "installCmd": "curl -L https://foundry.paradigm.xyz | bash && foundryup",
        "usageExample": "forge test --fork-url $ETH_RPC_URL -vvvv --match-test testExploit",
    },
    "seclists": {
        "name": "SecLists",
        "category": "Fuzzing",
        "tags": ["Wordlists", "Payloads", "Fuzzing"],
        "officialUrl": "https://github.com/danielmiessler/SecLists",
        "description": "Koleksi wordlist terlengkap untuk security tester: username, password, URL discovery, subdomain, fuzzing payload, dan sensitive data patterns.",
        "installCmd": "git clone --depth 1 https://github.com/danielmiessler/SecLists.git",
        "usageExample": "ffuf -u https://target.com/FUZZ -w SecLists/Discovery/Web-Content/raft-medium-directories.txt",
    },
}


def _fetch_cached(url: str, cache_name: str) -> str:
    BBD_CACHE.mkdir(parents=True, exist_ok=True)
    fpath = BBD_CACHE / cache_name
    if fpath.exists() and fpath.stat().st_size > 40:
        return fpath.read_text(encoding="utf-8")
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "text/html,application/xml,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            txt = resp.read().decode("utf-8", errors="replace")
            if txt:
                fpath.write_text(txt, encoding="utf-8")
            return txt
    except Exception:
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


def _infer_category(slug: str, text: str) -> str:
    if slug in CLI_SNIPPETS and CLI_SNIPPETS[slug].get("category"):
        return CLI_SNIPPETS[slug]["category"]
    low = f"{slug} {text}".lower()
    if any(k in low for k in ("proxy", "burp", "zap", "mitm", "caido", "intercept")):
        return "Proxy"
    if any(k in low for k in ("fuzz", "ffuf", "dirb", "gobuster", "wfuzz", "wordlist", "ferox")):
        return "Fuzzing"
    if any(k in low for k in ("subdomain", "recon", "amass", "subfinder", "shodan", "censys", "fofa", "zoomeye", "osint", "reconnaissance", "asset")):
        return "Recon"
    if any(k in low for k in ("nmap", "masscan", "wireshark", "tcpdump", "network", "port scan")):
        return "Network"
    if any(k in low for k in ("exploit", "metasploit", "sqlmap", "hydra", "hashcat", "john", "payload", "rce", "injection", "crack")):
        return "Exploit"
    if any(k in low for k in ("mobile", "apk", "android", "ios", "reverse", "ghidra", "radare", "frida", "jadx")):
        return "Mobile/Reverse"
    if any(k in low for k in ("scanner", "nuclei", "nikto", "wpscan", "nessus", "openvas", "vulnerability scan", "detect")):
        return "Scanner"
    return "Misc"


def _parse_bbd_tool(slug: str, html: str) -> dict | None:
    if not html:
        return None
    soup = BeautifulSoup(html, "html.parser")
    main = soup.find("main") or soup.body
    if not main:
        return None

    h1 = main.find("h1")
    name = h1.get_text(" ", strip=True) if h1 else slug.replace("-", " ").title()
    if not name or name.lower() == "page not found":
        return None

    for t in main.find_all(["script", "style", "nav"]):
        t.decompose()

    official_url = ""
    for a in main.find_all("a", href=True):
        href = a["href"]
        atxt = a.get_text(" ", strip=True).lower()
        if href.startswith("http") and "bugbountydirectory.com" not in href:
            if "visit" in atxt or not official_url:
                official_url = _clean_ref_url(href)
                if "visit" in atxt:
                    break

    image_url = ""
    for img in main.find_all("img"):
        src = (img.get("src") or img.get("data-src") or "").strip()
        if not src or src.startswith("data:"):
            continue
        if "cloudinary.com" in src or src.startswith("http"):
            image_url = src
            break
        if src.startswith("/_next/static/media/") and slug.replace("-", "") in src.lower().replace("-", ""):
            image_url = "https://www.bugbountydirectory.com" + src
            break

    lines = [ln.strip() for ln in main.get_text("\n", strip=True).splitlines() if ln.strip()]
    clean_lines: list[str] = []
    for ln in lines:
        if ln in {"Bug Bounty Directory", "Programs", "Tools", "Blogs", "Advertise", "Open main menu", "Visit"}:
            continue
        if ln.startswith("Your Brand Here") or ln.startswith("Related Tools"):
            break
        clean_lines.append(ln)

    desc_parts: list[str] = []
    for ln in clean_lines:
        if ln == name or ln.lower() == f"visit {name.lower()}":
            continue
        if len(ln) > 35 and "Please visit the official" not in ln:
            desc_parts.append(ln)
        if sum(len(x) for x in desc_parts) >= 340:
            break
    description = " ".join(desc_parts)[:420] or f"Security & penetration testing tool: {name}."

    category = _infer_category(slug, f"{name} {description}")
    extra = CLI_SNIPPETS.get(slug, {})
    tags = [category, "BugBountyDirectory"]
    for kw in ("Recon", "Scanner", "Exploit", "Proxy", "OSINT", "Web2", "Network"):
        if kw.lower() in description.lower() and kw not in tags:
            tags.append(kw)

    return {
        "id": f"tool-{slug}",
        "slug": slug,
        "name": name,
        "category": category,
        "tags": tags[:5],
        "description": description,
        "officialUrl": official_url or f"https://www.bugbountydirectory.com/tools/{slug}",
        "directoryUrl": f"https://www.bugbountydirectory.com/tools/{slug}",
        "imageUrl": image_url,
        "installCmd": extra.get("installCmd", ""),
        "usageExample": extra.get("usageExample", ""),
        "source": "BugBountyDirectory",
    }


def main():
    sm_path = BBD_CACHE / "sitemap.xml"
    sm = sm_path.read_text(encoding="utf-8") if sm_path.exists() else _fetch_cached("https://www.bugbountydirectory.com/sitemap.xml", "sitemap.xml")
    tool_urls = sorted(
        set(re.findall(r"<loc>(https://www\.bugbountydirectory\.com/tools/[^<]+)</loc>", sm))
    )
    print(f"[Tools] Found {len(tool_urls)} tools in bugbountydirectory.com sitemap.")

    by_slug: dict[str, dict] = {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {}
        for u in tool_urls:
            slug = u.rstrip("/").split("/")[-1]
            futs[pool.submit(_fetch_cached, u, f"tool_{slug}.html")] = slug
        for fut in as_completed(futs):
            slug = futs[fut]
            parsed = _parse_bbd_tool(slug, fut.result())
            if parsed:
                by_slug[slug] = parsed

    # Merge curated essential tools not already in BBD
    curated_added = 0
    for slug, info in CLI_SNIPPETS.items():
        if slug not in by_slug and info.get("name") and info.get("description"):
            by_slug[slug] = {
                "id": f"tool-{slug}",
                "slug": slug,
                "name": info["name"],
                "category": info["category"],
                "tags": info.get("tags") or [info["category"]],
                "description": info["description"],
                "officialUrl": info.get("officialUrl", ""),
                "directoryUrl": "",
                "imageUrl": "",
                "installCmd": info.get("installCmd", ""),
                "usageExample": info.get("usageExample", ""),
                "source": "Curated Arsenal",
            }
            curated_added += 1

    tools_list = sorted(
        by_slug.values(),
        key=lambda t: (0 if t.get("usageExample") else 1, 0 if t.get("imageUrl") else 1, t["name"].lower()),
    )
    cat_counts = Counter(t["category"] for t in tools_list)
    categories = [{"name": k, "count": v} for k, v in cat_counts.most_common()]

    bundle = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "totalTools": len(tools_list),
        "categories": categories,
        "tools": tools_list,
    }
    OUT_PATH.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[Tools Done] Saved {len(tools_list)} unique security tools (BBD={len(tools_list) - curated_added}, Curated={curated_added}).")


if __name__ == "__main__":
    main()
