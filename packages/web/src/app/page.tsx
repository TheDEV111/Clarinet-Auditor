"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "./logo.png";
import ctaBg from "./CTA-background.png";
import { connect, isConnected, disconnect, getLocalStorage } from "@stacks/connect";

export default function Home() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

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

  return (
    <div className="bg-surface-container-lowest text-on-surface font-body-lg min-h-screen flex flex-col relative overflow-x-hidden">
      
      {/* Abstract Background Grid & Glows */}
      <div className="fixed inset-0 cyber-grid z-0 pointer-events-none"></div>
      <div className="fixed top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary-container/10 blur-[120px] rounded-full z-0 pointer-events-none"></div>
      <div className="fixed bottom-[-20%] right-[-10%] w-[40%] h-[40%] bg-secondary-container/5 blur-[100px] rounded-full z-0 pointer-events-none"></div>

      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 w-full z-40 bg-surface-dim/80 backdrop-blur-md border-b border-outline-variant px-gutter h-16 flex justify-between items-center">
        <div className="flex items-center gap-8">
          <Image src={logo} alt="Clarity AI Auditor" className="h-8 w-auto object-contain" />
          
          <div className="hidden md:flex gap-6">
            <a className="font-label-caps text-label-caps text-on-surface-variant hover:text-secondary transition-colors" href="#features">
              Features
            </a>
            <a className="font-label-caps text-label-caps text-on-surface-variant hover:text-secondary transition-colors" href="#cli-docs">
              CLI Docs
            </a>
            <a 
              className="font-label-caps text-label-caps text-on-surface-variant hover:text-secondary transition-colors" 
              href="https://github.com/henry/Clarinet-Auditor" 
              target="_blank" 
              rel="noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
        
        <button 
          onClick={handleConnectWallet}
          className="bg-primary-container text-on-primary-container font-label-caps text-label-caps px-4 py-2 rounded-lg hover:bg-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface-dim max-w-[180px] truncate"
        >
          {walletAddress ? formatAddress(walletAddress) : "Connect Wallet"}
        </button>
      </nav>

      {/* Main Container */}
      <main className="flex-grow z-10 pt-32 pb-margin_edge px-gutter container mx-auto max-w-7xl flex flex-col gap-24">
        
        {/* Hero Section */}
        <section 
          className="flex flex-col items-center text-center max-w-4xl mx-auto gap-stack_lg" 
          style={{ 
            backgroundImage: `linear-gradient(rgba(18, 19, 23, 0.85), rgba(18, 19, 23, 0.85)), url(${ctaBg.src})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            borderRadius: "0.5rem",
            padding: "4rem 2rem"
          }}
        >
          <h1 
            className="font-display-lg text-[2.2rem] md:text-[3.2rem] lg:text-[4rem] text-on-surface leading-tight tracking-tight" 
            style={{ 
              textShadow: "0 0 30px rgba(192, 193, 255, 0.3)"
            }}
          >
            Secure Your <span className="text-primary">Clarity</span> Smart Contracts Before Mainnet.
          </h1>
          
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
            An AI-powered vulnerability scanner fine-tuned for the unique, decidable nature of Clarity 5. Detect logic flaws, SIP compliance issues, and reentrancy risks with surgical precision.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-stack_md w-full sm:w-auto items-stretch">
            {/* Playgound CTA Link */}
            <Link href="/playground" className="w-full sm:w-auto">
              <button 
                className="w-full bg-primary-container text-on-primary-container font-headline-sm text-headline-sm px-8 py-4 rounded-lg hover:bg-primary transition-colors flex items-center justify-center gap-2 glow-effect h-16" 
                style={{ boxShadow: "0 0 25px rgba(128, 131, 255, 0.4)" }}
              >
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                  play_arrow
                </span>
                Launch Playground
              </button>
            </Link>

            {/* CLI Link */}
            <a href="#cli-docs" className="w-full sm:w-auto">
              <button className="w-full border border-outline-variant bg-transparent text-primary font-headline-sm text-headline-sm px-8 py-4 rounded-lg hover:border-primary hover:bg-surface-variant/20 transition-colors flex items-center justify-center gap-2 h-16">
                <span className="material-symbols-outlined">terminal</span>
                Install CLI
              </button>
            </a>
          </div>
        </section>

        {/* Value Prop Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6" id="features">
          
          {/* Card 1 */}
          <div className="bg-surface-container border border-outline-variant rounded-lg p-6 flex flex-col gap-4 hover:border-primary/50 transition-colors group relative overflow-hidden items-stretch">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary opacity-50 group-hover:opacity-100 transition-opacity"></div>
            <div className="h-12 w-12 rounded-full bg-secondary-container/10 flex items-center justify-center text-secondary mb-2">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                account_tree
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface">Decidable Logic Analysis</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Pattern matching tailored specifically to Clarity&apos;s predictable execution path. We trace potential state alterations without the noise of Turing-complete false positives.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-surface-container border border-outline-variant rounded-lg p-6 flex flex-col gap-4 hover:border-primary/50 transition-colors group relative overflow-hidden items-stretch">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-tertiary opacity-50 group-hover:opacity-100 transition-opacity"></div>
            <div className="h-12 w-12 rounded-full bg-tertiary-container/10 flex items-center justify-center text-tertiary mb-2">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                verified
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface">SIP Compliance</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Automated verification for critical standards including SIP-009, SIP-010, and SIP-013 traits. Ensure your tokens and NFTs adhere strictly to Stacks ecosystem requirements.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-surface-container border border-outline-variant rounded-lg p-6 flex flex-col gap-4 hover:border-primary/50 transition-colors group relative overflow-hidden items-stretch">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary opacity-50 group-hover:opacity-100 transition-opacity"></div>
            <div className="h-12 w-12 rounded-full bg-primary-container/10 flex items-center justify-center text-primary mb-2">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                integration_instructions
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface">Clarinet Native</h3>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Integrates directly into your local pre-deploy testing suite workflow. Trigger deep static analysis with a single command alongside your existing Clarinet tests.
            </p>
          </div>
        </section>

        {/* CLI Section */}
        <section id="cli-docs" className="bg-surface border border-outline-variant rounded-lg p-8 flex flex-col gap-4">
          <h3 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary">terminal</span>
            Command-Line Interface (CLI) Docs
          </h3>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Run vulnerability scans locally or integrate them inside a Git hook pre-deploy testing suite. Output is structured JSON for workflow automation.
          </p>
          <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded font-mono text-code-md text-cyan-300 relative select-text">
            <div className="absolute top-2.5 right-2.5 text-label-caps text-outline select-none">SHELL</div>
            <span className="text-slate-500"># Install the clarity-audit CLI tool globally</span>
            <div className="text-white mt-1">npm install -g clarity-audit</div>
            
            <span className="text-slate-500 block mt-4"># Export your Gemini (or Venice) API key</span>
            <div className="text-white mt-1">export GEMINI_API_KEY=&quot;your_api_key_here&quot;</div>
            
            <span className="text-slate-500 block mt-4"># Scan a Clarity contract and print colored output</span>
            <div className="text-white mt-1">clarity-audit test-contract.clar --pretty</div>
          </div>
        </section>

      </main>
    </div>
  );
}
