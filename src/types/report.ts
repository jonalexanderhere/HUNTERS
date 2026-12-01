export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export type FindingStatus = 'Open' | 'In Remediation' | 'Patched' | 'Verified';

export type HunterId = 'GHZR' | 'Vroo' | 'Wony';

export type VulnerabilityCategory =
  | 'RCE / Deserialization'
  | 'SQL Injection'
  | 'IDOR / BOLA'
  | 'Auth & JWT Bypass'
  | 'SSRF'
  | 'Stored XSS / ATO'
  | 'Business Logic'
  | 'Cloud / Misconfig';

export interface ReportMetadata {
  reportId: string;
  organization: string;
  clientEntity: string;
  classification: string;
  cycle: string;
  assessmentWindow: string;
  framework: string;
  issuedDate: string;
  leadUnit: string;
}

export interface HunterProfile {
  id: HunterId;
  callsign: HunterId;
  positionTier: 'Leader' | 'Management';
  role: string;
  focusTitle: string;
  specialties: string[];
  accentHex: string;
  accentClass: string;
  bio: string;
  pgpFingerprint: string;
  emblemVariant: 'prism' | 'lattice' | 'horizon';
  signatureHighlight: string;
}

export interface ScopeServer {
  id: string;
  domain: string;
  displayName: string;
  ipOrNode: string;
  environment: 'Production' | 'Staging' | 'Edge / API';
  exposure: 'Public Internet' | 'Partner API' | 'Authenticated Portal';
  criticalityTier: 'Tier-0 Core' | 'Tier-1 Revenue' | 'Tier-2 Operational';
  techStack: string[];
  addedBy: 'GHZR';
  createdAt: string;
}

export interface ActiveServerAttack {
  id: string;
  targetDomain: string;
  hunter: HunterId;
  severity: Severity;
  findingId: string;
  title: string;
  endpoint: string;
  cvssScore: number;
  startedAt: number;
}

export interface OutOfScopeRule {
  id: string;
  rule: string;
  category: 'Prohibited Vector' | 'Excluded Host' | 'Rules of Engagement';
  rationale: string;
}

export interface Vulnerability {
  id: string;
  title: string;
  targetDomain: string;
  endpoint: string;
  severity: Severity;
  cvssScore: number;
  cvssVector: string;
  cwe: string;
  category: VulnerabilityCategory;
  status: FindingStatus;
  hunter: HunterId;
  discoveredAt: string;
  summary: string;
  impact: string;
  pocRequest: string;
  remediation: string[];
}

export interface TimelinePoint {
  week: string;
  dateRange: string;
  discovered: number;
  remediated: number;
  cumulativeOpen: number;
}

export interface FilterState {
  search: string;
  severity: Severity | 'All';
  hunter: HunterId | 'All';
  status: FindingStatus | 'All';
  targetDomain: string | 'All';
}

export interface SeverityBreakdown {
  Critical: number;
  High: number;
  Medium: number;
  Low: number;
}

export interface ComputedTargetRisk {
  server: ScopeServer;
  riskScore: number;
  riskTier: 'EXTREME' | 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'NOMINAL';
  totalFindings: number;
  openFindings: number;
  counts: SeverityBreakdown;
  peakCvss: number;
  topFinding: Vulnerability | null;
  hunters: HunterId[];
}

export interface ComputedHunterStats {
  profile: HunterProfile;
  totalFindings: number;
  counts: SeverityBreakdown;
  verifiedOrPatched: number;
  maxCvss: number;
  avgCvss: number;
  sharePct: number;
  topTargets: string[];
}

export interface OverallStats {
  total: number;
  counts: SeverityBreakdown;
  statusCounts: Record<FindingStatus, number>;
  remediationRate: number;
  avgCvss: number;
  openCriticalCount: number;
  categoryBreakdown: Array<{
    category: VulnerabilityCategory;
    count: number;
    pct: number;
  }>;
}

export type ActivityEventType = 'new-report' | 'status-change' | 'scope-change' | 'export' | 'system';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  hunter: HunterId;
  findingId?: string;
  title: string;
  targetDomain?: string;
  severity?: Severity;
  status?: FindingStatus;
  timestamp: string;
  isFresh?: boolean;
}

export interface AuthSession {
  hunter: HunterId;
  positionTier: 'Leader' | 'Management';
  role: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  ipAddress: string;
  detail: string;
  timestamp: string;
  createdAt: string;
}
