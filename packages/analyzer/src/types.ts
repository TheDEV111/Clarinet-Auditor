export type Severity = "critical" | "high" | "medium" | "low" | "informational";

export type VulnerabilityCategory =
  | "Integer overflow / underflow"
  | "SIP compliance gaps"
  | "Improper principal checks"
  | "Missing error handling"
  | "Unprotected admin functions"
  | "Post-conditions absence";

export interface Finding {
  severity: Severity;
  category: VulnerabilityCategory;
  line_number: number;
  description: string;
  recommendation: string;
  confidence: "high" | "medium" | "low";
}

export interface AuditReport {
  timestamp: string;
  contract_name?: string;
  findings: Finding[];
  summary: {
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    infoCount: number;
  };
}
