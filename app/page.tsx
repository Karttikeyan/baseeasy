'use client';
import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import Image from 'next/image';
import Link from 'next/link';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const modules = [
  {
    icon: '🧹',
    name: 'DustSweep',
    desc: 'Consolida saldos pequeños dispersos en todas las redes. Un click, todo en Base.',
    fee: '0.5% por sweep',
    badge: 'MVP · live soon',
    featured: true,
    href: '/dustsweep',
  },
  {
    icon: '📊',
    name: 'WalletWrapped',
    desc: 'Tu historial onchain en lenguaje humano. P&L real, categorías, insights.',
    fee: 'Plan Pro',
    badge: 'próximamente',
    featured: false,
    href: '/walletwrapped',
  },
  {
    icon: '🚀',
    name: 'Easy Deploy',
    desc: 'Crea tokens, NFTs y contratos conversacionalmente. Sin código. Sin Remix.',
    fee: '0.001 ETH por deploy',
    badge: 'próximamente',
    featured: false,
    href: '/deploy',
  },
  {
    icon: '☀️',
    name: 'Daily Brief',
    desc: 'Copiloto matutino: posiciones, alertas y oportunidades en un solo lugar.',
    fee: 'Incluido en Pro',
    badge: 'próximamente',
    featured: false,
    href: '/brief',
  },
];

export default function Home() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hey, I'm Finn 👋 — your guide to everything on Base.\n\nWhat do you want to do today?",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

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
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: 'var(--blue-accent)', fontWeight: '400' }}>BaseEasy</span>
          <ConnectButton />
        </div>
      </nav>

      {/* HERO */}
      <div style={{ background: 'var(--blue-tint)', borderBottom: '1px solid var(--blue-mist)', padding: '72px 24px 64px' }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', textAlign: 'center' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '56px', color: 'var(--text-primary)', lineHeight: 1.15, marginBottom: '20px', fontWeight: '400' }}>
            Everything you do on Base.<br />Easier.
          </h1>
          <p style={{ fontSize: '18px', color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto 32px', lineHeight: 1.6 }}>
            Sweep dust, track your wallet, deploy contracts and stay on top of your positions — all in one place, guided by Finn.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'center' }}>
            <button
              onClick={() => setOpen(true)}
              style={{ background: 'var(--blue-accent)', color: 'white', border: 'none', borderRadius: '12px', padding: '16px 32px', fontSize: '18px', fontWeight: '600', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
            >
              Talk to Finn →
            </button>
            <button
              onClick={() => setOpen(!open)}
              style={{ width: '92px', height: '92px', borderRadius: '16px', overflow: 'hidden', border: '2px solid var(--blue-accent)', cursor: 'pointer', background: 'none', padding: 0, flexShrink: 0 }}
            >
              <Image src="/Finn.png" alt="Finn" width={92} height={92} style={{ objectFit: 'cover', objectPosition: 'center top' }} />
            </button>
          </div>
        </div>
      </div>

      {/* MODULES */}
      <div style={{ maxWidth: '960px', margin: '0 auto', padding: '56px 24px', width: '100%' }}>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          What do you want to do?
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '16px' }}>
          {modules.map((m) => (
            <Link key={m.name} href={m.href} style={{ textDecoration: 'none' }}>
              <div style={{
                background: 'var(--white)',
                border: m.featured ? '2px solid var(--blue-accent)' : '1px solid var(--blue-mist)',
                borderRadius: '16px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                cursor: 'pointer',
                transition: 'border-color 0.15s, box-shadow 0.15s',
                height: '100%',
              }}>
                <span style={{
                  fontSize: '11px',
                  background: m.featured ? 'var(--blue-soft)' : 'var(--blue-tint)',
                  color: m.featured ? 'var(--blue-deep)' : 'var(--text-muted)',
                  borderRadius: '6px',
                  padding: '3px 10px',
                  width: 'fit-content',
                  fontWeight: '500',
                }}>{m.badge}</span>
                <span style={{ fontSize: '28px' }}>{m.icon}</span>
                <span style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{m.name}</span>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{m.desc}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{m.fee}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* FOOTER */}
      <div style={{ borderTop: '1px solid var(--blue-mist)', padding: '20px 24px', textAlign: 'center', marginTop: 'auto' }}>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Built on <span style={{ color: 'var(--blue-accent)', fontWeight: '600' }}>Base</span> · Nobody is born knowing this stuff.
        </p>
      </div>

      {/* FINN FLOTANTE */}
      <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>

        {/* CHAT PANEL */}
        {open && (
          <div style={{ width: '558px', height: '610px', background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '20px', boxShadow: '0 8px 32px rgba(0,0,0,0.10)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* PANEL HEADER */}
            <div style={{ background: 'var(--blue-tint)', borderBottom: '1px solid var(--blue-mist)', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid var(--blue-mist)', flexShrink: 0 }}>
                  <Image src="/Finn.png" alt="Finn" width={36} height={36} style={{ objectFit: 'cover', objectPosition: 'center top' }} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Finn</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Your Base guide</div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: 'var(--text-muted)', lineHeight: 1 }}>✕</button>
            </div>

            {/* MESSAGES */}
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '520px', overflowY: 'auto' }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{
                    maxWidth: '80%',
                    background: msg.role === 'user' ? 'var(--blue-accent)' : 'var(--blue-tint)',
                    color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                    border: msg.role === 'assistant' ? '1px solid var(--blue-mist)' : 'none',
                    borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    padding: '10px 14px',
                    fontSize: '14px',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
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
            </div>

            {/* INPUT */}
            <div style={{ borderTop: '1px solid var(--blue-mist)', padding: '12px', display: 'flex', gap: '8px' }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Ask Finn..."
                style={{
                  flex: 1,
                  border: '1px solid var(--blue-mist)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  fontSize: '14px',
                  fontFamily: 'var(--font-sans)',
                  color: 'var(--text-primary)',
                  background: 'var(--white)',
                  outline: 'none',
                }}
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                style={{
                  background: loading || !input.trim() ? 'var(--blue-mist)' : 'var(--blue-accent)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                }}
              >
                →
              </button>
            </div>
          </div>
        )}



      </div>

    </main>
  );
}
