"""Build a comprehensive 2,000+ Security, Bug Bounty, Pentest, OSINT & CTF Tools directory from BugBountyDirectory + 7 Awesome open-source lists + Curated CLI Arsenal."""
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
TOOLS_CACHE = ROOT / ".hexbrain_cache" / "awesome_tools"
OUT_PATH = ROOT / "public" / "archive" / "tools.json"

AWESOME_LISTS = [
    ("Awesome-BugBounty", "https://raw.githubusercontent.com/vavkamil/awesome-bugbounty-tools/master/README.md", "Web & Bug Bounty"),
    ("Awesome-Pentest", "https://raw.githubusercontent.com/enaqx/awesome-pentest/master/README.md", "Exploitation & Red Team"),
    ("Awesome-CTF", "https://raw.githubusercontent.com/apsdehal/awesome-ctf/master/README.md", "Reverse & Binary (CTF)"),
    ("Awesome-OSINT", "https://raw.githubusercontent.com/jivoi/awesome-osint/master/README.md", "Recon & OSINT"),
    ("Awesome-Web-Security", "https://raw.githubusercontent.com/qazbnm456/awesome-web-security/master/README.md", "Web & Bug Bounty"),
    ("Awesome-Malware", "https://raw.githubusercontent.com/rshipp/awesome-malware-analysis/main/README.md", "Forensics & Malware"),
    ("Awesome-Security", "https://raw.githubusercontent.com/sbilly/awesome-security/master/README.md", "Defense & Resources"),
    ("Awesome-Red-Teaming", "https://raw.githubusercontent.com/yeyintminthuhtut/Awesome-Red-Teaming/master/README.md", "Exploitation & Red Team"),
    ("Awesome-Threat-Intel", "https://raw.githubusercontent.com/hslatman/awesome-threat-intelligence/main/README.md", "Recon & OSINT"),
    ("Awesome-Blueteam", "https://raw.githubusercontent.com/fabacab/awesome-cybersecurity-blueteam/main/README.md", "Defense & Resources"),
    ("Awesome-Wifi-Arsenal", "https://raw.githubusercontent.com/0x90/wifi-arsenal/master/README.md", "Network & Wireless"),
    ("Awesome-Pcap-Tools", "https://raw.githubusercontent.com/caesar0301/awesome-pcaptools/master/README.md", "Network & Wireless"),
    ("Awesome-Hacking-Res", "https://raw.githubusercontent.com/vitalysim/Awesome-Hacking-Resources/master/README.md", "Exploitation & Red Team"),
    ("Awesome-Hacking", "https://raw.githubusercontent.com/carpedm20/awesome-hacking/master/README.md", "Exploitation & Red Team"),
    ("Awesome-SOC", "https://raw.githubusercontent.com/cyb3rxp/awesome-soc/main/README.md", "Defense & Resources"),
    ("Awesome-ICS-Security", "https://raw.githubusercontent.com/hslatman/awesome-industrial-control-system-security/main/README.md", "Mobile & IoT"),
    ("Awesome-AppSec", "https://raw.githubusercontent.com/paragonie/awesome-appsec/master/README.md", "Web & Bug Bounty"),
    ("Awesome-Android-Sec", "https://raw.githubusercontent.com/ashishb/android-security-awesome/master/README.md", "Mobile & IoT"),
    ("Awesome-Cloud-Sec", "https://raw.githubusercontent.com/4ndersonLin/awesome-cloud-security/master/README.md", "Cloud & DevSecOps"),
    ("Awesome-Incident-Response", "https://raw.githubusercontent.com/meirwah/awesome-incident-response/master/README.md", "Forensics & Malware"),
    ("Awesome-Forensics", "https://raw.githubusercontent.com/cugu/awesome-forensics/master/README.md", "Forensics & Malware"),
    ("Awesome-Threat-Detection", "https://raw.githubusercontent.com/0x4D31/awesome-threat-detection/master/README.md", "Defense & Resources"),
    ("Awesome-AI-Security", "https://raw.githubusercontent.com/ottosulin/awesome-ai-security/main/README.md", "AI & LLM Security"),
    ("Awesome-Reverse-Eng", "https://raw.githubusercontent.com/wtsxDev/reverse-engineering/master/README.md", "Reverse & Binary (CTF)"),
    ("Awesome-IoT-Hacks", "https://raw.githubusercontent.com/nebgnahz/awesome-iot-hacks/master/README.md", "Mobile & IoT"),
    ("Awesome-Web3-Security", "https://raw.githubusercontent.com/Anugrahsr/Awesome-web3-Security/main/README.md", "Web3 & Smart Contracts"),
    ("Awesome-K8s-Security", "https://raw.githubusercontent.com/magnologan/awesome-k8s-security/master/README.md", "Cloud & DevSecOps"),
    ("Awesome-Social-Eng", "https://raw.githubusercontent.com/v2-dev/awesome-social-engineering/master/README.md", "Exploitation & Red Team"),
]

CLI_SNIPPETS: dict[str, dict] = {
    "burp-suite": {
        "category": "Proxy & Traffic",
        "installCmd": "Download installer dari https://portswigger.net/burp/releases",
        "usageExample": "Set browser proxy ke 127.0.0.1:8080 -> Intercept / Repeater / Intruder",
    },
    "caido": {
        "name": "Caido",
        "category": "Proxy & Traffic",
        "tags": ["Proxy", "Web2", "Interception"],
        "officialUrl": "https://caido.io/",
        "description": "Lightweight modern web security auditing proxy written in Rust, alternatif cepat untuk Burp Suite dengan HTTPQL & Automate.",
        "installCmd": "Download binary / desktop app dari https://caido.io/download",
        "usageExample": "caido-cli --listen 127.0.0.1:8080",
    },
    "nuclei": {
        "name": "Nuclei",
        "category": "Vulnerability Scanner",
        "tags": ["Scanner", "CVE", "Templates", "Automation"],
        "officialUrl": "https://github.com/projectdiscovery/nuclei",
        "description": "Fast, customizable YAML-template vulnerability scanner untuk CVE, misconfig, exposed panels, takeover, dan secret detection.",
        "installCmd": "go install -v github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest",
        "usageExample": "nuclei -l live-urls.txt -t cves/ -severity critical,high -rl 50",
    },
    "subfinder": {
        "category": "Recon & OSINT",
        "installCmd": "go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest",
        "usageExample": "subfinder -d target.com -all -silent -o subs.txt",
    },
    "httpx": {
        "name": "httpx",
        "category": "Recon & OSINT",
        "tags": ["Recon", "Probing", "HTTP"],
        "officialUrl": "https://github.com/projectdiscovery/httpx",
        "description": "Multi-purpose HTTP toolkit cepat untuk probing live hosts, title, status code, tech stack, TLS/CDN, dan response hash.",
        "installCmd": "go install -v github.com/projectdiscovery/httpx/cmd/httpx@latest",
        "usageExample": "cat subs.txt | httpx -sc -title -td -cl -silent -o live.txt",
    },
    "katana": {
        "name": "Katana",
        "category": "Recon & OSINT",
        "tags": ["Recon", "Crawler", "JavaScript"],
        "officialUrl": "https://github.com/projectdiscovery/katana",
        "description": "Next-generation crawling & spidering framework dengan dukungan headless browser JS rendering untuk mengekstrak endpoint tersembunyi.",
        "installCmd": "go install github.com/projectdiscovery/katana/cmd/katana@latest",
        "usageExample": "katana -u https://target.com -jc -kf all -d 3 -o endpoints.txt",
    },
    "ffuf": {
        "name": "ffuf",
        "category": "Fuzzing & Wordlists",
        "tags": ["Fuzzing", "Directory", "VHost", "Parameters"],
        "officialUrl": "https://github.com/ffuf/ffuf",
        "description": "Fast web fuzzer ditulis dengan Go untuk directory brute-forcing, vhost discovery, parameter fuzzing, dan API endpoint enumeration.",
        "installCmd": "go install github.com/ffuf/ffuf/v2@latest",
        "usageExample": "ffuf -u https://target.com/FUZZ -w wordlist.txt -mc 200,204,301,302,403 -ac",
    },
    "feroxbuster": {
        "name": "Feroxbuster",
        "category": "Fuzzing & Wordlists",
        "tags": ["Fuzzing", "Recursive", "Rust"],
        "officialUrl": "https://github.com/epi052/feroxbuster",
        "description": "Recursive content discovery tool super cepat berbasis Rust dengan auto-filtering wildcard dan dukungan ekstraksi link.",
        "installCmd": "cargo install feroxbuster",
        "usageExample": "feroxbuster -u https://target.com -w common.txt -x php,js,json --auto-tune",
    },
    "gobuster": {
        "category": "Fuzzing & Wordlists",
        "installCmd": "go install github.com/OJ/gobuster/v3@latest",
        "usageExample": "gobuster dir -u https://target.com -w common.txt -t 40",
    },
    "amass": {
        "category": "Recon & OSINT",
        "installCmd": "go install -v github.com/owasp-amass/amass/v4/...@master",
        "usageExample": "amass enum -passive -d target.com -o amass_subs.txt",
    },
    "assetfinder": {
        "category": "Recon & OSINT",
        "installCmd": "go install github.com/tomnomnom/assetfinder@latest",
        "usageExample": "assetfinder --subs-only target.com | sort -u",
    },
    "sublist3r": {
        "category": "Recon & OSINT",
        "installCmd": "git clone https://github.com/aboul3la/Sublist3r.git && pip install -r requirements.txt",
        "usageExample": "python3 sublist3r.py -d target.com -o subs.txt",
    },
    "nmap": {
        "category": "Network & Wireless",
        "installCmd": "apt install nmap  # atau winget install Insecure.Nmap",
        "usageExample": "nmap -sC -sV -Pn -T4 --top-ports 1000 target.com -oA scan",
    },
    "masscan": {
        "category": "Network & Wireless",
        "installCmd": "apt install masscan",
        "usageExample": "masscan 10.0.0.0/8 -p80,443,8080 --rate=10000",
    },
    "wireshark": {
        "category": "Network & Wireless",
        "installCmd": "apt install wireshark  # atau download https://www.wireshark.org",
        "usageExample": "tshark -r capture.pcap -Y 'http.request or tls.handshake'",
    },
    "metasploit": {
        "category": "Exploitation & Red Team",
        "installCmd": "curl https://raw.githubusercontent.com/rapid7/metasploit-omnibus/master/config/templates/metasploit-framework-wrappers/msfupdate.erb > msfinstall",
        "usageExample": "msfconsole -q -x 'search cve:2024; exit'",
    },
    "sqlmap": {
        "category": "Exploitation & Red Team",
        "installCmd": "pip install sqlmap  # atau apt install sqlmap",
        "usageExample": "sqlmap -r request.txt --batch --level=3 --risk=2 --dbs",
    },
    "hydra": {
        "category": "Exploitation & Red Team",
        "installCmd": "apt install hydra",
        "usageExample": "hydra -L users.txt -P rockyou.txt ssh://target.com -t 4",
    },
    "hashcat": {
        "category": "Exploitation & Red Team",
        "installCmd": "apt install hashcat",
        "usageExample": "hashcat -m 0 -a 0 hashes.txt rockyou.txt",
    },
    "john": {
        "category": "Exploitation & Red Team",
        "installCmd": "apt install john",
        "usageExample": "john --wordlist=rockyou.txt hashes.txt",
    },
    "dalfox": {
        "name": "Dalfox",
        "category": "Vulnerability Scanner",
        "tags": ["XSS", "Scanner", "Parameter"],
        "officialUrl": "https://github.com/hahwul/dalfox",
        "description": "Parameter analysis dan XSS scanner cepat dengan dukungan DOM verification, blind XSS callback, dan custom payload.",
        "installCmd": "go install github.com/hahwul/dalfox/v2@latest",
        "usageExample": "cat params.txt | dalfox pipe --silence --skip-bav -o xss_hits.txt",
    },
    "nikto": {
        "category": "Vulnerability Scanner",
        "installCmd": "apt install nikto",
        "usageExample": "nikto -h https://target.com -Tuning x 6",
    },
    "wpscan": {
        "category": "Vulnerability Scanner",
        "installCmd": "gem install wpscan",
        "usageExample": "wpscan --url https://target.com --enumerate vp,vt,u",
    },
    "gau": {
        "name": "gau (GetAllURLs)",
        "category": "Recon & OSINT",
        "tags": ["Recon", "Archive", "Wayback"],
        "officialUrl": "https://github.com/lc/gau",
        "description": "Mengambil seluruh URL historis domain dari AlienVault OTX, Wayback Machine, Common Crawl, dan URLScan.",
        "installCmd": "go install github.com/lc/gau/v2/cmd/gau@latest",
        "usageExample": "gau target.com --blacklist png,jpg,gif,css,woff | sort -u > urls.txt",
    },
    "waybackurls": {
        "name": "waybackurls",
        "category": "Recon & OSINT",
        "tags": ["Recon", "Wayback", "OSINT"],
        "officialUrl": "https://github.com/tomnomnom/waybackurls",
        "description": "Utility ringkas karya tomnomnom untuk mengekstrak seluruh endpoint arsip Wayback Machine dari daftar domain.",
        "installCmd": "go install github.com/tomnomnom/waybackurls@latest",
        "usageExample": "echo target.com | waybackurls | grep -E '\\.js|api|admin'",
    },
    "arjun": {
        "name": "Arjun",
        "category": "Fuzzing & Wordlists",
        "tags": ["Parameters", "HTTP", "API"],
        "officialUrl": "https://github.com/s0md3v/Arjun",
        "description": "HTTP parameter discovery suite untuk menemukan query, JSON, dan form parameters tersembunyi di endpoint API.",
        "installCmd": "pip install arjun",
        "usageExample": "arjun -u https://api.target.com/v1/user -m GET,POST",
    },
    "interactsh": {
        "name": "Interactsh",
        "category": "Exploitation & Red Team",
        "tags": ["OOB", "SSRF", "Blind-XSS", "DNS"],
        "officialUrl": "https://github.com/projectdiscovery/interactsh",
        "description": "Out-of-band (OOB) interaction gathering server & client open-source untuk mendeteksi Blind SSRF, XXE, RCE, dan SQLi via DNS/HTTP/SMTP.",
        "installCmd": "go install -v github.com/projectdiscovery/interactsh/cmd/interactsh-client@latest",
        "usageExample": "interactsh-client -v",
    },
    "trufflehog": {
        "name": "TruffleHog",
        "category": "Vulnerability Scanner",
        "tags": ["Secrets", "Git", "Leak"],
        "officialUrl": "https://github.com/trufflesecurity/trufflehog",
        "description": "Secret scanner dengan verifikasi live credential otomatis di repository Git, S3 buckets, Docker images, dan filesystem.",
        "installCmd": "brew install trufflehog  # atau docker run trufflesecurity/trufflehog",
        "usageExample": "trufflehog git https://github.com/org/repo --only-verified",
    },
    "gitleaks": {
        "category": "Vulnerability Scanner",
        "installCmd": "brew install gitleaks",
        "usageExample": "gitleaks detect --source . -v",
    },
    "ghidra": {
        "name": "Ghidra",
        "category": "Reverse & Binary (CTF)",
        "tags": ["Reverse", "Decompiler", "CTF", "Binary"],
        "officialUrl": "https://ghidra-sre.org/",
        "description": "Software Reverse Engineering (SRE) suite open-source buatan NSA lengkap dengan decompiler C multi-arsitektur untuk riset binary & CTF.",
        "installCmd": "Download rilis resmi JDK + Ghidra dari https://github.com/NationalSecurityAgency/ghidra/releases",
        "usageExample": "./ghidraRun  # atau analyzeHeadless untuk batch decompile",
    },
    "radare2": {
        "category": "Reverse & Binary (CTF)",
        "installCmd": "git clone https://github.com/radareorg/radare2 && radare2/sys/install.sh",
        "usageExample": "r2 -AAA ./binary  # -> afl; pdf @main",
    },
    "pwntools": {
        "name": "Pwntools",
        "category": "Reverse & Binary (CTF)",
        "tags": ["CTF", "Pwn", "ROP", "Binary"],
        "officialUrl": "https://github.com/Gallopsled/pwntools",
        "description": "Framework eksploitasi Python standar industri untuk lomba CTF Pwn, pengembangan shellcode, ROP chain otomatis, dan ELF/GDB scripting.",
        "installCmd": "pip install pwntools",
        "usageExample": "python3 -c 'from pwn import *; p = remote(\"ctf.host\", 1337); p.interactive()'",
    },
    "cyberchef": {
        "name": "CyberChef",
        "category": "Crypto & Web3",
        "tags": ["Crypto", "Encoding", "Forensics", "CTF"],
        "officialUrl": "https://gchq.github.io/CyberChef/",
        "description": "The Cyber Swiss Army Knife dari GCHQ untuk decoding, kriptografi, kompresi, parsing JWT/protobuf, dan analisis forensik langsung di browser.",
        "installCmd": "Akses langsung di https://gchq.github.io/CyberChef/ atau self-host Docker",
        "usageExample": "Drag-and-drop recipe: From Base64 -> Gunzip -> JWT Decode",
    },
    "binwalk": {
        "category": "Forensics & Malware",
        "installCmd": "apt install binwalk",
        "usageExample": "binwalk -e firmware.bin",
    },
    "volatility": {
        "category": "Forensics & Malware",
        "installCmd": "pip install volatility3",
        "usageExample": "vol -f memory.raw windows.pslist",
    },
    "frida": {
        "name": "Frida",
        "category": "Mobile & IoT",
        "tags": ["Mobile", "Android", "iOS", "Hooking"],
        "officialUrl": "https://frida.re/",
        "description": "Dynamic instrumentation toolkit untuk menyuntikkan JavaScript ke proses native/Android/iOS, SSL pinning bypass, dan root detection bypass.",
        "installCmd": "pip install frida-tools",
        "usageExample": "frida -U -f com.target.app -l ssl-pinning-bypass.js",
    },
    "jadx": {
        "name": "JADX",
        "category": "Mobile & IoT",
        "tags": ["Android", "APK", "Decompiler"],
        "officialUrl": "https://github.com/skylot/jadx",
        "description": "Dex to Java decompiler dengan GUI & CLI untuk menganalisis source code APK Android, mencari hardcoded API key, dan exported components.",
        "installCmd": "brew install jadx  # atau download rilis GitHub skylot/jadx",
        "usageExample": "jadx -d out_src/ target.apk",
    },
    "slither": {
        "name": "Slither",
        "category": "Crypto & Web3",
        "tags": ["Web3", "Solidity", "Smart Contract", "Audit"],
        "officialUrl": "https://github.com/crytic/slither",
        "description": "Static analysis framework untuk Smart Contract Solidity buatan Trail of Bits guna mendeteksi reentrancy, access control, dan accounting bugs.",
        "installCmd": "pip install slither-analyzer",
        "usageExample": "slither . --detect reentrancy-eth,arbitrary-send-eth",
    },
    "foundry": {
        "name": "Foundry (Forge & Cast)",
        "category": "Crypto & Web3",
        "tags": ["Web3", "Smart Contract", "PoC", "EVM"],
        "officialUrl": "https://book.getfoundry.sh/",
        "description": "Toolchain pengembangan & pengujian Smart Contract berbasis Rust super cepat untuk menulis PoC eksploitasi DeFi dengan mainnet forking.",
        "installCmd": "curl -L https://foundry.paradigm.xyz | bash && foundryup",
        "usageExample": "forge test --fork-url $ETH_RPC_URL -vvvv --match-test testExploit",
    },
    "seclists": {
        "name": "SecLists",
        "category": "Fuzzing & Wordlists",
        "tags": ["Wordlists", "Payloads", "Fuzzing"],
        "officialUrl": "https://github.com/danielmiessler/SecLists",
        "description": "Koleksi wordlist terlengkap untuk security tester: username, password, URL discovery, subdomain, fuzzing payload, dan sensitive data patterns.",
        "installCmd": "git clone --depth 1 https://github.com/danielmiessler/SecLists.git",
        "usageExample": "ffuf -u https://target.com/FUZZ -w SecLists/Discovery/Web-Content/raft-medium-directories.txt",
    },
    "sherlock": {
        "category": "Recon & OSINT",
        "installCmd": "pipx install sherlock-project",
        "usageExample": "sherlock target_username --timeout 5",
    },
    "theharvester": {
        "category": "Recon & OSINT",
        "installCmd": "pip install theHarvester",
        "usageExample": "theHarvester -d target.com -b all",
    },
}

SKIP_DOMAINS = (
    "shields.io",
    "travis-ci.org",
    "creativecommons.org",
    "twitter.com",
    "x.com",
    "facebook.com",
    "linkedin.com",
    "reddit.com",
    "youtube.com",
    "youtu.be",
    "en.wikipedia.org",
    "amazon.com",
    "amzn.to",
    "oreilly.com",
    "nostarch.com",
    "packtpub.com",
)


def _fetch_cached(url: str, cache_dir: Path, cache_name: str) -> str:
    cache_dir.mkdir(parents=True, exist_ok=True)
    fpath = cache_dir / cache_name
    if fpath.exists() and fpath.stat().st_size > 40:
        return fpath.read_text(encoding="utf-8", errors="replace")
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "text/html,text/plain,application/xml,*/*",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=22) as resp:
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
        return url.strip()


def _canon_url(url: str) -> str:
    try:
        sp = urllib.parse.urlsplit(url.strip())
        host = sp.netloc.lower().lstrip("www.")
        path = re.sub(r"/+$", "", sp.path or "")
        return f"{host}{path}".lower()
    except Exception:
        return url.lower().rstrip("/")


def _slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s[:64] or "tool"


def _map_category(heading: str, slug: str, text: str, default_cat: str) -> str:
    if slug in CLI_SNIPPETS and CLI_SNIPPETS[slug].get("category"):
        return CLI_SNIPPETS[slug]["category"]
    hay = f"{heading} {slug} {text}".lower()
    if any(k in hay for k in ("proxy", "burp", "mitm", "caido", "intercept", "zap")):
        return "Proxy & Traffic"
    if any(k in hay for k in ("fuzz", "wordlist", "bruteforce", "brute-force", "dirbust", "gobuster", "ffuf", "ferox")):
        return "Fuzzing & Wordlists"
    if any(k in hay for k in ("osint", "recon", "subdomain", "dns", "whois", "dork", "shodan", "censys", "fofa", "geoloc", "search engine", "email", "username", "people", "domain", "ip address", "archive", "wayback")):
        return "Recon & OSINT"
    if any(k in hay for k in ("scanner", "nuclei", "nikto", "wpscan", "vuln", "cve", "sast", "dast", "secret", "trufflehog", "gitleaks", "cms", "fingerprint")):
        return "Vulnerability Scanner"
    if any(k in hay for k in ("reverse", "binary", "decompiler", "disassembl", "pwn", "rop", "ghidra", "radare", "ida", "gdb", "debug", "ctf", "shellcode")):
        return "Reverse & Binary (CTF)"
    if any(k in hay for k in ("forensic", "malware", "sandbox", "yara", "volatility", "memory", "pcap", "stego", "dfir", "incident", "threat intel", "honeypot")):
        return "Forensics & Malware"
    if any(k in hay for k in ("mobile", "android", "ios", "apk", "frida", "jadx", "iot", "hardware", "firmware", "rf", "bluetooth")):
        return "Mobile & IoT"
    if any(k in hay for k in ("cloud", "aws", "azure", "gcp", "kubernetes", "k8s", "docker", "container", "terraform", "ci/cd", "devsecops")):
        return "Cloud & DevSecOps"
    if any(k in hay for k in ("crypto", "cipher", "rsa", "hash", "web3", "solidity", "blockchain", "smart contract", "evm", "jwt", "tls", "ssl")):
        return "Crypto & Web3"
    if any(k in hay for k in ("network", "wireless", "wifi", "nmap", "masscan", "wireshark", "packet", "sniffer", "port scan", "active directory", "ldap", "smb", "kerberos")):
        return "Network & Wireless"
    if any(k in hay for k in ("xss", "sqli", "ssrf", "csrf", "cors", "graphql", "api", "web", "http", "bug bounty", "bounty", "js", "javascript", "cors")):
        return "Web & Bug Bounty"
    if any(k in hay for k in ("exploit", "red team", "c2", "command and control", "post-exploit", "metasploit", "payload", "phish", "social engineering", "lateral", "persistence", "evasion", "crack", "password")):
        return "Exploitation & Red Team"
    return default_cat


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
    clean_lines = []
    for ln in lines:
        if ln in {"Bug Bounty Directory", "Programs", "Tools", "Blogs", "Advertise", "Open main menu", "Visit"}:
            continue
        if ln.startswith("Your Brand Here") or ln.startswith("Related Tools"):
            break
        clean_lines.append(ln)

    desc_parts = []
    for ln in clean_lines:
        if ln == name or ln.lower() == f"visit {name.lower()}":
            continue
        if len(ln) > 35 and "Please visit the official" not in ln:
            desc_parts.append(ln)
        if sum(len(x) for x in desc_parts) >= 300:
            break
    description = " ".join(desc_parts)[:360] or f"Security & penetration testing tool: {name}."
    category = _map_category("", slug, f"{name} {description}", "Web & Bug Bounty")
    extra = CLI_SNIPPETS.get(slug, {})
    return {
        "id": f"tool-{slug}",
        "slug": slug,
        "name": name,
        "category": category,
        "tags": [category, "BugBountyDirectory"],
        "description": description,
        "officialUrl": official_url or f"https://www.bugbountydirectory.com/tools/{slug}",
        "directoryUrl": f"https://www.bugbountydirectory.com/tools/{slug}",
        "imageUrl": image_url,
        "installCmd": extra.get("installCmd", ""),
        "usageExample": extra.get("usageExample", ""),
        "source": "BugBountyDirectory",
    }


def _parse_awesome_markdown(source_name: str, md: str, default_cat: str) -> list[dict]:
    items: list[dict] = []
    current_heading = ""
    skip_section = False
    skip_headings = ("contents", "table of contents", "contributing", "license", "books", "podcasts", "conferences", "newsletters", "blogs", "youtube", "courses", "twitter", "communities", "credits", "acknowledgments")

    for raw_line in md.splitlines():
        line = raw_line.strip()
        m_h = re.match(r"^(#{1,4})\s+(.+)$", line)
        if m_h:
            h_clean = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", m_h.group(2))
            h_clean = re.sub(r"[`*_:#]", "", h_clean).strip()
            current_heading = h_clean
            skip_section = any(sh in h_clean.lower() for sh in skip_headings)
            continue

        if skip_section:
            continue

        m_item = re.match(r"^[-*+]\s+(?:\*\*|__|`)?\[([^\]]{2,90})\]\((https?://[^\)\s]+)\)(?:\*\*|__|`)?(.*)$", line)
        if m_item:
            raw_name = re.sub(r"[`*_]", "", m_item.group(1)).strip()
            raw_url = _clean_ref_url(m_item.group(2))
            rest = m_item.group(3).strip()
        else:
            m_html = re.search(r'<a[^>]+href=["\'](https?://[^"\']+)["\'][^>]*>([^<]{2,90})</a>(.*)', line, re.I)
            if not m_html or "img.shields.io" in m_html.group(1) or "badge" in m_html.group(1).lower():
                continue
            raw_url = _clean_ref_url(m_html.group(1))
            raw_name = re.sub(r"\s+", " ", m_html.group(2)).strip()
            rest = re.sub(r"<[^>]+>", " ", m_html.group(3)).strip()

        low_url = raw_url.lower()
        if any(bad in low_url for bad in SKIP_DOMAINS):
            continue
        if len(raw_name) < 2 or raw_name.lower() in {"here", "link", "website", "github", "docs", "demo"}:
            continue

        # Clean description after link (`- desc`, `: desc`, `— desc`)
        desc = re.sub(r"^[\s\-–—:|]+", "", rest).strip()
        desc = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", desc)
        desc = re.sub(r"!\[[^\]]*\]\([^\)]+\)", "", desc)
        desc = re.sub(r"[`*_]", "", desc)
        desc = re.sub(r"\s+", " ", desc).strip()[:280]
        if not desc:
            desc = f"{raw_name} — {current_heading or default_cat} tool dari kurasi {source_name}."

        slug = _slugify(raw_name)
        cat = _map_category(current_heading, slug, f"{raw_name} {desc}", default_cat)
        extra = CLI_SNIPPETS.get(slug, {})
        sub_tag = re.sub(r"[^A-Za-z0-9 /&+-]+", "", current_heading).strip()[:28]
        tags = [cat]
        if sub_tag and sub_tag.lower() != cat.lower():
            tags.append(sub_tag)

        items.append({
            "id": f"tool-{slug}",
            "slug": slug,
            "name": raw_name,
            "category": cat,
            "tags": tags[:3],
            "description": desc,
            "officialUrl": raw_url,
            "directoryUrl": "",
            "imageUrl": "",
            "installCmd": extra.get("installCmd", ""),
            "usageExample": extra.get("usageExample", ""),
            "source": source_name,
        })
    return items


def main():
    by_canon_url: dict[str, dict] = {}
    used_slugs: set[str] = set()

    def _register(entry: dict):
        cu = _canon_url(entry["officialUrl"])
        if not cu:
            return
        if cu in by_canon_url:
            ex = by_canon_url[cu]
            if not ex.get("imageUrl") and entry.get("imageUrl"):
                ex["imageUrl"] = entry["imageUrl"]
            if not ex.get("usageExample") and entry.get("usageExample"):
                ex["usageExample"] = entry["usageExample"]
                ex["installCmd"] = entry.get("installCmd") or ex.get("installCmd", "")
            if len(entry.get("description", "")) > len(ex.get("description", "")) + 30:
                ex["description"] = entry["description"]
            return

        base_slug = entry["slug"]
        slug = base_slug
        if slug in used_slugs:
            # Check if same tool name (skip duplicate mirror/homepage)
            return
        used_slugs.add(slug)
        entry["id"] = f"tool-{slug}"
        entry["slug"] = slug
        by_canon_url[cu] = entry

    # 1. Load all 55 BugBountyDirectory tools first (they have rich descriptions & Cloudinary images!)
    sm_path = BBD_CACHE / "sitemap.xml"
    sm = sm_path.read_text(encoding="utf-8") if sm_path.exists() else _fetch_cached("https://www.bugbountydirectory.com/sitemap.xml", BBD_CACHE, "sitemap.xml")
    tool_urls = sorted(set(re.findall(r"<loc>(https://www\.bugbountydirectory\.com/tools/[^<]+)</loc>", sm)))
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {pool.submit(_fetch_cached, u, BBD_CACHE, f"tool_{u.rstrip('/').split('/')[-1]}.html"): u.rstrip("/").split("/")[-1] for u in tool_urls}
        for fut in as_completed(futs):
            parsed = _parse_bbd_tool(futs[fut], fut.result())
            if parsed:
                _register(parsed)
    print(f"[Tools BBD] Registered {len(by_canon_url)} BugBountyDirectory tools.")

    # 2. Register curated flagship CLI tools
    for slug, info in CLI_SNIPPETS.items():
        if info.get("name") and info.get("officialUrl"):
            _register({
                "id": f"tool-{slug}",
                "slug": slug,
                "name": info["name"],
                "category": info["category"],
                "tags": info.get("tags") or [info["category"]],
                "description": info["description"],
                "officialUrl": info["officialUrl"],
                "directoryUrl": "",
                "imageUrl": "",
                "installCmd": info.get("installCmd", ""),
                "usageExample": info.get("usageExample", ""),
                "source": "Curated Arsenal",
            })

    # 3. Parse all 7 Awesome open-source security tool lists concurrently
    with ThreadPoolExecutor(max_workers=7) as pool:
        futs = {
            pool.submit(_fetch_cached, url, TOOLS_CACHE, f"{src.lower()}.md"): (src, def_cat)
            for src, url, def_cat in AWESOME_LISTS
        }
        raw_mds: list[tuple[str, str, str]] = []
        for fut in as_completed(futs):
            src, def_cat = futs[fut]
            raw_mds.append((src, def_cat, fut.result()))

    # Deterministic processing order matching AWESOME_LISTS priority
    md_by_src = {src: (def_cat, txt) for src, def_cat, txt in raw_mds}
    for src, _, _ in AWESOME_LISTS:
        def_cat, txt = md_by_src.get(src, ("", ""))
        if not txt:
            continue
        parsed_list = _parse_awesome_markdown(src, txt, def_cat)
        before = len(by_canon_url)
        for item in parsed_list:
            _register(item)
        print(f"[Tools {src:20s}] Parsed {len(parsed_list):4d} -> +{len(by_canon_url) - before:4d} unique (total={len(by_canon_url)})")

    tools_list = sorted(
        by_canon_url.values(),
        key=lambda t: (
            0 if t.get("usageExample") else 1,
            0 if t.get("imageUrl") else 1,
            0 if t.get("source") in {"BugBountyDirectory", "Curated Arsenal", "Awesome-BugBounty", "Awesome-CTF"} else 1,
            t["name"].lower(),
        ),
    )

    cat_counts = Counter(t["category"] for t in tools_list)
    src_counts = Counter(t["source"] for t in tools_list)

    bundle = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "totalTools": len(tools_list),
        "cliToolsCount": sum(1 for t in tools_list if t.get("usageExample")),
        "categories": [{"name": k, "count": v} for k, v in cat_counts.most_common()],
        "sources": [{"name": k, "count": v} for k, v in src_counts.most_common()],
        "tools": tools_list,
    }
    OUT_PATH.write_text(json.dumps(bundle, ensure_ascii=False), encoding="utf-8")
    sz_mb = OUT_PATH.stat().st_size / (1024 * 1024)
    print(f"[Tools Done] Saved {len(tools_list):,} unique security tools across {len(cat_counts)} categories ({sz_mb:.2f} MB)!")


if __name__ == "__main__":
    main()
