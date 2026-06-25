"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "../logo.png";
import { connect, isConnected, disconnect, getLocalStorage } from "@stacks/connect";

export default function CliTooling() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<"gemini" | "venice" | "openai" | "anthropic">("gemini");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // States to track copy animations
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [copiedScan, setCopiedScan] = useState(false);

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

  const copyToClipboard = (text: string, type: "install" | "scan") => {
    navigator.clipboard.writeText(text);
    if (type === "install") {
      setCopiedInstall(true);
      setTimeout(() => setCopiedInstall(false), 2000);
    } else {
      setCopiedScan(true);
      setTimeout(() => setCopiedScan(false), 2000);
    }
  };

  return (
    <div className="bg-surface-container-lowest text-on-surface font-body-md h-screen overflow-hidden flex relative select-none">
      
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

      {/* SideNavBar */}
      <aside className={`bg-surface-container-low w-sidebar_width h-screen fixed left-0 top-0 border-r border-outline-variant flex flex-col py-6 z-50 transition-transform duration-300 lg:translate-x-0 ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        
        {/* Header/Brand */}
        <div className="px-6 mb-8 flex items-center gap-3">
          <Image src={logo} alt="Clarity AI Logo" className="w-8 h-8 object-contain rounded" />
          <div>
            <h1 className="font-headline-md text-headline-md font-bold text-primary leading-tight">Clarity AI</h1>
            <p className="font-label-caps text-label-caps text-on-surface-variant">Auditor v1.0</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex-1 flex flex-col gap-1 px-2">
          <Link href="/playground" className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors">
            <span className="material-symbols-outlined">code</span>
            <span className="font-body-md text-body-md">Playground</span>
          </Link>
          
          <button className="w-full flex items-center gap-3 text-primary font-bold border-l-2 border-primary bg-primary/10 px-4 py-2 rounded-sm text-left transition-all">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>terminal</span>
            <span className="font-body-md text-body-md">CLI Tooling</span>
          </button>

          <Link href="/reports" className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors">
            <span className="material-symbols-outlined">description</span>
            <span className="font-body-md text-body-md">My Reports</span>
          </Link>

          <button 
            onClick={() => setIsDocsModalOpen(true)}
            className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors"
          >
            <span className="material-symbols-outlined">menu_book</span>
            <span className="font-body-md text-body-md">Documentation</span>
          </button>

          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface px-4 py-2 text-left transition-colors"
          >
            <span className="material-symbols-outlined">settings</span>
            <span className="font-body-md text-body-md">Settings</span>
          </button>
        </nav>

        {/* Connect Wallet & Footer */}
        <div className="px-6 mt-auto flex flex-col gap-4">
          <button 
            onClick={handleConnectWallet}
            className="w-full py-2 bg-inverse-primary text-on-primary font-headline-sm text-headline-sm rounded border border-primary/20 hover:bg-primary transition-colors flex items-center justify-center gap-2 text-xs truncate"
          >
            <span className="material-symbols-outlined text-sm">link</span>
            <span>{walletAddress ? formatAddress(walletAddress) : "Connect Wallet"}</span>
          </button>
          
          <div className="border-t border-outline-variant pt-4 flex flex-col gap-2">
            <Link href="/" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors">
              <span className="material-symbols-outlined text-sm">home</span>
              <span className="font-label-caps text-label-caps">Home Page</span>
            </Link>
            <div className="text-[10px] text-outline font-mono text-center select-none uppercase tracking-widest mt-1">
              CLI WORKSPACE
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow ml-0 lg:ml-sidebar_width h-screen overflow-y-auto bg-surface-container-lowest p-8 lg:p-12 pt-24 lg:pt-12 relative z-10 select-text">
        
        {/* Subtle Background Glow */}
        <div className="fixed top-0 right-0 w-1/2 h-1/2 bg-primary/5 rounded-full blur-[120px] pointer-events-none -z-10"></div>
        
        <div className="max-w-5xl mx-auto flex flex-col gap-8">
          
          {/* Header */}
          <header className="mb-4 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-surface-container-high border border-outline-variant rounded-full mb-6 select-none">
              <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
              <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider text-[10px]">
                v1.2 CLI Available
              </span>
            </div>
            
            <h2 className="font-display-lg text-display-lg font-bold text-on-surface mb-4 leading-tight">
              CLI Tooling &amp; Workflows
            </h2>
            
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-3xl leading-relaxed">
              Automate your pre-audit scans natively inside your local Clarinet development environment. Integrate deep security checks directly into your CI/CD pipeline before deploying to testnet.
            </p>
          </header>

          {/* Bento Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Column 1: Installation & Usage (Spans 7 cols) */}
            <div className="lg:col-span-7 flex flex-col gap-6 text-left">
              
              {/* Card: Installation */}
              <section className="bg-surface-container-high border border-outline-variant rounded-xl p-6 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-primary/50 group-hover:bg-primary transition-colors"></div>
                <div className="flex items-center gap-3 mb-4 select-none">
                  <span className="material-symbols-outlined text-primary">download</span>
                  <h3 className="font-headline-md text-headline-md font-semibold text-on-surface">Installation</h3>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant mb-4 leading-relaxed">
                  Install the Clarity Auditor CLI globally via npm to access the analysis engine from any directory.
                </p>
                
                <div className="relative bg-surface-container-lowest border border-outline-variant rounded-lg p-4 group/code">
                  <code className="font-code-md text-code-md text-primary-fixed-dim">
                    <span className="text-secondary-fixed">npm</span> install -g clarity-audit
                  </code>
                  <button 
                    onClick={() => copyToClipboard("npm install -g clarity-audit", "install")}
                    className="absolute top-1/2 -translate-y-1/2 right-4 text-outline hover:text-on-surface md:opacity-0 group-hover/code:opacity-100 transition-opacity focus:outline-none" 
                    title="Copy to clipboard"
                  >
                    <span className="material-symbols-outlined text-sm">
                      {copiedInstall ? "check" : "content_copy"}
                    </span>
                  </button>
                </div>
              </section>

              {/* Card: Quick Scan */}
              <section className="bg-surface-container-high border border-outline-variant rounded-xl p-6 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-secondary/50 group-hover:bg-secondary transition-colors"></div>
                <div className="flex items-center gap-3 mb-4 select-none">
                  <span className="material-symbols-outlined text-secondary">bolt</span>
                  <h3 className="font-headline-md text-headline-md font-semibold text-on-surface">Run a Scan</h3>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant mb-4 leading-relaxed">
                  Analyze a specific Clarity smart contract and output the findings in structured JSON for pipeline integration.
                </p>
                
                <div className="relative bg-surface-container-lowest border border-outline-variant rounded-lg p-4 group/code">
                  <code className="font-code-md text-code-md text-primary-fixed-dim break-all">
                    <span className="text-secondary-fixed">clarity-audit</span> scan ./contracts/defi-vault.clar --json
                  </code>
                  <button 
                    onClick={() => copyToClipboard("clarity-audit scan ./contracts/defi-vault.clar --json", "scan")}
                    className="absolute top-1/2 -translate-y-1/2 right-4 text-outline hover:text-on-surface md:opacity-0 group-hover/code:opacity-100 transition-opacity focus:outline-none" 
                    title="Copy to clipboard"
                  >
                    <span className="material-symbols-outlined text-sm">
                      {copiedScan ? "check" : "content_copy"}
                    </span>
                  </button>
                </div>
              </section>

            </div>

            {/* Column 2: Configuration Panel (Spans 5 cols) */}
            <div className="lg:col-span-5 flex flex-col h-full text-left">
              
              {/* Card: Clarinet Hook Config */}
              <section className="bg-[#161820] border border-outline-variant rounded-xl flex flex-col h-full overflow-hidden">
                {/* Header */}
                <div className="bg-surface-container-low border-b border-outline-variant px-4 py-3 flex items-center justify-between select-none">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-on-surface-variant text-sm">settings_applications</span>
                    <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-wider text-[10px]">
                      Clarinet.toml Hook
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-error/50"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-tertiary/50"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary/50"></span>
                  </div>
                </div>
                
                {/* Code Editor Area */}
                <div className="p-4 flex-1 overflow-y-auto">
                  <pre className="font-code-md text-code-md text-on-surface-variant leading-relaxed">
                    <code className="language-toml block">
                      <span className="text-outline"># Add to your Clarinet.toml to automatically</span>{"\n"}
                      <span className="text-outline"># trigger security checks before tests</span>{"\n\n"}
                      
                      <span className="text-primary-fixed">[hooks]</span>{"\n"}
                      <span className="text-secondary-fixed">pre-check</span> = <span className="text-tertiary">&quot;clarity-audit scan . --strict&quot;</span>{"\n\n"}
                      
                      <span className="text-primary-fixed">[auditor.config]</span>{"\n"}
                      <span className="text-secondary-fixed">ignore_warnings</span> = <span className="text-tertiary">false</span>{"\n"}
                      <span className="text-secondary-fixed">fail_on</span> = <span className="text-tertiary">[&quot;critical&quot;, &quot;high&quot;]</span>{"\n"}
                      <span className="text-secondary-fixed">ruleset</span> = <span className="text-tertiary">&quot;defi-strict&quot;</span>{"\n\n"}
                      
                      <span className="text-outline"># Output configuration for CI parsing</span>{"\n"}
                      <span className="text-primary-fixed">[auditor.output]</span>{"\n"}
                      <span className="text-secondary-fixed">format</span> = <span className="text-tertiary">&quot;sarif&quot;</span>{"\n"}
                      <span className="text-secondary-fixed">file</span> = <span className="text-tertiary">&quot;./reports/audit-report.sarif&quot;</span>
                    </code>
                  </pre>
                </div>
              </section>

            </div>

          </div>

          {/* Bottom Alert Callout */}
          <div className="mt-4 bg-[#1e1a12] border-l-4 border-amber-500 rounded-r-lg p-5 flex items-start gap-4 text-left">
            <span className="material-symbols-outlined text-amber-500 mt-0.5 select-none">speed</span>
            <div>
              <h4 className="font-headline-sm text-headline-sm font-semibold text-amber-100 mb-1">Performance Benchmark</h4>
              <p className="font-body-md text-body-md text-amber-200/80 leading-relaxed">
                The local CLI engine utilizes our optimized Rust binary, achieving a <strong className="text-amber-100">10-second ultra-low latency target engine benchmark</strong> for standard contract sets. This ensures seamless integration into pre-commit hooks without blocking developer workflow.
              </p>
            </div>
          </div>

        </div>

      </main>

      {/* OVERLAY 1: Settings Modal (Elevation Level 2) */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 text-left">
            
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

      {/* OVERLAY 2: Documentation Modal */}
      {isDocsModalOpen && (
        <div className="fixed inset-0 bg-surface-container-lowest/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161820] border border-[#2E3348] rounded-lg p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4 text-left">
            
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
