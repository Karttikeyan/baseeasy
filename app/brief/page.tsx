'use client';
import { useState, useEffect, useRef } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import Image from 'next/image';
import Link from 'next/link';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Token {
  name: string;
  symbol: string;
  balance: number;
  address: string;
}

interface RecentTx {
  hash: string;
  type: string;
  value: number;
  timestamp: string;
  to: string;
}

interface BriefData {
  portfolio: { nativeBalance: number; tokens: Token[] };
  market: { eth: { usd: number; change24h: number } | null };
  defi: { baseTvl: number | null; topYields: { protocol: string; pool: string; apy: string; tvl: number }[] };
  activity: { recentTxs: RecentTx[] };
}

export default function DailyBrief() {
  const { address, isConnected } = useAccount();
  const [briefData, setBriefData] = useState<BriefData | null>(null);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [finnGreeted, setFinnGreeted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isConnected && address) fetchBrief(address);
  }, [isConnected, address]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function fetchBrief(addr: string) {
    setLoading(true);
    try {
      const res = await fetch('/api/brief', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address: addr }) });
      const data = await res.json();
      setBriefData(data);
      await triggerFinnGreeting(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function triggerFinnGreeting(data: BriefData) {
    if (finnGreeted) return;
    setFinnGreeted(true);
    setChatLoading(true);
    const context = buildContext(data);
    const initMsg: Message = { role: 'user', content: `Give me my daily brief. Here is my data: ${context}` };
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [initMsg], context: 'brief' }),
      });
      const result = await res.json();
      setMessages([{ role: 'assistant', content: result.message }]);
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  }

  function buildContext(data: BriefData): string {
    const eth = data.market.eth;
    const portfolio = data.portfolio;
    const defi = data.defi;
    const txs = data.activity.recentTxs;
    return JSON.stringify({
      portfolio: { ethBalance: portfolio.nativeBalance.toFixed(4), tokens: portfolio.tokens.map(t => ({ symbol: t.symbol, balance: t.balance.toFixed(4) })) },
      market: eth ? { ethPrice: eth.usd, change24h: eth.change24h?.toFixed(2) } : null,
      defi: { baseTvl: defi.baseTvl ? (defi.baseTvl / 1e9).toFixed(2) + 'B' : null, topYields: defi.topYields },
      recentActivity: txs.slice(0, 3).map(t => ({ type: t.type, value: t.value.toFixed(4), time: t.timestamp?.substring(0, 10) })),
    });
  }

  async function sendMessage() {
    if (!input.trim() || chatLoading || !briefData) return;
    const userMsg: Message = { role: 'user', content: input };
    const context = buildContext(briefData);
    const contextMsg: Message = { role: 'user', content: `My current data: ${context}. Question: ${input}` };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setChatLoading(true);
    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...history, contextMsg], context: 'brief' }),
      });
      const result = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: result.message }]);
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  }

  function formatTvl(tvl: number): string {
    if (tvl >= 1e9) return '$' + (tvl / 1e9).toFixed(2) + 'B';
    if (tvl >= 1e6) return '$' + (tvl / 1e6).toFixed(1) + 'M';
    return '$' + tvl.toFixed(0);
  }

  const eth = briefData?.market.eth;
  const change = eth?.change24h ?? 0;
  const changeColor = change >= 0 ? '#16a34a' : '#dc2626';
  const changePrefix = change >= 0 ? '+' : '';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--white)', fontFamily: 'DM Sans, sans-serif' }}>
      {/* Nav */}
      <nav style={{ borderBottom: '1px solid var(--blue-mist)', padding: '0 32px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--white)' }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Image src="/Finn.png" alt="Finn" width={32} height={32} style={{ borderRadius: '8px' }} />
          <span style={{ fontFamily: 'DM Serif Display, serif', fontSize: '20px', color: 'var(--text-primary)' }}>BaseEasy</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <Link href="/dustsweep" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>DustSweep</Link>
          <Link href="/walletwrapped" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>WalletWrapped</Link>
          <Link href="/deploy" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>EasyDeploy</Link>
          <Link href="/brief" style={{ fontSize: '14px', color: 'var(--blue-accent)', fontWeight: '600', textDecoration: 'none' }}>Daily Brief</Link>
          <ConnectButton />
        </div>
      </nav>

      {/* Main */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 32px', display: 'grid', gridTemplateColumns: '1fr 380px', gap: '32px', alignItems: 'start' }}>

        {/* Left — Cards */}
        <div>
          <div style={{ marginBottom: '32px' }}>
            <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: '32px', color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Daily Brief</h1>
            <p style={{ fontSize: '15px', color: 'var(--text-secondary)', margin: 0 }}>Your Base snapshot — portfolio, market and ecosystem.</p>
          </div>

          {!isConnected ? (
            <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '20px', padding: '48px', textAlign: 'center' }}>
              <div style={{ fontSize: '40px', marginBottom: '16px' }}>☀️</div>
              <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: '22px', color: 'var(--text-primary)', marginBottom: '8px' }}>Connect to see your brief</div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Finn will give you a personal summary of your Base activity.</div>
              <ConnectButton />
            </div>
          ) : loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[1,2,3].map(i => (
                <div key={i} style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '20px', padding: '28px', height: '120px', animation: 'pulse 1.5s infinite' }} />
              ))}
            </div>
          ) : briefData ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* Card 1 — Portfolio */}
              <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '20px', padding: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                  <span style={{ fontSize: '20px' }}>💰</span>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Portfolio — Base Mainnet</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '16px' }}>
                  <span style={{ fontFamily: 'DM Serif Display, serif', fontSize: '36px', color: 'var(--text-primary)' }}>{briefData.portfolio.nativeBalance.toFixed(4)}</span>
                  <span style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>ETH</span>
                  {eth && <span style={{ fontSize: '14px', color: 'var(--text-secondary)', marginLeft: '8px' }}>${(briefData.portfolio.nativeBalance * eth.usd).toFixed(2)}</span>}
                </div>
                {briefData.portfolio.tokens.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {briefData.portfolio.tokens.map((t, i) => (
                      <div key={i} style={{ background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '10px', padding: '6px 12px', fontSize: '13px', color: 'var(--text-primary)' }}>
                        <span style={{ fontWeight: '600' }}>{t.symbol}</span>
                        <span style={{ color: 'var(--text-secondary)', marginLeft: '6px' }}>{t.balance < 0.001 ? t.balance.toExponential(2) : t.balance.toFixed(4)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {briefData.portfolio.tokens.length === 0 && (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No ERC-20 tokens found on Base.</div>
                )}
              </div>

              {/* Card 2 — Market */}
              <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '20px', padding: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                  <span style={{ fontSize: '20px' }}>📈</span>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Market</span>
                </div>
                {eth ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div>
                      <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: '36px', color: 'var(--text-primary)' }}>${eth.usd.toLocaleString()}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Ethereum</div>
                    </div>
                    <div style={{ background: changeColor + '15', border: '1px solid ' + changeColor + '40', borderRadius: '10px', padding: '6px 14px' }}>
                      <span style={{ fontSize: '15px', fontWeight: '700', color: changeColor }}>{changePrefix}{change.toFixed(2)}%</span>
                      <div style={{ fontSize: '11px', color: changeColor, opacity: 0.8 }}>24h</div>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Price data unavailable.</div>
                )}
              </div>

              {/* Card 3 — Base Ecosystem */}
              <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '20px', padding: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                  <span style={{ fontSize: '20px' }}>🌐</span>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Base Ecosystem</span>
                  {briefData.defi.baseTvl && (
                    <span style={{ marginLeft: 'auto', fontSize: '13px', color: 'var(--text-secondary)' }}>TVL {formatTvl(briefData.defi.baseTvl)}</span>
                  )}
                </div>
                {briefData.defi.topYields.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Top Yield Opportunities</div>
                    {briefData.defi.topYields.map((y, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '12px', padding: '12px 16px' }}>
                        <div>
                          <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{y.protocol}</span>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginLeft: '8px' }}>{y.pool}</span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--blue-accent)' }}>{y.apy}% APY</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{formatTvl(y.tvl)} TVL</div>
                        </div>
                      </div>
                    ))}
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Data from DeFiLlama. APYs change — always DYOR.</div>
                  </div>
                ) : (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>DeFi data unavailable right now.</div>
                )}
              </div>

              {/* Card 4 — Recent Activity */}
              <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '20px', padding: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                  <span style={{ fontSize: '20px' }}>⚡</span>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recent Activity on Base</span>
                </div>
                {briefData.activity.recentTxs.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {briefData.activity.recentTxs.map((tx, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '12px', padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '16px' }}>{tx.type === 'contract' ? '📝' : '↗️'}</span>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>{tx.type === 'contract' ? 'Contract interaction' : 'Transfer'}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{tx.timestamp?.substring(0, 10)}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {tx.value > 0 && <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{tx.value.toFixed(4)} ETH</span>}
                          <a href={'https://basescan.org/tx/' + tx.hash} target="_blank" rel="noopener noreferrer" style={{ fontSize: '11px', color: 'var(--blue-accent)', textDecoration: 'none' }}>↗</a>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No recent activity on Base.</div>
                )}
              </div>

            </div>
          ) : null}
        </div>

        {/* Right — Finn */}
        <div style={{ position: 'sticky', top: '24px' }}>
          <div style={{ background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '20px', overflow: 'hidden', height: '600px', display: 'flex', flexDirection: 'column' }}>
            {/* Finn header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--blue-mist)', display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--blue-tint)' }}>
              <Image src="/Finn.png" alt="Finn" width={40} height={40} style={{ borderRadius: '10px' }} />
              <div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>Finn</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Your Base copilot</div>
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {!isConnected && (
                <div style={{ background: 'var(--blue-tint)', borderRadius: '12px', padding: '14px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                  Hey! Connect your wallet and I'll give you your daily Base briefing ☀️
                </div>
              )}
              {loading && (
                <div style={{ background: 'var(--blue-tint)', borderRadius: '12px', padding: '14px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                  Loading your data...
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{
                    maxWidth: '85%', padding: '10px 14px', borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    background: m.role === 'user' ? 'var(--blue-accent)' : 'var(--blue-tint)',
                    color: m.role === 'user' ? 'white' : 'var(--text-primary)',
                    fontSize: '14px', lineHeight: '1.5',
                  }}>
                    {m.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div style={{ background: 'var(--blue-tint)', borderRadius: '12px', padding: '14px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                  Finn is thinking...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--blue-mist)', display: 'flex', gap: '8px' }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder={isConnected ? 'Ask Finn anything...' : 'Connect wallet first'}
                disabled={!isConnected || loading || chatLoading}
                style={{ flex: 1, border: '1px solid var(--blue-mist)', borderRadius: '10px', padding: '8px 12px', fontSize: '14px', outline: 'none', background: 'var(--blue-tint)', color: 'var(--text-primary)' }}
              />
              <button
                onClick={sendMessage}
                disabled={!isConnected || loading || chatLoading || !input.trim()}
                style={{ background: 'var(--blue-accent)', color: 'white', border: 'none', borderRadius: '10px', padding: '8px 14px', fontSize: '14px', cursor: 'pointer', opacity: (!isConnected || loading || chatLoading || !input.trim()) ? 0.5 : 1 }}
              >
                →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
