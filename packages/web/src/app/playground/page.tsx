"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import Editor from "@monaco-editor/react";
import { AuditReport, Finding } from "@clarity-audit/analyzer";
import logo from "../logo.png";
import { connect, isConnected, disconnect, getLocalStorage } from "@stacks/connect";

// The mock initial report matches the exact values in your provided HTML design.
const INITIAL_MOCK_REPORT: AuditReport = {
  timestamp: new Date().toISOString(),
  contract_name: "counter.clar",
  findings: [
    {
      severity: "critical",
      category: "Unprotected admin functions",
      line_number: 42,
      description: "Public function lacks caller authentication check. Any user can invoke `set-admin` and gain privileged access.",
      recommendation: `(define-public (set-admin (new-admin principal))\n  (begin\n    (asserts! (is-eq contract-caller (var-get admin)) (err u100))\n    (var-set admin new-admin)\n    (ok true)\n  )\n)`,
      confidence: "high"
    },
    {
      severity: "medium",
      category: "SIP compliance gaps",
      line_number: 12,
      description: "Required trait function signatures missing. The `transfer` function does not accept a `memo` parameter as strictly defined by SIP-010.",
      recommendation: `(define-public (transfer (amount uint) (sender principal) (recipient principal) (memo (optional (buff 34))))\n  (begin\n    ;; implement transfer logic\n    (ok true)\n  )\n)`,
      confidence: "high"
    },
    {
      severity: "informational",
      category: "Missing error handling",
      line_number: 5,
      description: "Redundant variable assignment detected. Can be optimized for lower execution cost.",
      recommendation: `;; Remove redundant let binds, evaluate direct reads instead`,
      confidence: "medium"
    }
  ],
  summary: {
    criticalCount: 1,
    highCount: 0,
    mediumCount: 2, // Maps to the "2 Med" badge in design
    lowCount: 0,
    infoCount: 1
  }
};

const DEFAULT_CODE = `;; Counter Contract
(define-data-var counter uint u0)
(define-data-var admin principal tx-sender)

;; @desc Increments the counter
;; @param none
(define-public (increment)
  (begin
    (var-set counter (+ (var-get counter) u1))
    (ok (var-get counter))
  )
)

;; [ERROR] L12: SIP-010 Compliance Gap
(define-public (transfer (amount uint) (sender principal) (recipient principal))
  ;; Missing memo parameter for strict SIP-010
  (begin (ok true))
)

;; Admin set function
;; [CRITICAL] L42: Unprotected Admin Function
(define-public (set-admin (new-admin principal))
  (begin
    ;; Missing assert-s! tx-sender == current-admin
    (var-set admin new-admin)
    (ok true)
  )
)
`;

export default function Playground() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [filename, setFilename] = useState("counter.clar");
  const [clarityVersion, setClarityVersion] = useState("Clarity 5");
  const [provider, setProvider] = useState<"gemini" | "venice" | "openai" | "anthropic">("gemini");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [report, setReport] = useState<AuditReport | null>(INITIAL_MOCK_REPORT);
  const [error, setError] = useState<string | null>(null);
  
  // Modals state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCliModalOpen, setIsCliModalOpen] = useState(false);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [viewingFixIndex, setViewingFixIndex] = useState<number | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem(`api_key_${provider}`);
    if (savedKey) setApiKey(savedKey);
    else setApiKey("");
  }, [provider]);

  // Synchronize stacks wallet session on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (isConnected()) {
        const data = getLocalStorage();
        if (data?.addresses?.stx && data.addresses.stx.length > 0) {
          setWalletAddress(data.addresses.stx[0].address);
        }
      }
    }
  }, []);

  const handleKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setApiKey(value);
    if (value) {
      localStorage.setItem(`api_key_${provider}`, value);
    } else {
      localStorage.removeItem(`api_key_${provider}`);
    }
  };

  // Connect stacks wallet connection
  const handleConnectWallet = async () => {
    if (walletAddress) {
      disconnect();
      setWalletAddress(null);
    } else {
      try {
        const result = await connect();
        const stxAddress = result.addresses.find(a => a.symbol === "STX")?.address || result.addresses[0]?.address;
        if (stxAddress) {
          setWalletAddress(stxAddress);
        }
      } catch (err) {
        console.error("Connection failed", err);
      }
    }
  };

  const formatAddress = (addr: string) => {
    if (!addr) return "";
    return `${addr.substring(0, 7)}...${addr.substring(addr.length - 6)}`;
  };

  // Simulate scanning updates
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev < 5 ? prev + 1 : prev));
      }, 1500);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const runScan = async () => {
    setLoading(true);
    setError(null);
    setReport(null);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          provider,
          model: model || undefined,
          apiKey: apiKey || undefined
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to scan the contract.");
      }

      setReport(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred during analysis.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev.toLowerCase()) {
      case "critical":
        return (
          <div className="flex items-center gap-1.5 bg-error/10 border border-error/20 px-2 py-0.5 rounded">
            <div className="w-1.5 h-1.5 rounded-full bg-error"></div>
            <span className="font-label-caps text-label-caps text-error">Access Control</span>
          </div>
        );
      case "high":
      case "medium":
        return (
          <div className="flex items-center gap-1.5 bg-secondary-container/10 border border-secondary-container/20 px-2 py-0.5 rounded">
            <div className="w-1.5 h-1.5 rounded-full bg-secondary-container"></div>
            <span className="font-label-caps text-label-caps text-secondary-container">Standard</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1.5 bg-secondary/10 border border-secondary/20 px-2 py-0.5 rounded">
            <div className="w-1.5 h-1.5 rounded-full bg-secondary"></div>
            <span className="font-label-caps text-label-caps text-secondary">Information</span>
          </div>
        );
    }
  };

  const getCategoryDocLink = (category: string): string => {
    switch (category) {
      case "Integer overflow / underflow":
        return "https://docs.stacks.co/write-smart-contracts/clarity-language/language-functions#arithmetic-operators";
      case "SIP compliance gaps":
        return "https://github.com/stacksgov/sips";
      case "Improper principal checks":
        return "https://docs.stacks.co/write-smart-contracts/principals";
      case "Missing error handling":
        return "https://docs.stacks.co/write-smart-contracts/clarity-language/language-functions#error-handling";
      case "Unprotected admin functions":
        return "https://docs.stacks.co/write-smart-contracts/principals#smart-contract-authorization";
      case "Post-conditions absence":
        return "https://docs.stacks.co/understand-stacks/post-conditions";
      default:
        return "https://docs.stacks.co";
    }
  };

  const getSeverityBorderColor = (sev: string) => {
    switch (sev.toLowerCase()) {
      case "critical": return "border-error hover:border-error/50";
      case "high":
      case "medium": return "border-secondary-container hover:border-secondary-container/50";
      default: return "border-secondary hover:border-secondary/50";
    }
  };

  const getSeverityAccentBar = (sev: string) => {
    switch (sev.toLowerCase()) {
      case "critical": return "bg-error";
      case "high":
      case "medium": return "bg-secondary-container";
      default: return "bg-secondary";
    }
  };

  const getSeverityIcon = (sev: string) => {
    switch (sev.toLowerCase()) {
      case "critical": return <span className="material-symbols-outlined text-error text-[20px]">warning</span>;
      case "high":
      case "medium": return <span className="material-symbols-outlined text-secondary-container text-[20px]">error_outline</span>;
      default: return <span className="material-symbols-outlined text-secondary text-[20px]">info</span>;
    }
  };

  // Security score helper
  const getSecurityScore = () => {
    if (!report) return 100;
    const crit = report.summary.criticalCount || 0;
    const high = report.summary.highCount || 0;
    const med = report.summary.mediumCount || 0;
    
    const penalty = (crit * 25) + (high * 15) + (med * 5);
    const score = Math.max(0, 100 - penalty);
    return score;
  };

  const getScoreRating = (score: number) => {
    if (score >= 90) return "Low Risk";
    if (score >= 70) return "Acceptable Risk";
    return "High Risk";
  };

  const loadingStepsText = [
    "Sending contract to AI analysis engine...",
    "Evaluating integer overflow safety...",
    "Verifying SIP compliance standard...",
    "Validating principal authentication context...",
    "Checking error handles and unwraps...",
    "Finalizing structured JSON safety report..."
  ];

  return (
    <div className="bg-surface-container-lowest text-on-surface font-body-md h-screen w-full flex overflow-hidden relative select-none">
      
      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between bg-surface-container-low border-b border-outline-variant h-14 px-gutter fixed top-0 left-0 w-full z-45 select-none">
        <div className="flex items-center gap-3">
          <Image src={logo} alt="Clarity AI Logo" className="w-8 h-8 object-contain rounded" />
          <span className="font-headline-sm text-headline-sm font-bold text-primary leading-tight">Clarity AI</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="text-on-surface-variant hover:text-on-surface focus:outline-none"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>
      </header>

      {/* Mobile Sidebar Backdrop overlay */}
      {isMobileMenuOpen && (
        <div 
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-48 lg:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <nav className={`w-sidebar_width h-screen fixed left-0 top-0 bg-surface-container-low border-r border-outline-variant flex flex-col py-6 z-50 transition-transform duration-300 lg:translate-x-0 ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        
        {/* Brand Header */}
        <div className="px-6 mb-8">
          <div className="flex items-center gap-3">
            <Image src={logo} alt="C" className="w-8 h-8 object-contain rounded" />
            <div>
              <h1 className="font-headline-md text-headline-md font-bold text-primary leading-tight">Clarity AI</h1>
              <p className="font-label-caps text-label-caps text-on-surface-variant">Auditor v1.0</p>
            </div>
          </div>
        </div>

        {/* Connect Wallet */}
        <div className="px-6 mb-6">
          <button 
            onClick={handleConnectWallet}
            className="w-full py-2 px-3 bg-surface-container-high border border-outline-variant rounded text-primary font-body-md font-medium hover:bg-primary/10 transition-colors flex items-center justify-center gap-2 text-xs truncate"
          >
            <span className="material-symbols-outlined text-[18px]">wallet</span>
            <span>{walletAddress ? formatAddress(walletAddress) : "Connect Wallet"}</span>
          </button>
        </div>

        {/* Primary Navigation Tabs */}
        <div className="flex-1 flex flex-col gap-1 px-2">
          <button className="w-full flex items-center gap-3 text-primary font-bold border-l-2 border-primary bg-primary/10 px-4 py-2 rounded-sm text-left transition-all">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>code</span>
            <span className="font-label-caps text-label-caps">Playground</span>
          </button>
          
          <button 
            onClick={() => setIsCliModalOpen(true)}
            className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors"
          >
            <span className="material-symbols-outlined">terminal</span>
            <span className="font-label-caps text-label-caps">CLI Tooling</span>
          </button>

          <button 
            onClick={() => {
              if (report) {
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
                const downloadAnchor = document.createElement('a');
                downloadAnchor.setAttribute("href", dataStr);
                downloadAnchor.setAttribute("download", `clarity-audit-${report.contract_name || "contract"}.json`);
                document.body.appendChild(downloadAnchor);
                downloadAnchor.click();
                downloadAnchor.remove();
              }
            }}
            disabled={!report}
            className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface disabled:opacity-30 px-4 py-2 text-left transition-colors"
          >
            <span className="material-symbols-outlined">description</span>
            <span className="font-label-caps text-label-caps">Export Report</span>
          </button>

          <button 
            onClick={() => setIsDocsModalOpen(true)}
            className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors"
          >
            <span className="material-symbols-outlined">menu_book</span>
            <span className="font-label-caps text-label-caps">Documentation</span>
          </button>

          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors"
          >
            <span className="material-symbols-outlined">settings</span>
            <span className="font-label-caps text-label-caps">Settings</span>
          </button>
        </div>

        {/* Footer Navigation */}
        <div className="mt-auto flex flex-col gap-1 px-2 pt-4 border-t border-outline-variant/30">
          <Link href="/" className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors">
            <span className="material-symbols-outlined">home</span>
            <span className="font-label-caps text-label-caps">Home Page</span>
          </Link>
          <div className="px-4 py-2 text-[10px] text-outline font-mono text-center select-none uppercase tracking-widest">
            Audit Workspace
          </div>
        </div>
      </nav>

      {/* Main Workspace Area */}
      <main className="ml-0 lg:ml-sidebar_width flex-1 flex flex-col h-screen w-full relative pt-14 lg:pt-0">
        
        {/* Workspace Header */}
        <header className="h-14 border-b border-outline-variant bg-surface-container-low flex items-center justify-between px-6 shrink-0 z-10">
          <div className="flex items-center gap-4">
            <span className="font-headline-sm text-headline-sm text-on-surface">Web Playground</span>
            <span className="px-2 py-0.5 rounded bg-surface-variant text-on-surface-variant font-label-caps text-label-caps">Draft</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold font-mono"
            >
              <span className="material-symbols-outlined text-[18px]">settings</span>
              <span>API Settings</span>
            </button>
          </div>
        </header>

        {/* Split Pane Area */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          
          {/* Left Pane: Code Editor */}
          <section className="w-full lg:w-[55%] border-b lg:border-b-0 lg:border-r border-outline-variant bg-[#161820] flex flex-col h-[400px] lg:h-full overflow-hidden shrink-0">
            
            {/* Editor Toolbar */}
            <div className="h-12 border-b border-outline-variant bg-surface-container-low flex items-center justify-between px-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex items-center bg-surface-container-highest rounded border border-outline-variant px-2 py-1">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant mr-2">description</span>
                  <input 
                    aria-label="Filename" 
                    className="bg-transparent border-none text-on-surface font-code-md text-code-md focus:ring-0 p-0 w-32 focus:outline-none" 
                    type="text" 
                    value={filename}
                    onChange={(e) => setFilename(e.target.value)}
                  />
                </div>
                
                <select 
                  value={clarityVersion}
                  onChange={(e) => setClarityVersion(e.target.value)}
                  className="bg-surface-container-highest border border-outline-variant rounded text-on-surface font-body-md text-body-md px-2 py-1 focus:outline-none"
                >
                  <option>Clarity 5</option>
                  <option>Clarity 6</option>
                </select>
              </div>
              
              <button 
                onClick={runScan}
                disabled={loading || !code.trim()}
                className="bg-[#6366F1] hover:bg-primary-container text-white font-body-md font-medium px-4 py-1.5 rounded transition-colors flex items-center gap-2 text-xs"
              >
                <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                <span>Scan Contract</span>
              </button>
            </div>

            {/* Monaco Editor Container */}
            <div className="flex-1 overflow-hidden bg-[#161820] relative">
              <Editor
                height="100%"
                defaultLanguage="scheme"
                theme="vs-dark"
                value={code}
                onChange={(val) => setCode(val || "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  lineHeight: 22,
                  padding: { top: 12 },
                  scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 }
                }}
              />
            </div>
          </section>

          {/* Right Pane: Analysis & Reports */}
          <section className="w-full lg:w-[45%] bg-surface-container-lowest flex flex-col h-[500px] lg:h-full overflow-hidden relative shrink-0">
            
            {/* Scan Progress Overlay */}
            {loading && (
              <div className="absolute inset-0 bg-surface-container-lowest/85 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-6">
                <div className="relative w-20 h-20 mb-6">
                  <div className="absolute inset-0 rounded-full border border-primary/20 animate-ping"></div>
                  <div className="absolute inset-2 rounded-full border-2 border-secondary/35 animate-pulse"></div>
                  <div className="absolute inset-4 rounded-full border border-primary flex items-center justify-center">
                    <svg className="w-6 h-6 text-primary animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-10" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </div>
                </div>
                <h3 className="text-label-caps text-on-surface tracking-wider uppercase mb-1">
                  Analyzing Clarity Code
                </h3>
                <p className="text-body-md text-secondary font-mono">
                  {loadingStepsText[loadingStep]}
                </p>
              </div>
            )}

            {/* Error display */}
            {!loading && error && (
              <div className="absolute inset-0 bg-surface-container-lowest z-30 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-16 h-16 rounded-full bg-error-container/10 border border-error-container/40 flex items-center justify-center mb-5 text-error text-2xl">
                  🚨
                </div>
                <h3 className="font-headline-sm text-error mb-2">Scan Failed</h3>
                <div className="bg-[#161820] border border-outline-variant p-4 rounded text-left overflow-y-auto max-h-48 max-w-sm">
                  <code className="text-code-md text-error font-mono block whitespace-pre-wrap break-all">
                    {error}
                  </code>
                </div>
                <button 
                  onClick={runScan}
                  className="mt-6 text-xs text-primary hover:underline border-b border-primary/20"
                >
                  Retry Scan
                </button>
              </div>
            )}

            {/* Security Score Summary Bar */}
            {report && (
              <div className="h-16 border-b border-outline-variant bg-surface-container-low flex items-center px-6 shrink-0 justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-primary flex items-center justify-center bg-primary/10">
                    <span className="font-headline-sm text-headline-sm font-bold text-primary">
                      {getSecurityScore()}
                    </span>
                  </div>
                  <div>
                    <p className="font-body-md text-body-md text-on-surface-variant leading-tight">Security Score</p>
                    <p className="font-label-caps text-label-caps text-primary leading-tight">
                      {getScoreRating(getSecurityScore())}
                    </p>
                  </div>
                </div>

                <div className="flex gap-1.5">
                  {report.summary.criticalCount > 0 && (
                    <div className="flex items-center gap-1.5 bg-error/10 border border-error/20 px-2 py-1 rounded">
                      <div className="w-2 h-2 rounded-full bg-error animate-pulse"></div>
                      <span className="font-label-caps text-label-caps text-error">{report.summary.criticalCount} Crit</span>
                    </div>
                  )}
                  {report.summary.mediumCount > 0 && (
                    <div className="flex items-center gap-1.5 bg-secondary-container/10 border border-secondary-container/20 px-2 py-1 rounded">
                      <div className="w-2 h-2 rounded-full bg-secondary-container"></div>
                      <span className="font-label-caps text-label-caps text-secondary-container">{report.summary.mediumCount} Med</span>
                    </div>
                  )}
                  {report.summary.infoCount > 0 && (
                    <div className="flex items-center gap-1.5 bg-secondary/10 border border-secondary/20 px-2 py-1 rounded">
                      <div className="w-2 h-2 rounded-full bg-secondary"></div>
                      <span className="font-label-caps text-label-caps text-secondary">{report.summary.infoCount} Info</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Interactive Findings List */}
            {report && (
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                <h2 className="font-headline-sm text-headline-sm text-on-surface mb-1">Vulnerability Report</h2>
                
                {report.findings.length === 0 ? (
                  <div className="flex-grow flex flex-col items-center justify-center p-8 text-center text-slate-500">
                    <span className="text-3xl mb-2">🎉</span>
                    <p className="text-body-md text-on-surface">No vulnerabilities found!</p>
                    <p className="text-[11px] text-on-surface-variant mt-1">This smart contract complies with Clarity 5 standards.</p>
                  </div>
                ) : (
                  report.findings.map((finding: Finding, index: number) => (
                    <div 
                      key={index} 
                      className={`bg-[#161820] border rounded-lg overflow-hidden relative group transition-colors ${getSeverityBorderColor(finding.severity)}`}
                    >
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${getSeverityAccentBar(finding.severity)}`}></div>
                      <div className="p-4 pl-5 flex flex-col justify-between h-full">
                        
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            {getSeverityIcon(finding.severity)}
                            <h3 className="font-headline-sm text-headline-sm text-on-surface leading-tight">
                              {finding.category}
                            </h3>
                          </div>
                          <span className="font-code-md text-code-md text-outline-variant">L{finding.line_number}</span>
                        </div>
                        
                        <p className="font-body-md text-body-md text-on-surface-variant mb-4 leading-relaxed">
                          {finding.description}
                        </p>
                        
                        <div className="flex items-center justify-between mt-auto pt-2 border-t border-outline-variant/10">
                          <div className="flex items-center gap-4">
                            {getSeverityBadge(finding.severity)}
                            <a 
                              href={getCategoryDocLink(finding.category)}
                              target="_blank" 
                              rel="noreferrer"
                              className="text-on-surface-variant hover:text-primary text-xs font-mono flex items-center gap-1 transition-colors"
                            >
                              <span>Docs</span>
                              <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                            </a>
                          </div>
                          
                          <button 
                            onClick={() => setViewingFixIndex(index)}
                            className="text-primary hover:text-primary-fixed font-body-md text-body-md font-medium flex items-center gap-1"
                          >
                            View Fix <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                          </button>
                        </div>

                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

        </div>
      </main>

      {/* OVERLAY 1: Settings Modal (Elevation Level 2) */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center border-b border-outline-variant/30 pb-3">
              <h3 className="font-headline-sm text-primary uppercase tracking-wider flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">settings</span>
                <span>API Settings</span>
              </h3>
              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="text-on-surface-variant hover:text-on-surface focus:outline-none"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-label-caps text-on-surface-variant uppercase tracking-wider mb-1.5">
                  LLM Provider
                </label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as "gemini" | "venice" | "openai" | "anthropic")}
                  className="w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded py-2 px-3 text-body-md text-on-surface focus:outline-none"
                >
                  <option value="gemini">Gemini API (Recommended)</option>
                  <option value="venice">Venice AI (Voucher)</option>
                  <option value="openai">OpenAI GPT</option>
                  <option value="anthropic">Anthropic Claude</option>
                </select>
              </div>

              <div>
                <label className="block text-label-caps text-on-surface-variant uppercase tracking-wider mb-1.5">
                  Model Override (Optional)
                </label>
                <input
                  type="text"
                  placeholder={
                    provider === "gemini" ? "gemini-1.5-pro" :
                    provider === "venice" ? "llama-3.3-70b-instruct" : 
                    provider === "openai" ? "gpt-4o-mini" : "claude-3-haiku-20240307"
                  }
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded py-2 px-3 text-body-md text-on-surface focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-label-caps text-on-surface-variant uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>API Key Override (Optional)</span>
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="text-secondary text-[10px] uppercase font-bold"
                  >
                    {showKey ? "Hide" : "Show"}
                  </button>
                </label>
                <input
                  type={showKey ? "text" : "password"}
                  placeholder={`Enter your ${provider} key`}
                  value={apiKey}
                  onChange={handleKeyChange}
                  className="w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded py-2 px-3 text-body-md text-on-surface focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={() => setIsSettingsOpen(false)}
              className="mt-4 w-full bg-primary-container text-on-primary-container hover:bg-primary py-2.5 rounded font-label-caps text-label-caps tracking-wider transition-colors focus:outline-none"
            >
              Save Configuration
            </button>

          </div>
        </div>
      )}

      {/* OVERLAY 2: View Fix Details Modal (Elevation Level 2) */}
      {viewingFixIndex !== null && report && report.findings[viewingFixIndex] && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-2xl w-full shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center border-b border-outline-variant/30 pb-3">
              <h3 className="font-headline-sm text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-error">warning</span>
                <span>Remediation Strategy</span>
              </h3>
              <button 
                onClick={() => setViewingFixIndex(null)}
                className="text-on-surface-variant hover:text-on-surface focus:outline-none"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-4 text-left">
              <div>
                <span className="text-label-caps text-outline uppercase block mb-1">Issue Category</span>
                <h4 className="font-headline-sm text-on-surface">{report.findings[viewingFixIndex].category}</h4>
              </div>

              <div>
                <span className="text-label-caps text-outline uppercase block mb-1">Vulnerability Description</span>
                <p className="text-body-md text-on-surface-variant bg-surface-container p-3 rounded border border-outline-variant/30 leading-relaxed">
                  {report.findings[viewingFixIndex].description}
                </p>
              </div>

              <div>
                <span className="text-label-caps text-outline uppercase block mb-1">Recommended Correction</span>
                <div className="bg-surface-container-lowest border border-outline-variant p-3 rounded overflow-x-auto">
                  <pre className="text-code-md text-tertiary font-mono whitespace-pre leading-relaxed">
                    {report.findings[viewingFixIndex].recommendation}
                  </pre>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-4 border-t border-outline-variant/20 pt-3">
              <button 
                onClick={() => setViewingFixIndex(null)}
                className="bg-surface-container border border-outline-variant hover:border-primary text-on-surface font-label-caps text-label-caps px-4 py-2 rounded transition-colors focus:outline-none"
              >
                Dismiss
              </button>
            </div>

          </div>
        </div>
      )}

      {/* OVERLAY 3: CLI Tooling Docs Modal */}
      {isCliModalOpen && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center border-b border-outline-variant/30 pb-3">
              <h3 className="font-headline-sm text-primary flex items-center gap-2 uppercase tracking-wider">
                <span className="material-symbols-outlined text-[20px]">terminal</span>
                <span>CLI Tooling Installation</span>
              </h3>
              <button 
                onClick={() => setIsCliModalOpen(false)}
                className="text-on-surface-variant hover:text-on-surface focus:outline-none"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-3 font-mono text-left select-text">
              <span className="text-label-caps text-outline uppercase tracking-wider">1. Install Package globally</span>
              <div className="bg-surface-container-lowest border border-outline-variant p-3 rounded text-code-md text-white">
                npm install -g clarity-audit
              </div>

              <span className="text-label-caps text-outline uppercase tracking-wider mt-2">2. Export API Key (e.g. Gemini)</span>
              <div className="bg-surface-container-lowest border border-outline-variant p-3 rounded text-code-md text-white">
                export GEMINI_API_KEY=&quot;your_api_key_here&quot;
              </div>

              <span className="text-label-caps text-outline uppercase tracking-wider mt-2">3. Scan Contract File</span>
              <div className="bg-surface-container-lowest border border-outline-variant p-3 rounded text-code-md text-white font-semibold text-cyan-300">
                clarity-audit test-contract.clar --pretty
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button 
                onClick={() => setIsCliModalOpen(false)}
                className="bg-surface-container border border-outline-variant hover:border-primary text-on-surface font-label-caps text-label-caps px-4 py-2 rounded transition-colors focus:outline-none"
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}

      {/* OVERLAY 4: Documentation Modal */}
      {isDocsModalOpen && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center border-b border-outline-variant/30 pb-3">
              <h3 className="font-headline-sm text-primary flex items-center gap-2 uppercase tracking-wider">
                <span className="material-symbols-outlined text-[20px]">menu_book</span>
                <span>Vulnerability Taxonomy</span>
              </h3>
              <button 
                onClick={() => setIsDocsModalOpen(false)}
                className="text-on-surface-variant hover:text-on-surface focus:outline-none"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-3 text-left text-xs max-h-96 overflow-y-auto pr-2">
              <div className="border-b border-outline-variant/20 pb-2">
                <h4 className="font-semibold text-primary">1. Integer Overflow / Underflow</h4>
                <p className="text-on-surface-variant">Pattern matching on raw unsigned arithmetic operations without range assertions or guards in Clarity.</p>
              </div>
              <div className="border-b border-outline-variant/20 pb-2">
                <h4 className="font-semibold text-primary">2. SIP Compliance Gaps</h4>
                <p className="text-on-surface-variant">Checking required signature definitions for standard tokens traits such as SIP-009, SIP-010, and SIP-013.</p>
              </div>
              <div className="border-b border-outline-variant/20 pb-2">
                <h4 className="font-semibold text-primary">3. Improper Principal Checks</h4>
                <p className="text-on-surface-variant">Flagging the dangerous usage of &apos;tx-sender&apos; in administrative endpoints vulnerable to malicious phishing callbacks.</p>
              </div>
              <div className="border-b border-outline-variant/20 pb-2">
                <h4 className="font-semibold text-primary">4. Missing Error Handling</h4>
                <p className="text-on-surface-variant">Verifying check conditions like &apos;unwrap!&apos; statements enforce clear, documented error response variables.</p>
              </div>
              <div className="border-b border-outline-variant/20 pb-2">
                <h4 className="font-semibold text-primary">5. Unprotected Admin Functions</h4>
                <p className="text-on-surface-variant">Validating public endpoints performing state modification verify transaction calling rights.</p>
              </div>
              <div>
                <h4 className="font-semibold text-primary">6. Post-Conditions Absence</h4>
                <p className="text-on-surface-variant">Detecting STX or token transfers lacking validation checks or matching post-condition configurations.</p>
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button 
                onClick={() => setIsDocsModalOpen(false)}
                className="bg-surface-container border border-outline-variant hover:border-primary text-on-surface font-label-caps text-label-caps px-4 py-2 rounded transition-colors focus:outline-none"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
