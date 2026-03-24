'use client';
import { useState, useRef, useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useWalletClient } from 'wagmi';
import { EVM, createConfig as createLifiConfig, executeRoute, getRoutes } from '@lifi/sdk';
import { getWalletClient, switchChain } from '@wagmi/core';
import { wagmiConfig } from '../providers';
import { parseEther } from 'viem';
import Image from 'next/image';
import Link from 'next/link';

interface Token {
  symbol: string;
  name: string;
  balance: number;
  usdValue: number;
  native: boolean;
  sweepable: boolean;
  sweepableAmount: number;
  sweepableUsd?: number;
  gasCostEth?: number;
}

interface ChainResult {
  chain: string;
  chainId: string;
  tokens: Token[];
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

createLifiConfig({
  integrator: 'baseeasy',
  providers: [
    EVM({
      getWalletClient: () => getWalletClient(wagmiConfig),
      switchChain: async (chainId) => {
        const chain = await switchChain(wagmiConfig, { chainId });
        return getWalletClient(wagmiConfig, { chainId: chain.id });
      },
    }),
  ],
});

export default function DustSweep() {
  const { address, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState<ChainResult[] | null>(null);
  const [totalUsd, setTotalUsd] = useState(0);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hey! I'm Finn 👋\n\nDustSweep finds all the small balances scattered across your wallets on different networks — and consolidates them into Base in one click.\n\nConnect your wallet and I'll scan everything for you.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [sweepDone, setSweepDone] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addFinnMessage = (content: string) => {
    setMessages((prev) => [...prev, { role: 'assistant', content }]);
  };

  const scan = async () => {
    if (!address) return;
    setScanning(true);
    setResults(null);
    setSelected({});
    setSweepDone(false);
    addFinnMessage("Scanning all your wallets across 20 networks... give me a second 🔍");

    try {
      const res = await fetch('/api/sweep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address }),
      });
      const data = await res.json();
      setResults(data.chains);
      setTotalUsd(data.totalUsd);

      const chainsWithDust = data.chains.filter((c: ChainResult) => c.tokens.length > 0);
      const initialSelected: Record<string, boolean> = {};
      data.chains.forEach((c: ChainResult) => {
        c.tokens.forEach((t: Token) => {
          if (t.sweepable) {
            initialSelected[`${c.chain}-${t.symbol}`] = true;
          }
        });
      });
      setSelected(initialSelected);
      const initialAmounts: Record<string, number> = {};
      data.chains.forEach((c: ChainResult) => {
        c.tokens.forEach((t: Token) => {
          if (t.sweepable) {
            initialAmounts[`${c.chain}-${t.symbol}`] = t.sweepableAmount;
          }
        });
      });
      setAmounts(initialAmounts);

      if (data.totalUsd < 1) {
        addFinnMessage("Good news and bad news. Good news: I scanned everything. Bad news: no dust worth sweeping found. Either you're very tidy or your balances are already on Base 🙌");
      } else {
        const sweepableCount = Object.keys(initialSelected).length;
        addFinnMessage(`Found $${data.totalUsd.toFixed(2)} across ${chainsWithDust.length} network${chainsWithDust.length > 1 ? 's' : ''}.\n\nI've already calculated the gas needed for each transaction and set the max sweepable amount for each token — so you won't get stuck without gas.\n\nI've pre-selected ${sweepableCount} token${sweepableCount > 1 ? 's' : ''} for you. Uncheck anything you want to keep. When you're ready, hit Sweep.`);
      }
    } catch {
      addFinnMessage("Something went wrong with the scan. Check your connection and try again.");
    } finally {
      setScanning(false);
    }
  };

  const toggleToken = (key: string) => {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectedTotal = results
    ? results.reduce((sum, c) =>
        sum + c.tokens.reduce((s, t) => {
          const key = `${c.chain}-${t.symbol}`;
          if (!selected[key]) return s;
          const chosenAmount = amounts[key] ?? t.sweepableAmount;
          const ratio = t.sweepableAmount > 0 ? chosenAmount / t.sweepableAmount : 0;
          return s + (t.sweepableUsd ?? t.usdValue) * ratio;
        }, 0), 0)
    : 0;

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMessage: Message = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMessage] }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: "Something went wrong. Try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <main style={{ minHeight: '100vh', background: 'var(--white)', display: 'flex', flexDirection: 'column' }}>

      {/* NAV */}
      <nav style={{ borderBottom: '1px solid var(--blue-mist)', background: 'var(--white)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '56px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Link href="/" style={{ textDecoration: 'none' }}>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', color: 'var(--blue-accent)', fontWeight: '400' }}>BaseEasy</span>
            </Link>
            <span style={{ color: 'var(--blue-mist)' }}>·</span>
            <span style={{ fontSize: '15px', color: 'var(--text-secondary)', fontWeight: '500' }}>🧹 DustSweep</span>
          </div>
          <ConnectButton />
        </div>
      </nav>

      {/* MAIN LAYOUT */}
      <div style={{ flex: 1, maxWidth: '960px', margin: '0 auto', width: '100%', padding: '40px 24px', display: 'grid', gridTemplateColumns: '1fr 420px', gap: '32px', alignItems: 'start' }}>

        {/* LEFT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '40px', color: 'var(--text-primary)', fontWeight: '400', marginBottom: '8px' }}>DustSweep</h1>
            <p style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Find all your small balances across every network and consolidate them into Base — in one transaction.
            </p>
          </div>

          {!isConnected ? (
            <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '32px', textAlign: 'center' }}>
              <p style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '20px' }}>Connect your wallet to start scanning</p>
              <ConnectButton />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <button
                onClick={scan}
                disabled={scanning}
                style={{
                  background: scanning ? 'var(--blue-mist)' : 'var(--blue-accent)',
                  color: 'white', border: 'none', borderRadius: '12px',
                  padding: '14px 28px', fontSize: '15px', fontWeight: '600',
                  cursor: scanning ? 'not-allowed' : 'pointer',
                  fontFamily: 'var(--font-sans)', width: 'fit-content',
                }}
              >
                {scanning ? 'Scanning...' : '🔍 Scan my wallets'}
              </button>

              {results && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

                  {/* TOTAL CARD */}
                  <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '12px', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Selected to sweep</div>
                      <div style={{ fontSize: '26px', fontWeight: '700', color: 'var(--blue-accent)' }}>${selectedTotal.toFixed(2)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Fee (0.5%)</div>
                      <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-secondary)' }}>${Math.max(0.01, selectedTotal * 0.005).toFixed(2)}</div>
                    </div>
                  </div>

                  {/* CHAINS */}
                  {results.filter(c => c.tokens.length > 0).map((chain) => (
                    <div key={chain.chain} style={{ border: '1px solid var(--blue-mist)', borderRadius: '12px', overflow: 'hidden' }}>
                      <div style={{ background: 'var(--blue-tint)', padding: '10px 16px', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                        {chain.chain}
                      </div>
                      {chain.tokens.map((token) => {
                        const key = `${chain.chain}-${token.symbol}`;
                        const isSelected = !!selected[key];
                        const amount = token.sweepableUsd ?? token.usdValue;
                        return (
                          <div
                            key={token.symbol}
                            onClick={() => token.sweepable && toggleToken(key)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '12px',
                              padding: '12px 16px', borderTop: '1px solid var(--blue-tint)',
                              cursor: token.sweepable ? 'pointer' : 'default',
                              background: isSelected ? 'var(--white)' : 'var(--blue-tint)',
                              opacity: token.sweepable ? 1 : 0.5,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={!token.sweepable}
                              onChange={() => toggleToken(key)}
                              style={{ width: '16px', height: '16px', accentColor: 'var(--blue-accent)', cursor: 'pointer' }}
                            />
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{token.symbol}</span>
                                <span style={{ fontSize: '14px', fontWeight: '600', color: amount > 0 ? 'var(--blue-accent)' : 'var(--text-muted)' }}>
                                  ${amount.toFixed(2)}
                                </span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                  <input
                                    type="number"
                                    min={0}
                                    max={token.sweepableAmount}
                                    step="any"
                                    value={amounts[key] ?? token.sweepableAmount}
                                    disabled={!token.sweepable}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value);
                                      const clamped = Math.min(Math.max(0, isNaN(val) ? 0 : val), token.sweepableAmount);
                                      setAmounts(prev => ({ ...prev, [key]: clamped }));
                                    }}
                                    style={{width: "110px", fontSize: "12px", padding: "2px 6px", border: "1px solid var(--blue-mist)", borderRadius: "6px", fontFamily: "var(--font-sans)", color: "var(--text-primary)", background: "var(--white)", outline: "none"}}
                                  />
                                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                    max {token.sweepableAmount.toFixed(6)} {token.symbol}
                                    {token.gasCostEth ? ` · ${token.gasCostEth.toFixed(6)} for gas` : ""}
                                  </span>
                                </div>
                                {!token.sweepable && (
                                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--blue-soft)', padding: '2px 8px', borderRadius: '6px' }}>
                                    not enough for gas
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}


                  {/* SWEEP AGAIN */}
                  {sweepDone && (
                    <button
                      onClick={() => {
                        setResults(null);
                        setSelected({});
                        setAmounts({});
                        setSweepDone(false);
                        addFinnMessage("Ready for another sweep! Hit Scan to check your wallets again.");
                      }}
                      style={{
                        background: 'var(--blue-tint)', color: 'var(--blue-accent)',
                        border: '2px solid var(--blue-accent)', borderRadius: '12px',
                        padding: '14px 28px', fontSize: '15px', fontWeight: '600',
                        cursor: 'pointer', fontFamily: 'var(--font-sans)',
                      }}
                    >
                      🔄 Sweep again
                    </button>
                  )}

                  {/* SWEEP BUTTON */}
                  {selectedTotal > 0 && !sweepDone && (
                    <button
                      onClick={async () => {
                        if (!walletClient) {
                          addFinnMessage("Wallet not connected. Please connect your wallet first.");
                          return;
                        }
                        addFinnMessage(`Ready to sweep $${selectedTotal.toFixed(2)} to Base.\n\nBefore you confirm — your wallet will show warnings about unrecognized contracts. That's normal. You know exactly what you're signing because we built this together.\n\nGetting the best routes...`);
                        setSweeping(true);
                        try {
                          const sweepTargets = results!.flatMap(c =>
                            c.tokens.filter(t => selected[`${c.chain}-${t.symbol}`]).map(t => ({
                              fromChainId: parseInt(t.native ? c.chainId : c.chainId, 16),
                              fromToken: t.native ? '0x0000000000000000000000000000000000000000' : t.symbol,
                              fromAmount: Math.floor((amounts[`${c.chain}-${t.symbol}`] ?? t.sweepableAmount) * 1e18).toString(),
                            }))
                          );
                          const routeResults = await Promise.all(
                            sweepTargets.map(target =>
                              getRoutes({
                                fromChainId: target.fromChainId,
                                toChainId: 8453,
                                fromTokenAddress: target.fromToken,
                                toTokenAddress: '0x0000000000000000000000000000000000000000',
                                fromAmount: target.fromAmount,
                                fromAddress: address!,
                                toAddress: address!,
                              }).catch(e => ({ routes: [], error: e.message }))
                            )
                          );
                          const validRoutes = routeResults.flatMap(r => ('routes' in r ? r.routes.slice(0, 1) : []));
                          const errorCount = routeResults.filter(r => !('routes' in r) || r.routes.length === 0).length;
                          if (validRoutes.length === 0) {
                            addFinnMessage("Couldn't find routes for this sweep. This can happen with very small amounts. Try again in a moment.");
                            return;
                          }
                          addFinnMessage(`Got ${validRoutes.length} route${validRoutes.length > 1 ? 's' : ''} ready.${errorCount > 0 ? ` (${errorCount} token${errorCount > 1 ? 's' : ''} couldn't be routed)` : ''}\n\nYour wallet will guide you through ${validRoutes.length} transaction${validRoutes.length > 1 ? 's' : ''} — it will ask to switch networks if needed. Confirm each one.`);
                          let completed = 0;
                          for (const route of validRoutes) {
                            let routeCompleted = false;
                            try {
                              addFinnMessage(`Processing transaction ${completed + 1} of ${validRoutes.length}... check your wallet 👀`);
                              await executeRoute(route, {
                                updateRouteHook: (updatedRoute) => {
                                  const step = updatedRoute.steps[0];
                                  const status = step?.execution?.status;
                                  if (status === 'DONE' && !routeCompleted) {
                                    routeCompleted = true;
                                    completed++;
                                    addFinnMessage(`✅ Transaction ${completed} complete!${completed < validRoutes.length ? '\n\nNext one coming up...' : ''}`);
                                  } else if (status === 'FAILED') {
                                    const errMsg = step?.execution?.process?.find(p => p.status === 'FAILED')?.message ?? 'unknown error';
                                    addFinnMessage(`❌ Transaction failed: ${errMsg}`);
                                  }
                                },
                              });
                            } catch (routeErr: any) {
                              if (routeCompleted) {
                                // tx completada correctamente, el catch es ruido de lifi — ignorar
                              } else if (routeErr?.message?.includes('rejected') || routeErr?.message?.includes('denied')) {
                                addFinnMessage("Transaction cancelled. Nothing was sent. You can try again whenever you're ready.");
                                break;
                              } else {
                                addFinnMessage(`Transaction failed: ${routeErr?.message?.slice(0, 100) ?? 'unknown error'}. Continuing with the rest...`);
                              }
                            }
                          }
                          if (completed > 0) {
                            addFinnMessage(`🎉 Sweep complete! ${completed} transaction${completed > 1 ? 's' : ''} sent.\n\nYour funds are on their way to Base — usually 1-3 minutes depending on the network.`);
                            setSweepDone(true);
                          }
                        } catch (err: any) {
                          addFinnMessage(`Something went wrong: ${err?.message?.slice(0, 100) ?? 'unknown error'}. Try again.`);
                        } finally {
                          setSweeping(false);
                        }
                      }}
                      style={{
                        background: 'var(--blue-accent)', color: 'white', border: 'none',
                        borderRadius: '12px', padding: '16px 28px', fontSize: '16px',
                        fontWeight: '600', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                      }}
                    >
                      Sweep ${selectedTotal.toFixed(2)} to Base →
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT — FINN */}
        <div style={{ position: 'sticky', top: '72px', background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '20px', overflow: 'hidden' }}>
          <div style={{ background: 'var(--blue-tint)', borderBottom: '1px solid var(--blue-mist)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid var(--blue-mist)', flexShrink: 0 }}>
              <Image src="/Finn.png" alt="Finn" width={40} height={40} style={{ objectFit: 'cover', objectPosition: 'center top' }} />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Finn</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>DustSweep guide</div>
            </div>
          </div>

          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '480px', overflowY: 'auto' }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '85%',
                  background: msg.role === 'user' ? 'var(--blue-accent)' : 'var(--blue-tint)',
                  color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                  border: msg.role === 'assistant' ? '1px solid var(--blue-mist)' : 'none',
                  borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  padding: '10px 14px', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap',
                }}>
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex' }}>
                <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px 16px 16px 4px', padding: '10px 14px', fontSize: '14px', color: 'var(--text-muted)' }}>
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div style={{ borderTop: '1px solid var(--blue-mist)', padding: '12px', display: 'flex', gap: '8px' }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask Finn anything..."
              style={{
                flex: 1, border: '1px solid var(--blue-mist)', borderRadius: '10px',
                padding: '10px 14px', fontSize: '14px', fontFamily: 'var(--font-sans)',
                color: 'var(--text-primary)', background: 'var(--white)', outline: 'none',
              }}
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              style={{
                background: loading || !input.trim() ? 'var(--blue-mist)' : 'var(--blue-accent)',
                color: 'white', border: 'none', borderRadius: '10px',
                padding: '10px 16px', fontSize: '14px', fontWeight: '600',
                cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              }}
            >
              →
            </button>
          </div>
        </div>

      </div>

      {/* FOOTER */}
      <div style={{ borderTop: '1px solid var(--blue-mist)', padding: '20px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Built on <span style={{ color: 'var(--blue-accent)', fontWeight: '600' }}>Base</span> · Nobody is born knowing this stuff.
        </p>
      </div>

    </main>
  );
}
