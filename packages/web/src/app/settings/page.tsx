"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "../logo.png";
import { connect, isConnected, disconnect, getLocalStorage } from "@stacks/connect";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"general" | "engine" | "rulesets">("engine");
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  
  // API Engine Settings
  const [provider, setProvider] = useState<"gemini" | "venice" | "openai" | "anthropic">("gemini");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [showKey, setShowKey] = useState(false);

  // Scanner Sensitivity
  const [confidenceThreshold, setConfidenceThreshold] = useState(85);
  const [checkOverflow, setCheckOverflow] = useState(true);
  const [checkSip, setCheckSip] = useState(true);
  const [checkGuardrails, setCheckGuardrails] = useState(true);

  // Ecosystem Target
  const [clarityVersion, setClarityVersion] = useState("clarity5");

  // General Settings Mock state
  const [activeNetwork, setActiveNetwork] = useState<"mainnet" | "testnet">("testnet");
  const [reportFormat, setReportFormat] = useState<"json" | "sarif" | "markdown">("json");
  const [themeMode, setThemeMode] = useState("cybernetic");

  // Toast / Status state
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Load API parameters on provider change
  useEffect(() => {
    const savedKey = localStorage.getItem(`api_key_${provider}`);
    const savedModel = localStorage.getItem(`model_override_${provider}`);
    setApiKey(savedKey || "");
    setModel(savedModel || "");
  }, [provider]);

  // Load other settings on mount
  useEffect(() => {
    const savedNetwork = localStorage.getItem("settings_network") as "mainnet" | "testnet" | null;
    if (savedNetwork) setActiveNetwork(savedNetwork);

    const savedFormat = localStorage.getItem("settings_format") as "json" | "sarif" | "markdown" | null;
    if (savedFormat) setReportFormat(savedFormat);

    const savedThreshold = localStorage.getItem("settings_threshold");
    if (savedThreshold) setConfidenceThreshold(Number(savedThreshold));

    const savedOverflow = localStorage.getItem("settings_overflow");
    if (savedOverflow) setCheckOverflow(savedOverflow === "true");

    const savedSip = localStorage.getItem("settings_sip");
    if (savedSip) setCheckSip(savedSip === "true");

    const savedGuardrails = localStorage.getItem("settings_guardrails");
    if (savedGuardrails) setCheckGuardrails(savedGuardrails === "true");

    const savedClarity = localStorage.getItem("settings_clarity");
    if (savedClarity) setClarityVersion(savedClarity);
  }, []);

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

  const handleSaveChanges = () => {
    // Save to localStorage
    if (apiKey) {
      localStorage.setItem(`api_key_${provider}`, apiKey);
    } else {
      localStorage.removeItem(`api_key_${provider}`);
    }

    if (model) {
      localStorage.setItem(`model_override_${provider}`, model);
    } else {
      localStorage.removeItem(`model_override_${provider}`);
    }

    localStorage.setItem("settings_network", activeNetwork);
    localStorage.setItem("settings_format", reportFormat);
    localStorage.setItem("settings_threshold", String(confidenceThreshold));
    localStorage.setItem("settings_overflow", String(checkOverflow));
    localStorage.setItem("settings_sip", String(checkSip));
    localStorage.setItem("settings_guardrails", String(checkGuardrails));
    localStorage.setItem("settings_clarity", clarityVersion);

    // Show success feedback
    setSaveStatus("Configuration saved successfully!");
    setTimeout(() => {
      setSaveStatus(null);
    }, 3000);
  };

  const handleResetToDefaults = () => {
    setProvider("gemini");
    setApiKey("");
    setModel("");
    setConfidenceThreshold(85);
    setCheckOverflow(true);
    setCheckSip(true);
    setCheckGuardrails(true);
    setClarityVersion("clarity5");
    setActiveNetwork("testnet");
    setReportFormat("json");

    localStorage.removeItem(`api_key_gemini`);
    localStorage.removeItem(`api_key_venice`);
    localStorage.removeItem(`api_key_openai`);
    localStorage.removeItem(`api_key_anthropic`);
    localStorage.removeItem(`model_override_gemini`);
    localStorage.removeItem(`model_override_venice`);
    localStorage.removeItem(`model_override_openai`);
    localStorage.removeItem(`model_override_anthropic`);
    localStorage.removeItem("settings_network");
    localStorage.removeItem("settings_format");
    localStorage.removeItem("settings_threshold");
    localStorage.removeItem("settings_overflow");
    localStorage.removeItem("settings_sip");
    localStorage.removeItem("settings_guardrails");
    localStorage.removeItem("settings_clarity");

    setSaveStatus("Settings reset to defaults");
    setTimeout(() => {
      setSaveStatus(null);
    }, 3000);
  };

  return (
    <div className="bg-surface-container-lowest text-on-surface font-body-md min-h-screen overflow-x-hidden relative select-none">
      
      {/* TopNavBar */}
      <header className="fixed top-0 right-0 w-[calc(100%-240px)] z-40 border-b border-outline-variant bg-surface-dim/80 backdrop-blur-md flex justify-between items-center h-16 px-gutter lg:flex hidden transition-all duration-150">
        <div className="flex items-center gap-6">
          <span className="font-headline-md text-headline-md font-bold text-primary">Clarity AI Auditor</span>
          <nav className="flex gap-4 font-label-caps text-label-caps">
            <span className="text-on-surface-variant select-none uppercase tracking-wider text-[10px]">Network:</span>
            <button 
              onClick={() => setActiveNetwork("mainnet")}
              className={`transition-colors uppercase text-[10px] tracking-wider font-bold ${activeNetwork === "mainnet" ? "text-primary border-b border-primary" : "text-on-surface-variant hover:text-secondary"}`}
            >
              Mainnet
            </button>
            <button 
              onClick={() => setActiveNetwork("testnet")}
              className={`transition-colors uppercase text-[10px] tracking-wider font-bold ${activeNetwork === "testnet" ? "text-primary border-b border-primary" : "text-on-surface-variant hover:text-secondary"}`}
            >
              Testnet
            </button>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <button className="text-primary hover:text-secondary transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="text-primary hover:text-secondary transition-colors">
            <span className="material-symbols-outlined">account_circle</span>
          </button>
          <button 
            onClick={handleConnectWallet}
            className="bg-primary-container text-on-primary-container px-4 py-2 rounded font-label-caps text-label-caps hover:bg-primary transition-colors text-xs truncate max-w-[180px]"
          >
            {walletAddress ? formatAddress(walletAddress) : "Connect Wallet"}
          </button>
        </div>
      </header>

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
      <aside className={`fixed left-0 top-0 h-full w-[240px] border-r border-outline-variant bg-surface-container-lowest flex flex-col py-margin_edge z-50 transition-transform duration-300 lg:translate-x-0 ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        
        {/* Brand Header */}
        <div className="px-6 mb-8">
          <div className="flex items-center gap-3">
            <Image src={logo} alt="Clarity AI Logo" className="w-8 h-8 object-contain rounded" />
            <div>
              <span className="font-headline-sm text-headline-sm font-bold text-primary">Clarity AI</span>
              <p className="text-on-surface-variant font-label-caps text-label-caps mt-1 tracking-widest text-[9px]">Stacks Auditor</p>
            </div>
          </div>
        </div>

        {/* Action button */}
        <div className="px-4 mb-6">
          <Link 
            href="/playground" 
            className="w-full bg-primary-container text-on-primary-container py-2 rounded-lg font-label-caps text-label-caps font-bold hover:bg-primary transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add</span> New Scan
          </Link>
        </div>

        {/* Sidebar Links */}
        <nav className="flex-1 overflow-y-auto space-y-1 px-2">
          <Link 
            href="/playground" 
            className="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface rounded transition-colors font-body-md text-body-md"
          >
            <span className="material-symbols-outlined">code</span> Playground
          </Link>
          <Link 
            href="/cli" 
            className="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface rounded transition-colors font-body-md text-body-md"
          >
            <span className="material-symbols-outlined">terminal</span> CLI Tooling
          </Link>
          <Link 
            href="/reports" 
            className="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface rounded transition-colors font-body-md text-body-md"
          >
            <span className="material-symbols-outlined">analytics</span> My Reports
          </Link>
          <Link 
            href="/reports?docs=true" 
            className="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface rounded transition-colors font-body-md text-body-md"
          >
            <span className="material-symbols-outlined">description</span> Documentation
          </Link>
          <Link 
            href="/settings" 
            className="flex items-center gap-3 px-4 py-3 text-primary font-bold border-l-2 border-primary bg-primary/10 rounded-sm opacity-90 transition-opacity font-body-md text-body-md"
          >
            <span className="material-symbols-outlined">settings</span> Settings
          </Link>
        </nav>

        {/* Bottom Support/System links */}
        <div className="mt-auto space-y-1 px-4 border-t border-outline-variant/30 pt-4">
          <button className="w-full flex items-center gap-3 px-4 py-2 text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface rounded transition-colors font-body-md text-body-md text-left">
            <span className="material-symbols-outlined">help_outline</span> Support
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2 text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface rounded transition-colors font-body-md text-body-md text-left">
            <span className="material-symbols-outlined">sensors</span> System Status
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="ml-0 lg:ml-[240px] pt-24 min-h-screen p-gutter text-left select-text relative z-10">
        
        {/* Subtle Background Glow */}
        <div className="fixed top-0 right-0 w-1/2 h-1/2 bg-primary/5 rounded-full blur-[120px] pointer-events-none -z-10"></div>

        <div className="max-w-4xl mx-auto space-y-stack_lg">
          
          {/* Toast Notification */}
          {saveStatus && (
            <div className="fixed top-20 right-8 bg-[#1e1a12] border-l-4 border-amber-500 text-amber-100 px-6 py-3 rounded shadow-2xl z-50 flex items-center gap-3 font-label-caps text-label-caps select-none animate-fade-in">
              <span className="material-symbols-outlined text-amber-500">info</span>
              <span>{saveStatus}</span>
            </div>
          )}

          {/* Page Header */}
          <div>
            <h1 className="font-display-lg text-display-lg text-on-surface mb-2 font-bold">Configurations</h1>
            <p className="text-on-surface-variant font-body-lg text-body-lg">
              Manage AI auditing parameters and ecosystem targets.
            </p>
          </div>

          {/* Tabbed Navigation */}
          <div className="flex border-b border-outline-variant gap-8 font-label-caps text-label-caps select-none">
            <button 
              onClick={() => setActiveTab("general")}
              className={`pb-3 transition-colors ${activeTab === "general" ? "text-primary border-b-2 border-primary" : "text-on-surface-variant hover:text-primary"}`}
            >
              General
            </button>
            <button 
              onClick={() => setActiveTab("engine")}
              className={`pb-3 transition-colors ${activeTab === "engine" ? "text-primary border-b-2 border-primary" : "text-on-surface-variant hover:text-primary"}`}
            >
              AI Engine
            </button>
            <button 
              onClick={() => setActiveTab("rulesets")}
              className={`pb-3 transition-colors ${activeTab === "rulesets" ? "text-primary border-b-2 border-primary" : "text-on-surface-variant hover:text-primary"}`}
            >
              Rulesets
            </button>
          </div>

          {/* Settings Tab Contents */}
          <div className="grid grid-cols-1 gap-6">
            
            {activeTab === "general" && (
              <div className="space-y-6">
                <section className="bg-surface-container rounded-lg border border-outline-variant p-6 shadow-sm shadow-black/50">
                  <h2 className="font-headline-sm text-headline-sm text-primary mb-6 flex items-center gap-2 font-semibold">
                    <span className="material-symbols-outlined text-[20px]">display_settings</span> General Interface Settings
                  </h2>
                  <div className="space-y-6">
                    <div>
                      <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">Target Network</label>
                      <select 
                        value={activeNetwork}
                        onChange={(e) => setActiveNetwork(e.target.value as "mainnet" | "testnet")}
                        className="cyber-input w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded px-4 py-3 text-on-surface font-code-md text-code-md appearance-none cursor-pointer focus:outline-none"
                      >
                        <option value="testnet">Stacks Testnet (Default)</option>
                        <option value="mainnet">Stacks Mainnet</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">Default Report Format</label>
                      <select 
                        value={reportFormat}
                        onChange={(e) => setReportFormat(e.target.value as "json" | "sarif" | "markdown")}
                        className="cyber-input w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded px-4 py-3 text-on-surface font-code-md text-code-md appearance-none cursor-pointer focus:outline-none"
                      >
                        <option value="json">Structured JSON (.json)</option>
                        <option value="sarif">Static Analysis Result Interchange Format (.sarif)</option>
                        <option value="markdown">Human-readable Markdown (.md)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">Display Theme</label>
                      <select 
                        value={themeMode}
                        onChange={(e) => setThemeMode(e.target.value)}
                        className="cyber-input w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded px-4 py-3 text-on-surface font-code-md text-code-md appearance-none cursor-pointer focus:outline-none"
                      >
                        <option value="cybernetic">Cybernetic Security Dark (Default)</option>
                        <option value="dim">Standard Dim Mode</option>
                      </select>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {activeTab === "engine" && (
              <div className="space-y-6">
                
                {/* Section 1: AI Engine */}
                <section className="bg-surface-container rounded-lg border border-outline-variant p-6 shadow-sm shadow-black/50">
                  <h2 className="font-headline-sm text-headline-sm text-primary mb-6 flex items-center gap-2 font-semibold select-none">
                    <span className="material-symbols-outlined text-[20px]">smart_toy</span> AI Engine
                  </h2>
                  <div className="space-y-6">
                    {/* LLM Provider Selection */}
                    <div>
                      <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">LLM Provider</label>
                      <div className="relative">
                        <select 
                          value={provider}
                          onChange={(e) => setProvider(e.target.value as "gemini" | "venice" | "openai" | "anthropic")}
                          className="cyber-input w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded px-4 py-3 text-on-surface font-code-md text-code-md appearance-none cursor-pointer focus:outline-none"
                        >
                          <option value="gemini">Gemini API (Recommended)</option>
                          <option value="venice">Venice AI (Llama 3.3)</option>
                          <option value="openai">OpenAI GPT</option>
                          <option value="anthropic">Anthropic Claude</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-on-surface-variant">
                          <span className="material-symbols-outlined text-[18px]">expand_more</span>
                        </div>
                      </div>
                    </div>

                    {/* Model Override Input */}
                    <div>
                      <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">Model Override (Optional)</label>
                      <input 
                        type="text"
                        placeholder={
                          provider === "gemini" ? "gemini-1.5-pro" :
                          provider === "venice" ? "llama-3.3-70b-instruct" : 
                          provider === "openai" ? "gpt-4o-mini" : "claude-3-haiku-20240307"
                        }
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        className="cyber-input w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded px-4 py-3 text-on-surface font-code-md text-code-md focus:outline-none"
                      />
                    </div>

                    {/* API Key Override Input */}
                    <div>
                      <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">Custom API Key</label>
                      <div className="relative">
                        <input 
                          type={showKey ? "text" : "password"} 
                          placeholder={
                            provider === "gemini" ? "GEMINI_API_KEY (from env if omitted)" :
                            provider === "venice" ? "VENICE_API_KEY (from env if omitted)" : 
                            provider === "openai" ? "OPENAI_API_KEY (from env if omitted)" : "ANTHROPIC_API_KEY (from env if omitted)"
                          }
                          value={apiKey}
                          onChange={handleKeyChange}
                          className="cyber-input w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded px-4 py-3 text-on-surface font-code-md text-code-md pr-12 focus:outline-none"
                        />
                        <button 
                          type="button" 
                          onClick={() => setShowKey(!showKey)}
                          className="absolute inset-y-0 right-0 px-4 text-on-surface-variant hover:text-primary transition-colors flex items-center"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            {showKey ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Section 2: Scanner Sensitivity */}
                <section className="bg-surface-container rounded-lg border border-outline-variant p-6 shadow-sm shadow-black/50">
                  <h2 className="font-headline-sm text-headline-sm text-primary mb-6 flex items-center gap-2 font-semibold select-none">
                    <span className="material-symbols-outlined text-[20px]">tune</span> Scanner Sensitivity
                  </h2>
                  <div className="space-y-8">
                    
                    {/* Range Slider */}
                    <div>
                      <div className="flex justify-between mb-2 select-none">
                        <label className="font-label-caps text-label-caps text-on-surface-variant">Confidence Filter Threshold</label>
                        <span className="font-code-md text-code-md text-secondary font-bold">{confidenceThreshold}%</span>
                      </div>
                      <input 
                        type="range"
                        min="0"
                        max="100"
                        value={confidenceThreshold}
                        onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                        className="w-full h-2 bg-surface-container-lowest rounded-lg appearance-none cursor-pointer accent-primary border border-outline-variant focus:outline-none"
                      />
                      <div className="flex justify-between text-[10px] uppercase tracking-wider text-on-surface-variant mt-2 font-code-md select-none">
                        <span>Low (Show All)</span>
                        <span>High (Strict Mode)</span>
                      </div>
                    </div>

                    {/* Toggles */}
                    <div className="space-y-4">
                      
                      {/* Toggle 1 */}
                      <div className="flex items-center justify-between p-4 bg-surface-container-lowest rounded border border-outline-variant/50">
                        <div>
                          <h3 className="font-body-md text-body-md font-bold text-on-surface">Integer Overflow Checks</h3>
                          <p className="text-[12px] text-on-surface-variant mt-1 font-code-md">Flag unchecked arithmetic operations.</p>
                        </div>
                        <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                          <input 
                            type="checkbox" 
                            id="toggle-overflow"
                            checked={checkOverflow}
                            onChange={(e) => setCheckOverflow(e.target.checked)}
                            className={`absolute block w-6 h-6 rounded-full bg-surface-container-lowest border-4 cursor-pointer z-10 transition-transform duration-200 focus:outline-none ${
                              checkOverflow ? "translate-x-6 border-primary" : "translate-x-0 border-outline-variant"
                            }`}
                          />
                          <label 
                            htmlFor="toggle-overflow" 
                            className={`block overflow-hidden h-6 rounded-full cursor-pointer transition-colors duration-200 ${
                              checkOverflow ? "bg-[#8083ff]" : "bg-surface-variant"
                            }`}
                          ></label>
                        </div>
                      </div>

                      {/* Toggle 2 */}
                      <div className="flex items-center justify-between p-4 bg-surface-container-lowest rounded border border-outline-variant/50">
                        <div>
                          <h3 className="font-body-md text-body-md font-bold text-on-surface">SIP Compliance</h3>
                          <p className="text-[12px] text-on-surface-variant mt-1 font-code-md">Ensure adherence to SIP-009/010 standards.</p>
                        </div>
                        <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                          <input 
                            type="checkbox" 
                            id="toggle-sip"
                            checked={checkSip}
                            onChange={(e) => setCheckSip(e.target.checked)}
                            className={`absolute block w-6 h-6 rounded-full bg-surface-container-lowest border-4 cursor-pointer z-10 transition-transform duration-200 focus:outline-none ${
                              checkSip ? "translate-x-6 border-primary" : "translate-x-0 border-outline-variant"
                            }`}
                          />
                          <label 
                            htmlFor="toggle-sip" 
                            className={`block overflow-hidden h-6 rounded-full cursor-pointer transition-colors duration-200 ${
                              checkSip ? "bg-[#8083ff]" : "bg-surface-variant"
                            }`}
                          ></label>
                        </div>
                      </div>

                      {/* Toggle 3 */}
                      <div className="flex items-center justify-between p-4 bg-surface-container-lowest rounded border border-outline-variant/50">
                        <div>
                          <h3 className="font-body-md text-body-md font-bold text-on-surface">Post-Condition Guardrails</h3>
                          <p className="text-[12px] text-on-surface-variant mt-1 font-code-md">Analyze missing or weak post-conditions.</p>
                        </div>
                        <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                          <input 
                            type="checkbox" 
                            id="toggle-guardrails"
                            checked={checkGuardrails}
                            onChange={(e) => setCheckGuardrails(e.target.checked)}
                            className={`absolute block w-6 h-6 rounded-full bg-surface-container-lowest border-4 cursor-pointer z-10 transition-transform duration-200 focus:outline-none ${
                              checkGuardrails ? "translate-x-6 border-primary" : "translate-x-0 border-outline-variant"
                            }`}
                          />
                          <label 
                            htmlFor="toggle-guardrails" 
                            className={`block overflow-hidden h-6 rounded-full cursor-pointer transition-colors duration-200 ${
                              checkGuardrails ? "bg-[#8083ff]" : "bg-surface-variant"
                            }`}
                          ></label>
                        </div>
                      </div>

                    </div>
                  </div>
                </section>

                {/* Section 3: Ecosystem Target */}
                <section className="bg-surface-container rounded-lg border border-outline-variant p-6 shadow-sm shadow-black/50">
                  <h2 className="font-headline-sm text-headline-sm text-primary mb-6 flex items-center gap-2 font-semibold select-none">
                    <span className="material-symbols-outlined text-[20px]">account_tree</span> Ecosystem Target
                  </h2>
                  <div>
                    <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2">Clarity Version Target</label>
                    <div className="relative">
                      <select 
                        value={clarityVersion}
                        onChange={(e) => setClarityVersion(e.target.value)}
                        className="cyber-input w-full bg-surface-container-lowest border border-outline-variant hover:border-outline rounded px-4 py-3 text-on-surface font-code-md text-code-md appearance-none cursor-pointer focus:outline-none"
                      >
                        <option value="clarity5">Clarity 5 - April 2025 Spec</option>
                        <option value="clarity4">Clarity 4 (Legacy)</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[18px]">expand_more</span>
                      </div>
                    </div>
                    <p className="text-[12px] text-on-surface-variant mt-3 font-code-md select-none">
                      <span className="text-secondary font-bold">Info:</span> This affects syntax highlighting and vulnerability pattern matching rulesets.
                    </p>
                  </div>
                </section>

              </div>
            )}

            {activeTab === "rulesets" && (
              <div className="space-y-6">
                <section className="bg-surface-container rounded-lg border border-outline-variant p-6 shadow-sm shadow-black/50">
                  <h2 className="font-headline-sm text-headline-sm text-primary mb-6 flex items-center gap-2 font-semibold">
                    <span className="material-symbols-outlined text-[20px]">security</span> Active Rulesets Config
                  </h2>
                  <div className="space-y-4">
                    <div className="p-4 bg-surface-container-lowest rounded border border-outline-variant/30 flex items-start gap-4">
                      <span className="material-symbols-outlined text-primary mt-1">shield</span>
                      <div>
                        <h4 className="font-bold text-on-surface text-body-md">Access Control Assertions (Strict)</h4>
                        <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                          Requires validation of all modifying endpoints against administrative modifiers or principal limits. Default fail status triggers on public state write bypasses.
                        </p>
                      </div>
                    </div>

                    <div className="p-4 bg-surface-container-lowest rounded border border-outline-variant/30 flex items-start gap-4">
                      <span className="material-symbols-outlined text-secondary mt-1">currency_exchange</span>
                      <div>
                        <h4 className="font-bold text-on-surface text-body-md">Token Traits Verification (SIP-009 / SIP-010)</h4>
                        <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                          Validates compliance tags on SIP-009 (NFT standard) and SIP-010 (Fungible token standard) transfer parameters. Includes memo option parameter signature checks.
                        </p>
                      </div>
                    </div>

                    <div className="p-4 bg-surface-container-lowest rounded border border-outline-variant/30 flex items-start gap-4">
                      <span className="material-symbols-outlined text-tertiary mt-1">running_with_errors</span>
                      <div>
                        <h4 className="font-bold text-on-surface text-body-md">Error &amp; Guard assertions</h4>
                        <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                          Requires unwrap operations on storage maps, options, and response constructs to specify typed err response variables. Restricts implicit unwrap commands.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-4 pt-6 mt-6 border-t border-outline-variant select-none">
            <button 
              onClick={handleResetToDefaults}
              className="px-6 py-2 rounded text-on-surface-variant font-label-caps text-label-caps hover:text-on-surface transition-colors bg-transparent border border-transparent hover:border-outline-variant focus:outline-none"
            >
              Reset to Defaults
            </button>
            <button 
              onClick={handleSaveChanges}
              className="bg-inverse-primary text-white px-6 py-2 rounded font-label-caps text-label-caps hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-lg shadow-inverse-primary/20 focus:outline-none"
            >
              Save Changes
            </button>
          </div>

        </div>
      </main>

    </div>
  );
}
