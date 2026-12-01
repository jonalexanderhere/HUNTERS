import type {
  ActivityEvent,
  ComputedHunterStats,
  ComputedTargetRisk,
  HunterId,
  HunterProfile,
  OutOfScopeRule,
  OverallStats,
  ReportMetadata,
  ScopeServer,
  Severity,
  SeverityBreakdown,
  TimelinePoint,
  Vulnerability,
  VulnerabilityCategory,
} from '../types/report';

export const REPORT_META: ReportMetadata = {
  reportId: 'HNT-2026-LIVE',
  organization: 'HUNTERS by PhoenixCysec',
  clientEntity: 'Live Authorized Target Infrastructure',
  classification: 'TLP:AMBER // RESTRICTED',
  cycle: 'Active Live Cycle',
  assessmentWindow: 'Continuous Grey-Box Security Monitoring',
  framework: 'OWASP WSTG v4.2 · CVSS v3.1 · PTES',
  issuedDate: 'Live Sync',
  leadUnit: 'GHZR · Vroo · Wony',
};

export const HUNTERS: HunterProfile[] = [
  {
    id: 'GHZR',
    callsign: 'GHZR',
    positionTier: 'Leader',
    role: 'Team Leader · Full Scope & Server Governance',
    focusTitle: 'Scope Control, Architecture & Escalation',
    specialties: ['Server Scope Control', 'Exploitation Architecture', 'Triage Governance', 'Root-Cause Review'],
    accentHex: '#E11D48',
    accentClass: 'text-rose-400',
    bio: 'Memimpin unit HUNTERS dan memegang kendali penuh atas penambahan, konfigurasi, serta tata kelola server target di dalam scope asesmen.',
    pgpFingerprint: '4F9A · 88C1 · E204 · 9D3B',
    emblemVariant: 'prism',
    signatureHighlight: 'Full Scope Governance & Escalation Control',
  },
  {
    id: 'Vroo',
    callsign: 'Vroo',
    positionTier: 'Management',
    role: 'Hunter · Auth Architecture & Business Logic',
    focusTitle: 'IDOR/BOLA, OAuth2 & Report Operations',
    specialties: ['OAuth2 / OIDC Bypass', 'Cross-Tenant BOLA', 'Financial Logic Flaws', 'JWT & Session Audit'],
    accentHex: '#F59E0B',
    accentClass: 'text-amber-400',
    bio: 'Hunter & Management yang mengaudit arsitektur otorisasi, token cryptography, serta melaporkan temuan kerentanan langsung ke server target aktif.',
    pgpFingerprint: '7B12 · 04FA · 61C9 · 3E8A',
    emblemVariant: 'lattice',
    signatureHighlight: 'Authorization & Business Logic Exploitation',
  },
  {
    id: 'Wony',
    callsign: 'Wony',
    positionTier: 'Management',
    role: 'Hunter · Attack Surface, Client & Cloud',
    focusTitle: 'Recon, XSS/API & Report Operations',
    specialties: ['Attack Surface Mapping', 'GraphQL & API Fuzzing', 'Stored / DOM XSS', 'Cloud Storage Audit'],
    accentHex: '#38BDF8',
    accentClass: 'text-sky-400',
    bio: 'Hunter & Management yang memetakan permukaan serangan eksternal, API, dan client-side serta menembakkan laporan real-time ke target server.',
    pgpFingerprint: '9C44 · 51D0 · A772 · 18F5',
    emblemVariant: 'horizon',
    signatureHighlight: 'Perimeter Recon, Client-Side & API Security',
  },
];

export const OUT_OF_SCOPE_RULES: OutOfScopeRule[] = [
  {
    id: 'ROE-01',
    rule: 'Volumetric DDoS / Resource Exhaustion Flood',
    category: 'Prohibited Vector',
    rationale: 'Dilarang melakukan stress-testing bandwidth atau connection-exhaustion pada node produksi aktif.',
  },
  {
    id: 'ROE-02',
    rule: 'Social Engineering, Phishing & Physical Intrusion',
    category: 'Prohibited Vector',
    rationale: 'Asesmen difokuskan pada kerentanan teknis aplikasi, API, dan perimeter cloud.',
  },
  {
    id: 'ROE-03',
    rule: 'Automated Destructive Data Mutation on Live Ledgers',
    category: 'Rules of Engagement',
    rationale: 'Pengujian race condition dan logic flaw wajib menggunakan akun canary resmi yang disediakan dalam scope.',
  },
  {
    id: 'ROE-04',
    rule: 'Zero-Exfiltration Proof Policy',
    category: 'Rules of Engagement',
    rationale: 'Bukti PoC SQLi/IDOR dibatasi pada metadata non-sensitif (hashed/redacted) untuk menjaga integritas data.',
  },
];

// Zero dummy data — starts completely clean until GHZR adds scope servers and hunters submit reports.
export const INITIAL_SCOPE_SERVERS: ScopeServer[] = [];
export const INITIAL_VULNERABILITIES: Vulnerability[] = [];
export const INITIAL_ACTIVITY_EVENTS: ActivityEvent[] = [];

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  Critical: 26,
  High: 14,
  Medium: 6,
  Low: 2,
};

export const SEVERITY_ORDER: Record<Severity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function emptyCounts(): SeverityBreakdown {
  return { Critical: 0, High: 0, Medium: 0, Low: 0 };
}

export function computeOverallStats(findings: Vulnerability[]): OverallStats {
  const counts = emptyCounts();
  const statusCounts = {
    Open: 0,
    'In Remediation': 0,
    Patched: 0,
    Verified: 0,
  };
  const catMap = new Map<VulnerabilityCategory, number>();
  let cvssSum = 0;
  let openCriticalCount = 0;

  for (const item of findings) {
    counts[item.severity] += 1;
    statusCounts[item.status] += 1;
    cvssSum += item.cvssScore;
    if (item.severity === 'Critical' && (item.status === 'Open' || item.status === 'In Remediation')) {
      openCriticalCount += 1;
    }
    catMap.set(item.category, (catMap.get(item.category) ?? 0) + 1);
  }

  const total = findings.length;
  const resolved = statusCounts.Patched + statusCounts.Verified;
  const remediationRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const avgCvss = total > 0 ? Number((cvssSum / total).toFixed(1)) : 0;

  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, count]) => ({
      category,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    total,
    counts,
    statusCounts,
    remediationRate,
    avgCvss,
    openCriticalCount,
    categoryBreakdown,
  };
}

export function computeTargetRisks(
  servers: ScopeServer[],
  findings: Vulnerability[]
): ComputedTargetRisk[] {
  return servers
    .map((server) => {
      const targetFindings = findings.filter((f) => f.targetDomain === server.domain);
      const counts = emptyCounts();
      let rawScore = 0;
      let openFindings = 0;
      let peakCvss = 0;
      const hunterSet = new Set<HunterId>();

      for (const f of targetFindings) {
        counts[f.severity] += 1;
        hunterSet.add(f.hunter);
        if (f.cvssScore > peakCvss) peakCvss = f.cvssScore;
        const isOpen = f.status === 'Open' || f.status === 'In Remediation';
        if (isOpen) openFindings += 1;
        const statusMultiplier = isOpen ? 1.0 : 0.45;
        rawScore += SEVERITY_WEIGHT[f.severity] * statusMultiplier;
      }

      const tierBoost =
        targetFindings.length === 0
          ? 0
          : server.criticalityTier === 'Tier-0 Core'
            ? 12
            : server.criticalityTier === 'Tier-1 Revenue'
              ? 6
              : 0;
      const riskScore = Math.min(99, Math.round(rawScore + tierBoost));

      const riskTier: ComputedTargetRisk['riskTier'] =
        riskScore >= 80
          ? 'EXTREME'
          : riskScore >= 60
            ? 'CRITICAL'
            : riskScore >= 40
              ? 'HIGH'
              : riskScore > 0
                ? 'ELEVATED'
                : 'NOMINAL';

      const sortedFindings = [...targetFindings].sort(
        (a, b) =>
          SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity] || b.cvssScore - a.cvssScore
      );

      return {
        server,
        riskScore,
        riskTier,
        totalFindings: targetFindings.length,
        openFindings,
        counts,
        peakCvss: Number(peakCvss.toFixed(1)),
        topFinding: sortedFindings[0] ?? null,
        hunters: Array.from(hunterSet),
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore || b.peakCvss - a.peakCvss);
}

export function computeHunterStats(
  hunters: HunterProfile[],
  findings: Vulnerability[]
): ComputedHunterStats[] {
  const totalAll = findings.length;

  return hunters.map((profile) => {
    const mine = findings.filter((f) => f.hunter === profile.id);
    const counts = emptyCounts();
    let verifiedOrPatched = 0;
    let maxCvss = 0;
    let sumCvss = 0;
    const targetCount = new Map<string, number>();

    for (const f of mine) {
      counts[f.severity] += 1;
      if (f.status === 'Patched' || f.status === 'Verified') {
        verifiedOrPatched += 1;
      }
      if (f.cvssScore > maxCvss) maxCvss = f.cvssScore;
      sumCvss += f.cvssScore;
      targetCount.set(f.targetDomain, (targetCount.get(f.targetDomain) ?? 0) + 1);
    }

    const topTargets = Array.from(targetCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([domain]) => domain);

    return {
      profile,
      totalFindings: mine.length,
      counts,
      verifiedOrPatched,
      maxCvss: Number(maxCvss.toFixed(1)),
      avgCvss: mine.length > 0 ? Number((sumCvss / mine.length).toFixed(1)) : 0,
      sharePct: totalAll > 0 ? Math.round((mine.length / totalAll) * 100) : 0,
      topTargets,
    };
  });
}

export function computeTimelineFromFindings(findings: Vulnerability[]): TimelinePoint[] {
  if (findings.length === 0) return [];

  const byDate = new Map<string, { discovered: number; remediated: number }>();
  for (const f of findings) {
    const day = f.discoveredAt || 'Live';
    const entry = byDate.get(day) ?? { discovered: 0, remediated: 0 };
    entry.discovered += 1;
    if (f.status === 'Patched' || f.status === 'Verified') {
      entry.remediated += 1;
    }
    byDate.set(day, entry);
  }

  const dates = Array.from(byDate.keys()).sort();
  let runningOpen = 0;
  return dates.map((date, idx) => {
    const row = byDate.get(date)!;
    runningOpen = Math.max(0, runningOpen + row.discovered - row.remediated);
    return {
      week: `D${idx + 1}`,
      dateRange: date,
      discovered: row.discovered,
      remediated: row.remediated,
      cumulativeOpen: runningOpen,
    };
  });
}

export function generateMarkdownReport(
  meta: ReportMetadata,
  findings: Vulnerability[],
  targetRisks: ComputedTargetRisk[],
  hunterStats: ComputedHunterStats[]
): string {
  const stats = computeOverallStats(findings);
  const lines: string[] = [
    `# ${meta.organization} — Security Assessment Report (${meta.reportId})`,
    ``,
    `- **Client Entity:** ${meta.clientEntity}`,
    `- **Classification:** ${meta.classification}`,
    `- **Assessment Cycle:** ${meta.cycle} (${meta.assessmentWindow})`,
    `- **Methodology:** ${meta.framework}`,
    `- **Research Hunter Unit:** ${meta.leadUnit}`,
    ``,
    `## 1. Executive Telemetry Summary`,
    `- **Total Vulnerabilities Discovered:** ${stats.total}`,
    `- **Critical:** ${stats.counts.Critical} | **High:** ${stats.counts.High} | **Medium:** ${stats.counts.Medium} | **Low:** ${stats.counts.Low}`,
    `- **Average CVSS v3.1:** ${stats.avgCvss}`,
    `- **Remediation Completion:** ${stats.remediationRate}%`,
    ``,
    `## 2. Scoped Target Servers & Risk Ranking`,
    ...(targetRisks.length > 0
      ? targetRisks.map(
          (t, idx) =>
            `${idx + 1}. **${t.server.domain}** (${t.server.ipOrNode}) — Risk Score **${t.riskScore}/100** (${t.riskTier}) | Total: ${t.totalFindings} (C:${t.counts.Critical} H:${t.counts.High} M:${t.counts.Medium} L:${t.counts.Low})`
        )
      : ['- No scoped target servers registered yet.']),
    ``,
    `## 3. Hunter Unit Contributions`,
    ...hunterStats.map(
      (h) =>
        `- **${h.profile.callsign}** [${h.profile.positionTier}] (${h.profile.role}): ${h.totalFindings} findings (${h.sharePct}%), Peak CVSS ${h.maxCvss}`
    ),
    ``,
    `## 4. Detailed Findings Register`,
    ...(findings.length > 0
      ? findings.map(
          (f) =>
            `### [${f.id}] ${f.title}\n- **Target:** \`${f.targetDomain}\` (\`${f.endpoint}\`)\n- **Severity:** ${f.severity} (CVSS ${f.cvssScore}) | **CWE:** ${f.cwe} | **Status:** ${f.status} | **Hunter:** ${f.hunter}\n- **Summary:** ${f.summary}\n`
        )
      : ['- No vulnerability findings logged yet.']),
  ];

  return lines.join('\n');
}
