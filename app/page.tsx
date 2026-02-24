'use client';
import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import AnimatedBackground from './components/AnimatedBackground';
import Image from 'next/image';
import Link from 'next/link';

export default function Home() {
  const [showHow, setShowHow] = useState(false);

  return (
    <main className="h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1b35] to-[#0a1628] relative overflow-hidden flex flex-col">

      {/* Fondo animado */}
      <div className="fixed inset-0 z-0">
        <AnimatedBackground />
      </div>

      {/* Logo gigante de fondo - MÁS PEQUEÑO */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[1] pointer-events-none">
        <div className="relative w-[600px] h-[600px] opacity-[0.08]">
          <Image
            src="/logo.jpg"
            alt="Creator Vault"
            fill
            className="object-contain"
            priority
          />
        </div>
      </div>

      <div className="relative z-10 flex-1 flex flex-col">

        {/* Nav - MÁS COMPACTO */}
        <nav className="border-b border-white/[0.08] bg-[#0a1628]/60 backdrop-blur-2xl">
          <div className="max-w-7xl mx-auto px-8">
            <div className="flex justify-between items-center h-14">
              <div className="flex items-center gap-2">
                <div style={{position:"relative", width:"32px", height:"32px", borderRadius:"8px", overflow:"hidden", border:"2px solid rgba(0,82,255,0.3)", flexShrink:0}}>
                  <Image src="/logo.jpg" alt="Creator Vault" fill sizes="32px" style={{objectFit:"cover"}} priority />
                </div>
                <h1 className="text-base font-bold text-white">Creator Vault</h1>
              </div>
              <ConnectButton />
            </div>
          </div>
        </nav>

        {/* Contenido centrado verticalmente */}
        <div className="flex-1 flex items-center justify-center px-8 py-6">
          <div className="max-w-xl mx-auto text-center">
            
            {/* Hero - MÁS COMPACTO */}
            <div className="mb-8">
              <h1 
                className="text-4xl md:text-5xl font-extrabold mb-4 leading-tight"
                style={{
                  background: 'linear-gradient(180deg, #ffffff 0%, #c0c0c0 50%, #808080 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  textShadow: '0 0 30px rgba(255,255,255,0.3)',
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                }}
              >
                The First Utility Layer
              </h1>
              
              <h2 className="text-xl md:text-2xl font-bold text-white mb-4">
                for Creator Tokens on Base
              </h2>

              <p className="text-base text-gray-400 leading-relaxed mb-6">
                Creator coins fail because they lack utility beyond speculation. 
                <span className="block mt-1 text-white font-medium">We fix that.</span>
              </p>

              {/* Features compactas */}
              <div className="bg-gradient-to-br from-[#0f1e3a]/60 to-[#0a1628]/40 backdrop-blur-xl border border-white/10 rounded-xl p-4 mb-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-green-400/20 flex items-center justify-center">
                      <svg className="w-2.5 h-2.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p className="text-white font-medium text-sm">Staking with APR</p>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-green-400/20 flex items-center justify-center">
                      <svg className="w-2.5 h-2.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p className="text-white font-medium text-sm">Membership Tiers</p>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-green-400/20 flex items-center justify-center">
                      <svg className="w-2.5 h-2.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p className="text-white font-medium text-sm">Real Holder Benefits</p>
                  </div>
                </div>
              </div>

              {/* CTA único - MÁS PEQUEÑO */}
              <Link href="/creator">
                <button className="mx-auto bg-gradient-to-r from-[#0052FF] to-[#0046DD] text-white px-8 py-3 rounded-lg font-bold text-base hover:from-[#0046DD] hover:to-[#003BB8] transition-all shadow-xl shadow-[#0052FF]/40 hover:shadow-[#0052FF]/60 hover:scale-[1.02] inline-flex items-center gap-2 group">
                  <span>Get Started</span>
                  <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
              </Link>
            </div>

            {/* Security - MÁS COMPACTO */}
            <div className="mb-6">
              <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent mb-5" />
              
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Security</h3>
              
              <div className="grid grid-cols-4 gap-3">
                <div className="bg-gradient-to-br from-[#0f1e3a]/40 to-[#0a1628]/20 backdrop-blur-xl border border-white/5 rounded-lg p-3">
                  <div className="w-7 h-7 rounded-lg bg-green-400/20 flex items-center justify-center mx-auto mb-2">
                    <svg className="w-3.5 h-3.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-[10px] font-semibold text-white">Audited</p>
                </div>
                
                <div className="bg-gradient-to-br from-[#0f1e3a]/40 to-[#0a1628]/20 backdrop-blur-xl border border-white/5 rounded-lg p-3">
                  <div className="w-7 h-7 rounded-lg bg-green-400/20 flex items-center justify-center mx-auto mb-2">
                    <svg className="w-3.5 h-3.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-[10px] font-semibold text-white">Non-custodial</p>
                </div>
                
                <div className="bg-gradient-to-br from-[#0f1e3a]/40 to-[#0a1628]/20 backdrop-blur-xl border border-white/5 rounded-lg p-3">
                  <div className="w-7 h-7 rounded-lg bg-green-400/20 flex items-center justify-center mx-auto mb-2">
                    <svg className="w-3.5 h-3.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-[10px] font-semibold text-white">Verified</p>
                </div>
                
                <div className="bg-gradient-to-br from-[#0f1e3a]/40 to-[#0a1628]/20 backdrop-blur-xl border border-white/5 rounded-lg p-3">
                  <div className="w-7 h-7 rounded-lg bg-green-400/20 flex items-center justify-center mx-auto mb-2">
                    <svg className="w-3.5 h-3.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zM10 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 15zM10 7a3 3 0 100 6 3 3 0 000-6zM15.657 5.404a.75.75 0 10-1.06-1.06l-1.061 1.06a.75.75 0 001.06 1.06l1.06-1.06zM6.464 14.596a.75.75 0 10-1.06-1.06l-1.06 1.06a.75.75 0 001.06 1.06l1.06-1.06zM18 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 0118 10zM5 10a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5A.75.75 0 015 10zM14.596 15.657a.75.75 0 001.06-1.06l-1.06-1.061a.75.75 0 10-1.06 1.06l1.06 1.06zM5.404 6.464a.75.75 0 001.06-1.06l-1.06-1.06a.75.75 0 10-1.061 1.06l1.06 1.06z" />
                    </svg>
                  </div>
                  <p className="text-[10px] font-semibold text-white">Open Source</p>
                  <a href="https://github.com/Karttikeyan/creator-vault-frontend" target="_blank" rel="noopener noreferrer" className="text-[9px] text-[#0052FF] hover:text-blue-300 transition-colors">View on GitHub</a>
                </div>
              </div>
            </div>

            {/* How it works - colapsable */}
            <div>
              <button 
                onClick={() => setShowHow(!showHow)}
                className="group text-gray-400 hover:text-white transition-all flex items-center gap-2 mx-auto"
              >
                <span className="text-xs font-medium">How it works</span>
                <svg 
                  className={`w-3 h-3 transition-transform ${showHow ? 'rotate-180' : ''}`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {showHow && (
                <div className="grid grid-cols-3 gap-2 mt-4">
                  
                  <div className="bg-gradient-to-br from-[#0f1e3a]/60 to-[#0a1628]/40 backdrop-blur-xl border border-white/10 rounded-lg p-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-[#0052FF] to-[#0046DD] rounded-lg flex items-center justify-center text-white font-bold text-sm mx-auto mb-2">
                      1
                    </div>
                    <h3 className="text-xs font-bold text-white mb-1">Create</h3>
                    <p className="text-[10px] text-gray-400">Configure vault</p>
                  </div>

                  <div className="bg-gradient-to-br from-[#0f1e3a]/60 to-[#0a1628]/40 backdrop-blur-xl border border-white/10 rounded-lg p-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-[#0052FF] to-[#0046DD] rounded-lg flex items-center justify-center text-white font-bold text-sm mx-auto mb-2">
                      2
                    </div>
                    <h3 className="text-xs font-bold text-white mb-1">Stake</h3>
                    <p className="text-[10px] text-gray-400">Lock & earn</p>
                  </div>

                  <div className="bg-gradient-to-br from-[#0f1e3a]/60 to-[#0a1628]/40 backdrop-blur-xl border border-white/10 rounded-lg p-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-[#0052FF] to-[#0046DD] rounded-lg flex items-center justify-center text-white font-bold text-sm mx-auto mb-2">
                      3
                    </div>
                    <h3 className="text-xs font-bold text-white mb-1">Retain</h3>
                    <p className="text-[10px] text-gray-400">Aligned community</p>
                  </div>

                </div>
              )}
            </div>

          </div>
        </div>

        {/* Footer minimalista */}
        <div className="border-t border-white/[0.08] bg-[#0a1628]/60 backdrop-blur-2xl">
          <div className="max-w-7xl mx-auto px-8 py-3">
            <div className="flex items-center justify-center gap-4 text-[10px] text-gray-500">
              <span>Built on <span className="text-[#0052FF] font-semibold">Base</span></span>
              <span>•</span>
              <a href="https://basescan.org/address/0xD0De7fF55360366df22035fEfD7F2cff842817C6" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                Contract
              </a>
            </div>
          </div>
        </div>

      </div>

    </main>
  );
}
