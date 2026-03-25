'use client';
import { useState, useRef, useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import Image from 'next/image';
import Link from 'next/link';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChainData {
  chain: string;
  chainId: string;
  nativeToken: string;
  ethEquivalent: boolean;
  txCount: number;
  erc20TxCount: number;
  nftTxCount: number;
  gasSpentEth: number;
  swaps: number;
  firstTx: string | null;
  monthlyActivity: Record<string, number>;
}

interface WalletSummary {
  totalTxs: number;
  totalGasEth: string;
  totalSwaps: number;
  totalNftTxs: number;
  chainsActive: number;
  firstActivityDate: string | null;
}

interface Stats2526 {
  totalTxs: number;
  totalGasEth: string;
  totalSwaps: number;
  totalContracts: number;
  totalTransfers: number;
  avgMonthlyTxs: number;
  peakMonth: string | null;
  peakMonthTxs: number;
}

interface WalletData {
  summary: WalletSummary;
  chains: ChainData[];
  monthlyActivity: Record<string, number>;
  stats2526: Stats2526;
}

function ActivityChart({ data }: { data: Record<string, number> }) {
  const sorted = Object.entries(data).sort(([a], [b]) => a.localeCompare(b)).slice(-12);
  if (sorted.length === 0) return null;
  const max = Math.max(...sorted.map(([, v]) => v), 1);

  return (
    <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '20px' }}>
      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Activity — Last 12 Months</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '80px' }}>
        {sorted.map(([month, count]) => (
          <div key={month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: '600' }}>{count}</div>
            <div style={{
              width: '100%',
              background: 'var(--blue-accent)',
              borderRadius: '4px 4px 0 0',
              height: `${Math.max((count / max) * 60, 4)}px`,
              opacity: 0.7 + (count / max) * 0.3,
            }} />
            <div style={{ fontSize: '9px', color: 'var(--text-muted)', textAlign: 'center' }}>
              {month.substring(5)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WalletWrapped() {
  const { address, isConnected } = useAccount();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hey! I'm Finn 👋\n\nConnect your wallet and I'll analyze your complete onchain history — transactions, swaps, NFTs, gas spent, and what it all means.\n\nNo more guessing. Let's see what you've actually been up to." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [scanning, setScanning] = useState(false);
  const scannedRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const scanWallet = async () => {
    if (!address || scanning) return;
    setScanning(true);
    setMessages(prev => [...prev, { role: 'assistant', content: "Scanning your wallet across all chains... this might take a moment 🔍" }]);
    try {
      const res = await fetch('/api/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address }),
      });
      const data = await res.json();
      setWalletData(data);

      const activeChains = data.chains.filter((c: ChainData) => c.txCount > 0);
      const firstDate = data.summary.firstActivityDate
        ? new Date(data.summary.firstActivityDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
        : 'unknown';

      const gasBreakdown = data.chains
        .filter((c: ChainData) => c.txCount > 0)
        .map((c: ChainData) => `${c.chain}: ${c.gasSpentEth.toFixed(4)} ${c.nativeToken}`)
        .join(', ');

      const summary = `Wallet analysis complete:
- Total transactions: ${data.summary.totalTxs}
- Active chains: ${data.summary.chainsActive} (${activeChains.map((c: ChainData) => c.chain).join(', ')})
- Total swaps: ${data.summary.totalSwaps}
- NFT transactions: ${data.summary.totalNftTxs}
- Gas spent by chain: ${gasBreakdown} (IMPORTANT: each chain uses its own native token — Polygon uses MATIC, BNB Chain uses BNB, not ETH)
- First onchain activity: ${firstDate}
- Most active chain: ${activeChains.sort((a: ChainData, b: ChainData) => b.txCount - a.txCount)[0]?.chain || 'unknown'}

Give a friendly, personal analysis. What kind of onchain user are they? What patterns do you see? Any interesting observations? Keep it conversational, max 3 short paragraphs.`;

      let chatData = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const chatRes = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: [{ role: 'user', content: summary }],
              context: 'walletwrapped',
            }),
          });
          chatData = await chatRes.json();
          if (chatData.message) break;
        } catch {
          if (attempt < 2) await new Promise(r => setTimeout(r, 2000));
        }
      }
      if (chatData?.message) {
        setMessages(prev => [...prev, { role: 'assistant', content: chatData.message }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: "Your data is loaded! Ask me anything about your onchain activity." }]);
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "Couldn't scan the wallet. Try again?" }]);
    }
    setScanning(false);
  };

  useEffect(() => {
    if (isConnected && address && !walletData && !scanning && !scannedRef.current) {
      scannedRef.current = true;
      scanWallet();
    }
  }, [isConnected, address]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, { role: 'user', content: userMsg }],
          context: 'walletwrapped',
          walletContext: walletData ? JSON.stringify(walletData.summary) : '',
        }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.message }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "Something went wrong. Try again?" }]);
    }
    setLoading(false);
  };

  const activeChains = walletData?.chains.filter(c => c.txCount > 0).sort((a, b) => b.txCount - a.txCount) || [];

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  return (
    <main style={{ minHeight: '100vh', background: 'var(--white)', fontFamily: 'var(--font-sans)' }}>
      {/* NAV */}
      <nav style={{ borderBottom: '1px solid var(--blue-mist)', padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--white)' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <span style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', fontFamily: 'var(--font-serif)' }}>BaseEasy</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link href="/dustsweep" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>DustSweep</Link>
          <Link href="/deploy" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>Easy Deploy</Link>
          <Link href="/walletwrapped" style={{ fontSize: '14px', color: 'var(--blue-accent)', fontWeight: '600', textDecoration: 'none' }}>WalletWrapped</Link>
          <ConnectButton chainStatus="none" showBalance={false} />
        </div>
      </nav>

      <div style={{ display: 'flex', gap: '32px', maxWidth: '1200px', margin: '0 auto', padding: '40px 24px', alignItems: 'flex-start' }}>

        {/* IZQUIERDA */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)', fontFamily: 'var(--font-serif)', marginBottom: '8px' }}>WalletWrapped</h1>
          <p style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '32px', lineHeight: 1.6 }}>
            Your complete onchain story — transactions, swaps, NFTs, gas spent, and what it all means.
          </p>

          {!isConnected ? (
            <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '48px', textAlign: 'center' }}>
              <div style={{ fontSize: '40px', marginBottom: '16px' }}>🔗</div>
              <p style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '20px' }}>Connect your wallet to see your onchain story.</p>
              <ConnectButton chainStatus="none" showBalance={false} />
            </div>
          ) : scanning ? (
            <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '48px', textAlign: 'center' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
              <p style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>Scanning your wallet across all chains...</p>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '8px' }}>This may take 10–20 seconds</p>
            </div>
          ) : walletData ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* SUMMARY CARDS */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                {[
                  { label: 'Transactions', value: walletData.summary.totalTxs.toLocaleString(), icon: '📊', sub: `across ${walletData.summary.chainsActive} chains` },
                  { label: 'Swaps', value: walletData.summary.totalSwaps.toLocaleString(), icon: '🔄', sub: 'DeFi activity' },
                  { label: 'NFT Moves', value: walletData.summary.totalNftTxs.toLocaleString(), icon: '🖼️', sub: 'transfers & mints' },
                  { label: 'ETH Gas', value: `${walletData.chains.filter(c => c.ethEquivalent).reduce((a, c) => a + c.gasSpentEth, 0).toFixed(4)} ETH`, icon: '⛽', sub: 'on ETH-native chains' },
                  { label: 'Active Since', value: formatDate(walletData.summary.firstActivityDate), icon: '📅', sub: 'first transaction' },
                  { label: 'Chains', value: walletData.summary.chainsActive.toString(), icon: '🌐', sub: 'networks used' },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '14px', padding: '18px' }}>
                    <div style={{ fontSize: '22px', marginBottom: '8px' }}>{item.icon}</div>
                    <div style={{ fontSize: '22px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '2px', lineHeight: 1.2 }}>{item.value}</div>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '2px' }}>{item.label}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.sub}</div>
                  </div>
                ))}
              </div>

              {/* GRÁFICA DE ACTIVIDAD */}
              {Object.keys(walletData.monthlyActivity).length > 0 && (
                <ActivityChart data={walletData.monthlyActivity} />
              )}

              {/* 2025-2026 STATS */}
              {walletData.stats2526 && walletData.stats2526.totalTxs > 0 && (
                <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>2025–2026 Stats</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--blue-soft)', padding: '3px 8px', borderRadius: '6px' }}>Based on last 500 txs/chain</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '14px' }}>
                    {[
                      { label: 'Transactions', value: walletData.stats2526.totalTxs.toLocaleString() },
                      { label: 'Avg / month', value: walletData.stats2526.avgMonthlyTxs.toString() },
                      { label: 'Swaps', value: walletData.stats2526.totalSwaps.toLocaleString() },
                      { label: 'ETH gas', value: `${walletData.chains.filter(c => c.ethEquivalent).reduce((a, c) => a + ((c.stats2526 as unknown as Record<string,number>)?.gasSpentEth || 0), 0).toFixed(4)} ETH` },
                    ].map(item => (
                      <div key={item.label} style={{ background: 'var(--white)', borderRadius: '10px', padding: '12px' }}>
                        <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--blue-accent)', marginBottom: '2px' }}>{item.value}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.label}</div>
                      </div>
                    ))}
                  </div>
                  {/* Activity breakdown */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                      { label: 'Swaps', count: walletData.stats2526.totalSwaps, color: '#3D8EE8' },
                      { label: 'Transfers', count: walletData.stats2526.totalTransfers, color: '#7BB8F0' },
                      { label: 'Contract calls', count: walletData.stats2526.totalContracts, color: '#B8D9F8' },
                    ].map(item => {
                      const total = walletData.stats2526.totalSwaps + walletData.stats2526.totalTransfers + walletData.stats2526.totalContracts;
                      const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
                      return (
                        <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--white)', borderRadius: '8px', padding: '6px 10px' }}>
                          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color }} />
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{item.label}</span>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)' }}>{pct}%</span>
                        </div>
                      );
                    })}
                    {walletData.stats2526.peakMonth && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--white)', borderRadius: '8px', padding: '6px 10px', marginLeft: 'auto' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Peak month:</span>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)' }}>{walletData.stats2526.peakMonth} ({walletData.stats2526.peakMonthTxs} txs)</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CHAIN BREAKDOWN */}
              {activeChains.length > 0 && (
                <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '20px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Chain Breakdown</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {activeChains.map(chain => {
                      const pct = Math.round((chain.txCount / walletData.summary.totalTxs) * 100);
                      return (
                        <div key={chain.chain}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{chain.chain}</span>
                            <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                              <span>{chain.txCount.toLocaleString()} txs</span>
                              <span>{chain.swaps} swaps</span>
                              <span>{chain.nftTxCount} NFTs</span>
                              <span>{chain.gasSpentEth.toFixed(4)} {chain.nativeToken} gas</span>
                            </div>
                          </div>
                          <div style={{ height: '4px', background: 'var(--blue-soft)', borderRadius: '2px' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: 'var(--blue-accent)', borderRadius: '2px' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* DERECHA — Finn */}
        <div style={{ width: '380px', flexShrink: 0, position: 'sticky', top: '24px' }}>
          <div style={{ background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '20px', boxShadow: '0 4px 24px rgba(0,0,0,0.07)', display: 'flex', flexDirection: 'column', height: '600px', overflow: 'hidden' }}>
            <div style={{ background: 'var(--blue-tint)', borderBottom: '1px solid var(--blue-mist)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid var(--blue-mist)', flexShrink: 0 }}>
                <Image src="/Finn.png" alt="Finn" width={40} height={40} style={{ objectFit: 'cover', objectPosition: 'center top' }} />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Finn</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Your wallet analyst</div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{
                    maxWidth: '85%',
                    background: msg.role === 'user' ? 'var(--blue-accent)' : 'var(--blue-tint)',
                    color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                    borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    padding: '10px 14px',
                    fontSize: '13px',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                  }}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{ background: 'var(--blue-tint)', borderRadius: '16px 16px 16px 4px', padding: '10px 14px', fontSize: '13px', color: 'var(--text-muted)' }}>
                    Finn is thinking...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div style={{ borderTop: '1px solid var(--blue-mist)', padding: '12px', display: 'flex', gap: '8px' }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                placeholder="Ask Finn about your wallet..."
                style={{ flex: 1, border: '1px solid var(--blue-mist)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontFamily: 'var(--font-sans)', outline: 'none', color: 'var(--text-primary)', background: 'var(--blue-tint)' }}
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                style={{ background: loading || !input.trim() ? 'var(--blue-mist)' : 'var(--blue-accent)', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 16px', fontSize: '14px', fontWeight: '600', cursor: loading || !input.trim() ? 'not-allowed' : 'pointer' }}
              >
                →
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
