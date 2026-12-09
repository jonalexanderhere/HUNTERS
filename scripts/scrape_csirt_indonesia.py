"""Scrape Indonesian CSIRT directories (Rhyru9/CSIRT-Tld + atoz-chevara/csirt-indo-gov + verified certificate-awarding CSIRTs) with official reporting emails, PGP keys, and appreciation/certificate metadata."""
import csv
import io
import json
import re
import urllib.parse
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(r"c:\Users\jonxa\Downloads\HUNTERSTEKNO REPORT")
CACHE_DIR = ROOT / ".hexbrain_cache" / "csirt_id"
OUT_PATH = ROOT / "public" / "archive" / "csirt-indonesia.json"

RHYRU_FILES = [
    ("go.id", "https://raw.githubusercontent.com/Rhyru9/CSIRT-Tld/main/go.id/csirt_go.id.csv", "Pemerintah (.go.id)"),
    ("ac.id", "https://raw.githubusercontent.com/Rhyru9/CSIRT-Tld/main/ac.id/csirt_ac.id.csv", "Universitas & Akademik"),
    ("co.id", "https://raw.githubusercontent.com/Rhyru9/CSIRT-Tld/main/co.id/csirt_co.id.csv", "BUMN & Swasta"),
    ("mil.id", "https://raw.githubusercontent.com/Rhyru9/CSIRT-Tld/main/mil.id/csirt_mil.id.csv", "TNI / Polri & Pertahanan"),
]

ATOZ_FILES = [
    ("kemen", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-kemen.csv", "Kementerian"),
    ("badan", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-badan.csv", "Badan & Lembaga"),
    ("lembaga", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-lembaga.csv", "Badan & Lembaga"),
    ("prov", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-prov.csv", "Pemerintah Provinsi"),
    ("kota", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-kota.csv", "Pemerintah Kota"),
    ("kab", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-kab.csv", "Pemerintah Kabupaten"),
    ("bumn", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-bumn.csv", "BUMN & Swasta"),
    ("univ", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-univ.csv", "Universitas & Akademik"),
    ("sch", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-sch.csv", "Universitas & Akademik"),
    ("tni", "https://raw.githubusercontent.com/atoz-chevara/csirt-indo-gov/main/csirt-indo-tni-polri.csv", "TNI / Polri & Pertahanan"),
]

# Well-known verified Indonesian CSIRTs / VDPs issuing official e-Certificates / Hall of Fame / Appreciation
VERIFIED_CERT_CSIRTS = [
    {
        "domain": "komdigi.go.id",
        "name": "KOMDIGI-CSIRT (Kementerian Komunikasi dan Digital)",
        "sector": "Kementerian",
        "csirtUrl": "https://csirt.komdigi.go.id/",
        "email": "csirt@komdigi.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame (Poin & Elite Tier)",
        "hasCertificate": True,
        "notes": "Menyelenggarakan VDP resmi dengan halaman Hall of Fame dan Sertifikat Apresiasi bagi pelapor kerentanan valid.",
    },
    {
        "domain": "bssn.go.id",
        "name": "Gov-CSIRT Indonesia / BSSN (VVIP Program)",
        "sector": "Badan & Lembaga",
        "csirtUrl": "https://gov-csirt.bssn.go.id/",
        "email": "bantuan70@bssn.go.id",
        "appreciation": "Sertifikat Apresiasi Resmi BSSN (VVIP)",
        "hasCertificate": True,
        "notes": "Koordinator CSIRT nasional Indonesia dan penyelenggara Voluntary Vulnerability Identification & Protection (VVIP).",
    },
    {
        "domain": "kemendikdasmen.go.id",
        "name": "Edu-CSIRT (Kemendikdasmen / Kemendikbudristek)",
        "sector": "Kementerian",
        "csirtUrl": "https://csirt.kemdikbud.go.id/",
        "email": "csirt@kemdikbud.go.id",
        "appreciation": "e-Sertifikat Apresiasi & Bug Bounty Pendidikan",
        "hasCertificate": True,
        "notes": "Aktif menerbitkan sertifikat apresiasi & menyelenggarakan program Bug Bounty sektor pendidikan nasional.",
    },
    {
        "domain": "jatimprov.go.id",
        "name": "JatimProv-CSIRT (Pemerintah Provinsi Jawa Timur)",
        "sector": "Pemerintah Provinsi",
        "csirtUrl": "https://csirt.jatimprov.go.id/",
        "email": "csirt@jatimprov.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menyediakan kanal Lapor Celah & menerbitkan Sertifikat Apresiasi untuk laporan kerentanan valid pada aset *.jatimprov.go.id.",
    },
    {
        "domain": "baliprov.go.id",
        "name": "BaliProv-CSIRT (Pemerintah Provinsi Bali)",
        "sector": "Pemerintah Provinsi",
        "csirtUrl": "https://csirt.baliprov.go.id/",
        "email": "csirt@baliprov.go.id",
        "appreciation": "Sertifikat Apresiasi Resmi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menerbitkan piagam/e-Sertifikat Apresiasi bagi peneliti keamanan yang melaporkan celah valid sesuai disclosure policy.",
    },
    {
        "domain": "jabarprov.go.id",
        "name": "JabarProv-CSIRT (Pemerintah Provinsi Jawa Barat)",
        "sector": "Pemerintah Provinsi",
        "csirtUrl": "https://csirt.jabarprov.go.id/",
        "email": "csirt@jabarprov.go.id",
        "appreciation": "e-Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Program VDP Pemprov Jabar untuk subdomain *.jabarprov.go.id dengan apresiasi sertifikat resmi.",
    },
    {
        "domain": "jatengprov.go.id",
        "name": "JatengProv-CSIRT (Pemerintah Provinsi Jawa Tengah)",
        "sector": "Pemerintah Provinsi",
        "csirtUrl": "https://csirt.jatengprov.go.id/",
        "email": "csirt@jatengprov.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menerima laporan kerentanan responsible disclosure pada layanan digital Pemprov Jawa Tengah.",
    },
    {
        "domain": "jogjaprov.go.id",
        "name": "JogjaProv-CSIRT (Pemda DIY)",
        "sector": "Pemerintah Provinsi",
        "csirtUrl": "https://csirt.jogjaprov.go.id/",
        "email": "csirt@jogjaprov.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menerbitkan sertifikat apresiasi kepada peneliti keamanan yang melaporkan kerentanan valid di domain *.jogjaprov.go.id.",
    },
    {
        "domain": "jakarta.go.id",
        "name": "Jakarta-CSIRT (Pemerintah Provinsi DKI Jakarta)",
        "sector": "Pemerintah Provinsi",
        "csirtUrl": "https://csirt.jakarta.go.id/",
        "email": "csirt@jakarta.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Memiliki portal cyber-report resmi serta apresiasi sertifikat bagi temuan celah keamanan valid.",
    },
    {
        "domain": "its.ac.id",
        "name": "ITS-CSIRT (Institut Teknologi Sepuluh Nopember)",
        "sector": "Universitas & Akademik",
        "csirtUrl": "https://csirt.its.ac.id/",
        "email": "csirt@its.ac.id",
        "appreciation": "Sertifikat Apresiasi Resmi DPTSI ITS",
        "hasCertificate": True,
        "notes": "DPTSI ITS aktif memberikan Certificate of Appreciation resmi bagi peneliti yang melaporkan kerentanan valid di *.its.ac.id.",
    },
    {
        "domain": "ui.ac.id",
        "name": "UI-CSIRT (Universitas Indonesia)",
        "sector": "Universitas & Akademik",
        "csirtUrl": "https://csirt.ui.ac.id/",
        "email": "csirt@ui.ac.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Kanal pelaporan kerentanan resmi Universitas Indonesia dengan sertifikat apresiasi.",
    },
    {
        "domain": "ugm.ac.id",
        "name": "UGM-CSIRT (Universitas Gadjah Mada)",
        "sector": "Universitas & Akademik",
        "csirtUrl": "https://csirt.ugm.ac.id/",
        "email": "csirt@ugm.ac.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Tim tanggap insiden siber UGM untuk pelaporan celah keamanan domain *.ugm.ac.id.",
    },
    {
        "domain": "unair.ac.id",
        "name": "UNAIR-CSIRT (Universitas Airlangga)",
        "sector": "Universitas & Akademik",
        "csirtUrl": "https://csirt.unair.ac.id/",
        "email": "csirt@unair.ac.id",
        "appreciation": "Sertifikat Apresiasi Resmi UNAIR",
        "hasCertificate": True,
        "notes": "Memberikan piagam/e-Sertifikat Apresiasi untuk pelaporan kerentanan sistem informasi Universitas Airlangga.",
    },
    {
        "domain": "itb.ac.id",
        "name": "ITB-CSIRT (Institut Teknologi Bandung)",
        "sector": "Universitas & Akademik",
        "csirtUrl": "https://csirt.itb.ac.id/",
        "email": "csirt@itb.ac.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "CSIRT resmi ITB menerima laporan kerentanan pada infrastruktur akademik *.itb.ac.id.",
    },
    {
        "domain": "undip.ac.id",
        "name": "UNDIP-CSIRT (Universitas Diponegoro)",
        "sector": "Universitas & Akademik",
        "csirtUrl": "https://csirt.undip.ac.id/",
        "email": "csirt@undip.ac.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menerbitkan sertifikat apresiasi bagi pelapor temuan valid pada domain *.undip.ac.id.",
    },
    {
        "domain": "ub.ac.id",
        "name": "UB-CSIRT (Universitas Brawijaya)",
        "sector": "Universitas & Akademik",
        "csirtUrl": "https://csirt.ub.ac.id/",
        "email": "csirt@ub.ac.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Program VDP resmi Universitas Brawijaya dengan apresiasi sertifikat.",
    },
    {
        "domain": "kemenkeu.go.id",
        "name": "Kemenkeu-CSIRT (Kementerian Keuangan RI)",
        "sector": "Kementerian",
        "csirtUrl": "https://csirt.kemenkeu.go.id/",
        "email": "csirt@kemenkeu.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menerima responsible disclosure untuk aset elektronik Kementerian Keuangan RI.",
    },
    {
        "domain": "kemlu.go.id",
        "name": "Kemlu-CSIRT (Kementerian Luar Negeri RI)",
        "sector": "Kementerian",
        "csirtUrl": "https://csirt.kemlu.go.id/",
        "email": "csirt@kemlu.go.id",
        "appreciation": "Sertifikat Apresiasi",
        "hasCertificate": True,
        "notes": "Dilengkapi RFC 2350 & Public PGP Key resmi untuk pelaporan kerentanan.",
    },
    {
        "domain": "bpk.go.id",
        "name": "BPK-CSIRT (Badan Pemeriksa Keuangan RI)",
        "sector": "Badan & Lembaga",
        "csirtUrl": "https://csirt.bpk.go.id/",
        "email": "csirt@bpk.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menyediakan kanal pelaporan celah keamanan dan sertifikat apresiasi resmi.",
    },
    {
        "domain": "bi.go.id",
        "name": "BI-CSIRT (Bank Indonesia)",
        "sector": "Badan & Lembaga",
        "csirtUrl": "https://www.bi.go.id/",
        "email": "csirt@bi.go.id",
        "appreciation": "Sertifikat Apresiasi",
        "hasCertificate": True,
        "notes": "Tim tanggap insiden siber Bank Indonesia.",
    },
    {
        "domain": "ojk.go.id",
        "name": "OJK-CSIRT (Otoritas Jasa Keuangan)",
        "sector": "Badan & Lembaga",
        "csirtUrl": "https://csirt.ojk.go.id/",
        "email": "csirt@ojk.go.id",
        "appreciation": "Sertifikat Apresiasi",
        "hasCertificate": True,
        "notes": "CSIRT sektor jasa keuangan di bawah koordinasi OJK & BSSN.",
    },
    {
        "domain": "makassarkota.go.id",
        "name": "MakassarKota-CSIRT (Pemerintah Kota Makassar)",
        "sector": "Pemerintah Kota",
        "csirtUrl": "https://csirt.makassarkota.go.id/",
        "email": "csirt@makassarkota.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Aktif menerbitkan sertifikat apresiasi bagi bug hunter yang melaporkan temuan valid.",
    },
    {
        "domain": "surabaya.go.id",
        "name": "Surabaya-CSIRT (Pemerintah Kota Surabaya)",
        "sector": "Pemerintah Kota",
        "csirtUrl": "https://csirt.surabaya.go.id/",
        "email": "csirt@surabaya.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Program pelaporan kerentanan resmi Pemkot Surabaya dengan apresiasi sertifikat.",
    },
    {
        "domain": "bandung.go.id",
        "name": "Bandung-CSIRT (Pemerintah Kota Bandung)",
        "sector": "Pemerintah Kota",
        "csirtUrl": "https://csirt.bandung.go.id/",
        "email": "csirt@bandung.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Menerbitkan sertifikat apresiasi untuk laporan kerentanan pada layanan digital Pemkot Bandung.",
    },
    {
        "domain": "semarangkota.go.id",
        "name": "SemarangKota-CSIRT (Pemerintah Kota Semarang)",
        "sector": "Pemerintah Kota",
        "csirtUrl": "https://csirt.semarangkota.go.id/",
        "email": "csirt@semarangkota.go.id",
        "appreciation": "Sertifikat Apresiasi & Hall of Fame",
        "hasCertificate": True,
        "notes": "Aktif menerbitkan sertifikat apresiasi VDP untuk aset *.semarangkota.go.id.",
    },
]

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
PLACEHOLDERS = {"", "-", "?", "null", "n/a", "none", "website", "email", "pgp-key", "pgp key", "telepon", "csirt null"}


def _clean_val(val: str | None) -> str:
    s = (val or "").strip()
    if s.lower() in PLACEHOLDERS:
        return ""
    return s


def _extract_domain(url_or_domain: str) -> str:
    s = (url_or_domain or "").strip().lower()
    if not s:
        return ""
    if "://" in s:
        host = urllib.parse.urlsplit(s).netloc.lower()
    else:
        host = s.split("/")[0]
    host = re.sub(r"^(?:www\.|csirt\.)", "", host)
    return host.strip(".")


def _fetch_cached(url: str, cname: str) -> str:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    fp = CACHE_DIR / cname
    if fp.exists() and fp.stat().st_size > 20:
        return fp.read_text(encoding="utf-8", errors="replace")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            txt = r.read().decode("utf-8", errors="replace")
            if txt:
                fp.write_text(txt, encoding="utf-8")
            return txt
    except Exception:
        return ""


def _infer_sector(domain: str, fallback: str) -> str:
    d = domain.lower()
    if d.endswith(".ac.id") or d.endswith(".sch.id"):
        return "Universitas & Akademik"
    if d.endswith(".mil.id") or "polri" in d or "tni" in d:
        return "TNI / Polri & Pertahanan"
    if d.endswith(".co.id") or d.endswith(".com"):
        return "BUMN & Swasta"
    if "prov.go.id" in d:
        return "Pemerintah Provinsi"
    if "kota.go.id" in d:
        return "Pemerintah Kota"
    if "kab.go.id" in d:
        return "Pemerintah Kabupaten"
    return fallback


def _detect_certificate(appreciation: str, notes: str) -> bool:
    hay = f"{appreciation} {notes}".lower()
    return any(k in hay for k in ("sertifikat", "certificate", "piagam", "hof", "hall of fame", "apresiasi", "bounty", "swag", "yes", "ya", "ada"))


def main():
    by_domain: dict[str, dict] = {}

    def _upsert(domain: str, record: dict):
        dom = _extract_domain(domain)
        if not dom or "." not in dom:
            return
        if dom not in by_domain:
            by_domain[dom] = {
                "id": f"csirt-{re.sub(r'[^a-z0-9]+', '-', dom).strip('-')}",
                "domain": dom,
                "name": record.get("name") or f"CSIRT {dom}",
                "sector": _infer_sector(dom, record.get("sector") or "Pemerintah (.go.id)"),
                "csirtUrl": record.get("csirtUrl") or f"https://csirt.{dom}/",
                "emails": [],
                "phone": record.get("phone") or "",
                "pgpKeyUrl": record.get("pgpKeyUrl") or "",
                "rfc2350Url": record.get("rfc2350Url") or "",
                "reportFormUrl": record.get("reportFormUrl") or "",
                "appreciation": record.get("appreciation") or "",
                "hasCertificate": bool(record.get("hasCertificate")),
                "notes": record.get("notes") or "",
                "sources": [],
            }
        cur = by_domain[dom]
        # Prefer richer descriptive name over generic "CSIRT domain"
        if record.get("name") and (cur["name"].startswith("CSIRT " + dom) or len(record["name"]) > len(cur["name"])):
            cur["name"] = record["name"]
        if record.get("sector") and cur["sector"] == "Pemerintah (.go.id)":
            cur["sector"] = record["sector"]
        for fld in ("csirtUrl", "phone", "pgpKeyUrl", "rfc2350Url", "reportFormUrl", "notes"):
            if record.get(fld) and not cur.get(fld):
                cur[fld] = record[fld]
        if record.get("appreciation") and len(record["appreciation"]) > len(cur["appreciation"]):
            cur["appreciation"] = record["appreciation"]
        if record.get("hasCertificate") or _detect_certificate(cur["appreciation"], cur["notes"]):
            cur["hasCertificate"] = True
        for em in record.get("emails") or []:
            em_low = em.lower().strip()
            if em_low and em_low not in cur["emails"]:
                cur["emails"].append(em_low)
        src = record.get("source")
        if src and src not in cur["sources"]:
            cur["sources"].append(src)

    # 1. Seed verified certificate-awarding CSIRTs first
    for vc in VERIFIED_CERT_CSIRTS:
        _upsert(vc["domain"], {
            **vc,
            "emails": [vc["email"]],
            "source": "Verified Gov/Edu CSIRT",
        })

    # 2. Fetch all 4 Rhyru9/CSIRT-Tld CSVs + 10 atoz-chevara/csirt-indo-gov CSVs concurrently
    jobs = [(f"rhyru_{k}.csv", u, sec, "rhyru") for k, u, sec in RHYRU_FILES] + [
        (f"atoz_{k}.csv", u, sec, "atoz") for k, u, sec in ATOZ_FILES
    ]
    fetched: list[tuple[str, str, str, str]] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {pool.submit(_fetch_cached, u, cname): (cname, sec, kind) for cname, u, sec, kind in jobs}
        for fut in as_completed(futs):
            cname, sec, kind = futs[fut]
            fetched.append((cname, sec, kind, fut.result()))

    for cname, sector, kind, text in sorted(fetched):
        if not text:
            continue
        reader = csv.DictReader(io.StringIO(text))
        for raw_row in reader:
            row = {(k or "").strip().lower(): (v or "").strip() for k, v in raw_row.items() if k}
            if kind == "rhyru":
                dom = _clean_val(row.get("base_domain"))
                url = _clean_val(row.get("csirt_url"))
                phone = _clean_val(row.get("telepon"))
                email_str = _clean_val(row.get("email"))
                apres = _clean_val(row.get("apresiasi"))
                rfc = _clean_val(row.get("rfc_2350"))
                emails = EMAIL_RE.findall(email_str)
                if not dom and url:
                    dom = _extract_domain(url)
                if not dom:
                    continue
                pgp = rfc if "key" in rfc.lower() or rfc.lower().endswith(".asc") else ""
                rfc_doc = rfc if not pgp else ""
                _upsert(dom, {
                    "name": f"CSIRT {dom}",
                    "sector": sector,
                    "csirtUrl": url,
                    "emails": emails,
                    "phone": phone,
                    "pgpKeyUrl": pgp,
                    "rfc2350Url": rfc_doc,
                    "appreciation": apres,
                    "hasCertificate": _detect_certificate(apres, ""),
                    "source": "Rhyru9/CSIRT-Tld",
                })
            else:
                # atoz-chevara/csirt-indo-gov
                name = ""
                for k, v in row.items():
                    if k.startswith("nama"):
                        name = _clean_val(v)
                        break
                url = _clean_val(row.get("website"))
                email_raw = _clean_val(row.get("email")) + " " + _clean_val(row.get("helpdesk"))
                emails = EMAIL_RE.findall(email_raw)
                pgp = _clean_val(row.get("pgp key"))
                phone = _clean_val(row.get("telepon"))
                form = _clean_val(row.get("form laporan"))
                apres = _clean_val(row.get("apresiasi"))
                rfc = _clean_val(row.get("rfc2350"))
                notes = _clean_val(row.get("keterangan"))
                dom = _extract_domain(url) or (emails[0].split("@")[1] if emails else "")
                if not dom:
                    continue
                _upsert(dom, {
                    "name": name or f"CSIRT {dom}",
                    "sector": sector,
                    "csirtUrl": url if url.startswith("http") else "",
                    "emails": emails,
                    "phone": phone,
                    "pgpKeyUrl": pgp if pgp.startswith("http") else "",
                    "rfc2350Url": rfc if rfc.startswith("http") else "",
                    "reportFormUrl": form if form.startswith("http") else "",
                    "appreciation": apres,
                    "hasCertificate": _detect_certificate(apres, notes),
                    "notes": notes,
                    "source": "atoz-chevara/csirt-indo-gov",
                })

    # Clean up primary email + sort prioritizing Certificate-issuing + has Email + sector
    final_list: list[dict] = []
    for item in by_domain.values():
        # Filter out generic BSSN helpdesk only if an institution-specific email is also present
        emails = item["emails"]
        inst_emails = [e for e in emails if not e.endswith("@bssn.go.id")] or emails
        item["email"] = inst_emails[0] if inst_emails else ""
        item["emails"] = inst_emails[:3]
        if not item["appreciation"] and item["hasCertificate"]:
            item["appreciation"] = "Sertifikat Apresiasi / HoF"
        final_list.append(item)

    final_list.sort(
        key=lambda x: (
            0 if x["hasCertificate"] else 1,
            0 if x["email"] else 1,
            0 if x["pgpKeyUrl"] or x["reportFormUrl"] else 1,
            x["name"].lower(),
        )
    )

    sec_counts = Counter(x["sector"] for x in final_list)
    bundle = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "totalCsirts": len(final_list),
        "withEmailCount": sum(1 for x in final_list if x["email"]),
        "withCertificateCount": sum(1 for x in final_list if x["hasCertificate"]),
        "withPgpCount": sum(1 for x in final_list if x["pgpKeyUrl"]),
        "sectors": [{"name": k, "count": v} for k, v in sec_counts.most_common()],
        "items": final_list,
    }
    OUT_PATH.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"[CSIRT-ID Done] Saved {len(final_list)} unique Indonesian CSIRTs "
        f"(withEmail={bundle['withEmailCount']}, withCertificate={bundle['withCertificateCount']}, withPGP={bundle['withPgpCount']})."
    )


if __name__ == "__main__":
    main()
