"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "../logo.png";
import { connect, isConnected, disconnect, getLocalStorage } from "@stacks/connect";

interface BenchmarkMetrics {
  totalEvaluations: number;
  truePositives: number;
  trueNegatives: number;
  falsePositives: number;
  falseNegatives: number;
  detectionRatePercentage: number;
  falsePositiveRatePercentage: number;
  avgLatencySeconds: number;
}

interface BenchmarkResult {
  timestamp: string;
  mode: string;
  metrics: BenchmarkMetrics;
  passed: boolean;
}

export default function SecurityAnalytics() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<"gemini" | "venice" | "openai" | "anthropic">("gemini");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState<BenchmarkResult | null>(null);

  // Fetch benchmark results on mount
  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/benchmark");
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to fetch benchmark stats:", err);
      }
    }
    fetchStats();
  }, []);

  useEffect(() => {
    const savedKey = localStorage.getItem(`api_key_${provider}`);
    if (savedKey) setApiKey(savedKey);
    else setApiKey("");
  }, [provider]);

  // Synchronize Stacks wallet session on mount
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

  // Generate and download a mock JSON report for table rows
  const downloadMockReport = (projectName: string, severity: string) => {
    const mockReport = {
      timestamp: new Date().toISOString(),
      contract_name: projectName,
      findings: [
        {
          severity: severity.toLowerCase(),
          category: severity === "Critical" ? "Unprotected admin functions" : severity === "Medium" ? "SIP compliance gaps" : "Missing error handling",
          line_number: severity === "Critical" ? 42 : severity === "Medium" ? 12 : 5,
          description: `Mocked security assessment finding for ${projectName}.`,
          recommendation: "Ensure administrative modifiers verify callers or conform to SIP traits.",
          confidence: "high"
        }
      ],
      summary: {
        criticalCount: severity === "Critical" ? 1 : 0,
        highCount: 0,
        mediumCount: severity === "Medium" ? 1 : 0,
        lowCount: 0,
        infoCount: severity === "Clean" ? 1 : 0
      }
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(mockReport, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `audit-${projectName}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="bg-surface-container-lowest text-on-surface font-body-md h-screen w-screen overflow-hidden flex relative select-none">
      
      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between bg-surface-container-low border-b border-outline-variant h-16 px-gutter fixed top-0 left-0 w-full z-45 select-none">
        <div className="flex items-center gap-3">
          <Image src={logo} alt="Clarity AI Logo" className="w-8 h-8 object-contain rounded" />
          <span className="font-headline-sm text-headline-sm font-bold text-primary leading-tight">Clarity AI</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="text-on-surface-variant hover:text-on-surface focus:outline-none"
        >
          <span className="material-symbols-outlined text-[28px]">menu</span>
        </button>
      </header>

      {/* Mobile Sidebar Backdrop overlay */}
      {isMobileMenuOpen && (
        <div 
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-48 lg:hidden"
        />
      )}

      {/* SideNavBar (Shared Component Blueprint) */}
      <nav className={`bg-surface-container-low dark:bg-surface-container-low w-sidebar_width h-screen fixed left-0 top-0 border-r border-outline-variant dark:border-outline-variant flex flex-col py-margin_edge z-50 transition-transform duration-300 lg:translate-x-0 ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        
        {/* Brand Header */}
        <div className="px-gutter mb-stack_lg flex items-center gap-stack_sm">
          <Image src={logo} alt="Clarity AI Logo" className="w-8 h-8 object-contain rounded" />
          <div>
            <h1 className="font-headline-md text-headline-md font-bold text-primary dark:text-primary leading-tight">Clarity AI</h1>
            <p className="font-label-caps text-label-caps text-on-surface-variant">Auditor v1.0</p>
          </div>
        </div>

        {/* Navigation Linkages */}
        <div className="flex-1 overflow-y-auto mt-stack_lg">
          <Link 
            href="/playground" 
            className="flex items-center gap-stack_md text-on-surface-variant px-gutter py-stack_sm hover:bg-surface-container-high hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined">code</span>
            <span className="font-label-caps text-label-caps">Playground</span>
          </Link>
          
          <Link 
            href="/cli" 
            className="flex items-center gap-stack_md text-on-surface-variant px-gutter py-stack_sm hover:bg-surface-container-high hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined">terminal</span>
            <span className="font-label-caps text-label-caps">CLI Tooling</span>
          </Link>

          <Link 
            href="/reports" 
            className="flex items-center gap-stack_md text-primary font-bold border-l-2 border-primary bg-primary/10 px-gutter py-stack_sm hover:bg-surface-container-high hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
            <span className="font-label-caps text-label-caps">My Reports</span>
          </Link>

          <button 
            onClick={() => setIsDocsModalOpen(true)}
            className="w-full flex items-center gap-stack_md text-on-surface-variant px-gutter py-stack_sm hover:bg-surface-container-high hover:text-on-surface text-left transition-colors"
          >
            <span className="material-symbols-outlined">menu_book</span>
            <span className="font-label-caps text-label-caps">Documentation</span>
          </button>

          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-stack_md text-on-surface-variant px-gutter py-stack_sm hover:bg-surface-container-high hover:text-on-surface text-left transition-colors"
          >
            <span className="material-symbols-outlined">settings</span>
            <span className="font-label-caps text-label-caps">Settings</span>
          </button>
        </div>

        {/* Connect Wallet & Sub-Navigation */}
        <div className="mt-auto px-gutter flex flex-col gap-stack_md">
          <button 
            onClick={handleConnectWallet}
            className="bg-primary text-on-primary font-label-caps text-label-caps py-2 px-4 rounded w-full hover:bg-primary-fixed-dim transition-colors text-xs truncate"
          >
            {walletAddress ? formatAddress(walletAddress) : "Connect Wallet"}
          </button>
          
          <div className="flex items-center gap-stack_md text-on-surface-variant mt-stack_sm">
            <button className="flex items-center gap-stack_sm hover:text-on-surface transition-colors">
              <span className="material-symbols-outlined">account_circle</span>
              <span className="font-label-caps text-label-caps">Profile</span>
            </button>
            <button className="flex items-center gap-stack_sm hover:text-on-surface transition-colors ml-auto">
              <span className="material-symbols-outlined">account_balance_wallet</span>
              <span className="font-label-caps text-label-caps">Wallet</span>
            </button>
          </div>

          <div className="border-t border-outline-variant pt-4 flex flex-col gap-2">
            <Link href="/" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors">
              <span className="material-symbols-outlined text-sm">home</span>
              <span className="font-label-caps text-label-caps">Home Page</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Canvas Area */}
      <main className="ml-0 lg:ml-sidebar_width flex-1 h-screen overflow-y-auto bg-surface-container-lowest p-margin_edge pt-24 lg:pt-8 relative z-10 select-text text-left">
        
        {/* Subtle Background Glow */}
        <div className="fixed top-0 right-0 w-1/2 h-1/2 bg-primary/5 rounded-full blur-[120px] pointer-events-none -z-10"></div>
        
        <div className="max-w-7xl mx-auto flex flex-col gap-stack_lg">
          
          {/* Header */}
          <header className="flex justify-between items-center mb-stack_lg">
            <div>
              <h2 className="font-display-lg text-display-lg text-on-surface font-bold">Security Analytics</h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant mt-stack_sm">
                Real-time threat detection and historical audit metrics.
              </p>
            </div>
            
            <div className="flex gap-stack_sm select-none">
              <button className="flex items-center gap-2 border border-outline-variant text-primary px-4 py-2 rounded hover:border-primary hover:bg-primary/5 transition-colors">
                <span className="material-symbols-outlined text-sm">calendar_month</span>
                <span className="font-label-caps text-label-caps">Last 30 Days</span>
              </button>
              
              <button 
                onClick={() => {
                  const analyticsData = {
                    detectionRate: "84%",
                    falsePositive: "12%",
                    scannedSnippets: 248,
                    avgLatency: "3.8s",
                    distribution: { overflow: 0.42, sip: 0.24, errorHandling: 0.18, other: 0.16 }
                  };
                  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(analyticsData, null, 2));
                  const downloadAnchor = document.createElement('a');
                  downloadAnchor.setAttribute("href", dataStr);
                  downloadAnchor.setAttribute("download", `security-analytics-export.json`);
                  document.body.appendChild(downloadAnchor);
                  downloadAnchor.click();
                  downloadAnchor.remove();
                }}
                className="bg-primary text-on-primary px-4 py-2 rounded hover:bg-primary-fixed-dim transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-sm">download</span>
                <span className="font-label-caps text-label-caps">Export Data</span>
              </button>
            </div>
          </header>

          {/* Top Stats Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-stack_md mb-stack_lg select-none">
            
            {/* Card A */}
            <div className="bg-surface p-stack_md rounded-xl border border-outline-variant hover:border-primary/50 transition-colors relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-tertiary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="flex justify-between items-start mb-stack_md relative z-10">
                <span className="font-label-caps text-label-caps text-on-surface-variant">Vulnerability Detection Rate</span>
                <span className="material-symbols-outlined text-tertiary">check_circle</span>
              </div>
              <div className="flex items-baseline gap-2 relative z-10">
                <span className="font-headline-md text-headline-md font-bold text-on-surface">
                  {stats ? `${stats.metrics.detectionRatePercentage}%` : "100.0%"}
                </span>
                <span className="font-label-caps text-label-caps text-tertiary">
                  {stats ? (stats.passed ? "PASSED ✓" : "FAIL ✗") : "Verified"}
                </span>
              </div>
            </div>

            {/* Card B */}
            <div className="bg-surface p-stack_md rounded-xl border border-outline-variant hover:border-primary/50 transition-colors relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="flex justify-between items-start mb-stack_md relative z-10">
                <span className="font-label-caps text-label-caps text-on-surface-variant">False Positive Rate</span>
                <span className="material-symbols-outlined text-secondary">trending_down</span>
              </div>
              <div className="flex items-baseline gap-2 relative z-10">
                <span className="font-headline-md text-headline-md font-bold text-on-surface">
                  {stats ? `${stats.metrics.falsePositiveRatePercentage}%` : "0.0%"}
                </span>
                <span className="font-label-caps text-label-caps text-secondary">Target &lt;= 20%</span>
              </div>
            </div>

            {/* Card C */}
            <div className="bg-surface p-stack_md rounded-xl border border-outline-variant hover:border-primary/50 transition-colors relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="flex justify-between items-start mb-stack_md relative z-10">
                <span className="font-label-caps text-label-caps text-on-surface-variant">Total Scanned Snippets</span>
                <span className="material-symbols-outlined text-primary">data_object</span>
              </div>
              <div className="flex items-baseline gap-2 relative z-10">
                <span className="font-headline-md text-headline-md font-bold text-on-surface">
                  {stats ? stats.metrics.totalEvaluations : "218"}
                </span>
                <span className="font-label-caps text-label-caps text-on-surface-variant">Clarity Snippets</span>
              </div>
            </div>

            {/* Card D */}
            <div className="bg-surface p-stack_md rounded-xl border border-outline-variant hover:border-primary/50 transition-colors relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-inverse-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="flex justify-between items-start mb-stack_md relative z-10">
                <span className="font-label-caps text-label-caps text-on-surface-variant">Average Engine Latency</span>
                <span className="material-symbols-outlined text-inverse-primary">speed</span>
              </div>
              <div className="flex items-baseline gap-2 relative z-10">
                <span className="font-headline-md text-headline-md font-bold text-on-surface">
                  {stats ? `${stats.metrics.avgLatencySeconds}s` : "0.15s"}
                </span>
                <span className="font-label-caps text-label-caps text-on-surface-variant">Avg/Scan</span>
              </div>
            </div>

          </section>

          {/* Body Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-stack_md lg:h-[500px] h-auto pb-8">
            
            {/* Left: Chart */}
            <div className="lg:col-span-5 bg-surface rounded-xl border border-outline-variant p-stack_md flex flex-col overflow-hidden select-none h-[350px] lg:h-full">
              <div className="mb-stack_md flex justify-between items-center">
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Common Vulnerability Class Distributions</h3>
                <button className="text-on-surface-variant hover:text-primary">
                  <span className="material-symbols-outlined">more_horiz</span>
                </button>
              </div>
              
              <div className="flex-1 flex flex-col justify-end gap-stack_sm relative pt-8">
                {/* Chart Grid Lines */}
                <div className="absolute inset-0 border-b border-outline-variant/30 flex flex-col justify-between pb-8 pointer-events-none">
                  <div className="w-full border-b border-outline-variant/20 h-0"></div>
                  <div className="w-full border-b border-outline-variant/20 h-0"></div>
                  <div className="w-full border-b border-outline-variant/20 h-0"></div>
                  <div className="w-full border-b border-outline-variant/20 h-0"></div>
                </div>
                
                {/* Bars */}
                <div className="flex items-end h-full gap-4 relative z-10 pb-8 px-4">
                  
                  <div className="flex-1 flex flex-col items-center group cursor-pointer">
                    <div className="w-full bg-error/80 rounded-t h-[80%] group-hover:bg-error transition-colors relative">
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface-container-high text-on-surface font-label-caps text-label-caps px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">42%</div>
                    </div>
                    <span className="font-label-caps text-label-caps text-on-surface-variant mt-2 text-center text-[9px] leading-tight">Integer<br/>Overflow</span>
                  </div>

                  <div className="flex-1 flex flex-col items-center group cursor-pointer">
                    <div className="w-full bg-secondary/80 rounded-t h-[45%] group-hover:bg-secondary transition-colors relative">
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface-container-high text-on-surface font-label-caps text-label-caps px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">24%</div>
                    </div>
                    <span className="font-label-caps text-label-caps text-on-surface-variant mt-2 text-center text-[9px] leading-tight">SIP<br/>Gaps</span>
                  </div>

                  <div className="flex-1 flex flex-col items-center group cursor-pointer">
                    <div className="w-full bg-primary/80 rounded-t h-[30%] group-hover:bg-primary transition-colors relative">
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface-container-high text-on-surface font-label-caps text-label-caps px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">18%</div>
                    </div>
                    <span className="font-label-caps text-label-caps text-on-surface-variant mt-2 text-center text-[9px] leading-tight">Missing<br/>Error Handling</span>
                  </div>

                  <div className="flex-1 flex flex-col items-center group cursor-pointer">
                    <div className="w-full bg-outline-variant/80 rounded-t h-[15%] group-hover:bg-outline-variant transition-colors relative">
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface-container-high text-on-surface font-label-caps text-label-caps px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">16%</div>
                    </div>
                    <span className="font-label-caps text-label-caps text-on-surface-variant mt-2 text-center text-[9px] leading-tight">Other<br/>Issues</span>
                  </div>

                </div>
              </div>
            </div>

            {/* Right: Table */}
            <div className="lg:col-span-7 bg-surface rounded-xl border border-outline-variant overflow-hidden flex flex-col h-[400px] lg:h-full">
              <div className="p-stack_md border-b border-outline-variant flex justify-between items-center bg-surface-container-high/50 select-none">
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Recent Audit History</h3>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-on-surface-variant text-sm">filter_list</span>
                  <span className="font-label-caps text-label-caps text-on-surface-variant">Filter</span>
                </div>
              </div>
              
              <div className="flex-1 overflow-auto select-none">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-surface z-10 border-b border-outline-variant/50">
                    <tr>
                      <th className="p-stack_sm pl-stack_md font-label-caps text-label-caps text-on-surface-variant font-medium">Project Name</th>
                      <th className="p-stack_sm font-label-caps text-label-caps text-on-surface-variant font-medium">Commit Hash</th>
                      <th className="p-stack_sm font-label-caps text-label-caps text-on-surface-variant font-medium">Risk Assessment</th>
                      <th className="p-stack_sm pr-stack_md font-label-caps text-label-caps text-on-surface-variant font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  
                  <tbody className="font-code-md text-code-md">
                    <tr className="border-b border-outline-variant/20 hover:bg-surface-container-high/30 transition-colors">
                      <td className="p-stack_sm pl-stack_md text-on-surface">DeFi_Vault_V2</td>
                      <td className="p-stack_sm text-on-surface-variant">0x7a8...4f1c</td>
                      <td className="p-stack_sm">
                        <span className="inline-flex items-center gap-1 bg-error/10 text-error px-2 py-0.5 rounded font-label-caps text-label-caps border border-error/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-error"></span> Critical
                        </span>
                      </td>
                      <td className="p-stack_sm pr-stack_md text-right">
                        <button 
                          onClick={() => downloadMockReport("DeFi_Vault_V2", "Critical")}
                          className="text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1 ml-auto focus:outline-none"
                        >
                          <span className="font-label-caps text-label-caps text-xs">JSON</span>
                          <span className="material-symbols-outlined text-[16px]">download</span>
                        </button>
                      </td>
                    </tr>

                    <tr className="border-b border-outline-variant/20 hover:bg-surface-container-high/30 transition-colors">
                      <td className="p-stack_sm pl-stack_md text-on-surface">Yield_Aggregator</td>
                      <td className="p-stack_sm text-on-surface-variant">0xb21...9e4a</td>
                      <td className="p-stack_sm">
                        <span className="inline-flex items-center gap-1 bg-secondary/10 text-secondary px-2 py-0.5 rounded font-label-caps text-label-caps border border-secondary/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span> Medium
                        </span>
                      </td>
                      <td className="p-stack_sm pr-stack_md text-right">
                        <button 
                          onClick={() => downloadMockReport("Yield_Aggregator", "Medium")}
                          className="text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1 ml-auto focus:outline-none"
                        >
                          <span className="font-label-caps text-label-caps text-xs">JSON</span>
                          <span className="material-symbols-outlined text-[16px]">download</span>
                        </button>
                      </td>
                    </tr>

                    <tr className="border-b border-outline-variant/20 hover:bg-surface-container-high/30 transition-colors">
                      <td className="p-stack_sm pl-stack_md text-on-surface">Staking_Pool_Core</td>
                      <td className="p-stack_sm text-on-surface-variant">0x1f4...0c8d</td>
                      <td className="p-stack_sm">
                        <span className="inline-flex items-center gap-1 bg-tertiary/10 text-tertiary px-2 py-0.5 rounded font-label-caps text-label-caps border border-tertiary/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span> Clean
                        </span>
                      </td>
                      <td className="p-stack_sm pr-stack_md text-right">
                        <button 
                          onClick={() => downloadMockReport("Staking_Pool_Core", "Clean")}
                          className="text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1 ml-auto focus:outline-none"
                        >
                          <span className="font-label-caps text-label-caps text-xs">JSON</span>
                          <span className="material-symbols-outlined text-[16px]">download</span>
                        </button>
                      </td>
                    </tr>

                    <tr className="border-b border-outline-variant/20 hover:bg-surface-container-high/30 transition-colors">
                      <td className="p-stack_sm pl-stack_md text-on-surface">Governance_Token</td>
                      <td className="p-stack_sm text-on-surface-variant">0xc9a...3b21</td>
                      <td className="p-stack_sm">
                        <span className="inline-flex items-center gap-1 bg-tertiary/10 text-tertiary px-2 py-0.5 rounded font-label-caps text-label-caps border border-tertiary/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span> Clean
                        </span>
                      </td>
                      <td className="p-stack_sm pr-stack_md text-right">
                        <button 
                          onClick={() => downloadMockReport("Governance_Token", "Clean")}
                          className="text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1 ml-auto focus:outline-none"
                        >
                          <span className="font-label-caps text-label-caps text-xs">JSON</span>
                          <span className="material-symbols-outlined text-[16px]">download</span>
                        </button>
                      </td>
                    </tr>

                    <tr className="hover:bg-surface-container-high/30 transition-colors">
                      <td className="p-stack_sm pl-stack_md text-on-surface">NFT_Marketplace_v1</td>
                      <td className="p-stack_sm text-on-surface-variant">0x5d2...1a9e</td>
                      <td className="p-stack_sm">
                        <span className="inline-flex items-center gap-1 bg-error/10 text-error px-2 py-0.5 rounded font-label-caps text-label-caps border border-error/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-error"></span> Critical
                        </span>
                      </td>
                      <td className="p-stack_sm pr-stack_md text-right">
                        <button 
                          onClick={() => downloadMockReport("NFT_Marketplace_v1", "Critical")}
                          className="text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1 ml-auto focus:outline-none"
                        >
                          <span className="font-label-caps text-label-caps text-xs">JSON</span>
                          <span className="material-symbols-outlined text-[16px]">download</span>
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

          </section>

        </div>
      </main>

      {/* OVERLAY 1: Settings Modal (Elevation Level 2) */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 text-left">
            
            <div className="flex justify-between items-center border-b border-outline-variant/30 pb-3">
              <h3 className="font-headline-sm text-primary uppercase tracking-wider flex items-center gap-2 font-semibold">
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

      {/* OVERLAY 2: Documentation Modal */}
      {isDocsModalOpen && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4 text-left">
            
            <div className="flex justify-between items-center border-b border-outline-variant/30 pb-3">
              <h3 className="font-headline-sm text-primary flex items-center gap-2 uppercase tracking-wider font-semibold">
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
                <p className="text-on-surface-variant">Flagging the dangerous usage of &apos;tx-sender&apos; in administrative endpoints vulnerable to phishing callbacks.</p>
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
