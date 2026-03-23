'use client';
import { useState, useRef, useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import Image from 'next/image';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hey, I'm Finn 👋 — your guide to building on Base.\n\nWhat do you want to create today?",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
      setMessages((prev) => [...prev, { role: 'assistant', content: "Something went wrong. Try again in a moment." }]);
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

  const FinnAvatar = () => (
    <div style={{ width: '72px', height: '72px', borderRadius: '12px', overflow: 'hidden', marginRight: '10px', flexShrink: 0, border: '2px solid var(--blue-mist)' }}>
      <Image src="/Finn.png" alt="Finn" width={72} height={72} style={{ objectFit: 'cover', objectPosition: 'center top' }} />
    </div>
  );

  return (
    <main style={{ minHeight: '100vh', background: 'var(--white)', display: 'flex', flexDirection: 'column' }}>

      {/* NAV */}
      <nav style={{ borderBottom: '1px solid var(--blue-mist)', background: 'var(--white)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '56px' }}>
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: '38px', color: 'var(--blue-accent)', fontWeight: '400' }}>BaseEasy</span>
          <ConnectButton />
        </div>
      </nav>

      {/* HERO */}
      <div style={{ background: 'var(--blue-tint)', borderBottom: '1px solid var(--blue-mist)', padding: '48px 24px 40px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', textAlign: 'center' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '52px', color: 'var(--text-primary)', lineHeight: 1.15, marginBottom: '16px' }}>
            Build on Base.<br />No code required.
          </h1>
          <p style={{ fontSize: '18px', color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto' }}>
            Deploy tokens, NFTs and Frames — guided by Finn, your AI agent on Base.
          </p>
        </div>
      </div>

      {/* CHAT */}
      <div style={{ flex: 1, maxWidth: '900px', width: '100%', margin: '0 auto', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* MESSAGES */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px', minHeight: '340px', maxHeight: '480px', overflowY: 'auto', padding: '4px 0' }}>
          {messages.map((msg, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', alignItems: 'flex-start' }}>
              {msg.role === 'assistant' && <FinnAvatar />}
              <div style={{
                maxWidth: '70%',
                background: msg.role === 'user' ? 'var(--blue-accent)' : 'var(--blue-tint)',
                color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                border: msg.role === 'assistant' ? '1px solid var(--blue-mist)' : 'none',
                borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                padding: '12px 16px',
                fontSize: '15px',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
              }}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0' }}>
              <FinnAvatar />
              <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '18px 18px 18px 4px', padding: '12px 16px', color: 'var(--text-muted)', fontSize: '15px' }}>
                Thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* INPUT */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask Finn anything about building on Base..."
            rows={1}
            style={{
              flex: 1,
              border: '1px solid var(--blue-mist)',
              borderRadius: '14px',
              padding: '14px 18px',
              fontSize: '15px',
              fontFamily: 'var(--font-sans)',
              color: 'var(--text-primary)',
              background: 'var(--white)',
              resize: 'none',
              outline: 'none',
              lineHeight: 1.5,
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            style={{
              background: loading || !input.trim() ? 'var(--blue-mist)' : 'var(--blue-accent)',
              color: 'white',
              border: 'none',
              borderRadius: '14px',
              padding: '14px 24px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
              whiteSpace: 'nowrap',
            }}
          >
            Send →
          </button>
        </div>

        {/* QUICK ACTIONS */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {['Create a token', 'Launch an NFT collection', 'Build a Farcaster Frame'].map((q) => (
            <button
              key={q}
              onClick={() => setInput(q)}
              style={{
                background: 'var(--white)',
                border: '1px solid var(--blue-mist)',
                borderRadius: '20px',
                padding: '8px 16px',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {q}
            </button>
          ))}
        </div>

      </div>

      {/* FOOTER */}
      <div style={{ borderTop: '1px solid var(--blue-mist)', padding: '16px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Built on <span style={{ color: 'var(--blue-accent)', fontWeight: '600' }}>Base</span> · Nobody is born knowing this stuff.</p>
      </div>

    </main>
  );
}
