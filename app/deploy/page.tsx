'use client';
import { useState, useRef, useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useWalletClient } from 'wagmi';
import { parseEther } from 'viem';
import Image from 'next/image';
import Link from 'next/link';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function EasyDeploy() {
  const { address, isConnected } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hey! I'm Finn 👋 — let's build something on Base.\n\nWhat do you want to create?\n\n• **ERC-20 Token** — your own fungible token\n• **NFT Collection** — ERC-721 or ERC-1155\n• **Farcaster Frame** — interactive Frame for Warpcast\n\nJust tell me what you have in mind." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [deployContract, setDeployContract] = useState<{type:string,name:string,symbol:string,supply?:string,mintable?:boolean,maxSupply?:string,mintPrice?:string}|null>(null);
  const [deploying, setDeploying] = useState(false);
  const [deployedAddress, setDeployedAddress] = useState<string|null>(null);
  const [miniAppStep, setMiniAppStep] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const parseDeployBlock = (text: string) => {
    const match = text.match(/DEPLOY_CONTRACT:(\{[^}]+\})/);
    if (match) {
      try { return JSON.parse(match[1]); } catch { return null; }
    }
    return null;
  };
  const parseMiniAppStep = (text: string) => {
    const match = text.match(/MINIAPP_STEP:(\d)/);
    if (match) return parseInt(match[1]);
    return null;
  };

  const handleDeploy = async () => {
    if (!deployContract || !walletClient || deploying) return;
    setDeploying(true);
    try {
      // 1. Pedir bytecode + ABI al backend
      const isNFT = deployContract.type === 'ERC721';
      const endpoint = isNFT ? '/api/deploy/nft' : '/api/deploy/erc20';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deployContract),
      });
      const data = await res.json();
      if (!data.bytecode) throw new Error('No bytecode received');

      // 2. Encodear constructor args
      const { encodeDeployData, createPublicClient, http, parseEther } = await import('viem');
      const { base } = await import('viem/chains');
      const args = isNFT ? [
        data.constructorArgs.name,
        data.constructorArgs.symbol,
        BigInt(data.constructorArgs.maxSupply),
        parseEther(data.constructorArgs.mintPrice || '0'),
        walletClient.account.address,
      ] : [
        data.constructorArgs.name,
        data.constructorArgs.symbol,
        BigInt(data.constructorArgs.initialSupply),
        data.constructorArgs.mintable,
        walletClient.account.address,
      ];
      const deployData = encodeDeployData({
        abi: data.abi,
        bytecode: data.bytecode,
        args,
      });
      // 3. Cobrar fee de 0.001 ETH a BaseEasy antes del deploy
      const publicClient = createPublicClient({ chain: base, transport: http() });
      const feeTxHash = await walletClient.sendTransaction({
        to: '0xAC3a89EA9dA567e86E97FEe815b90b804dd2fc55' as `0x${string}`,
        value: parseEther('0.001'),
        account: walletClient.account,
        chain: base,
      });
      await publicClient.waitForTransactionReceipt({ hash: feeTxHash });

      // 4. Enviar tx del contrato desde la wallet del usuario
      const txHash = await walletClient.sendTransaction({
        data: deployData,
        account: walletClient.account,
        chain: base,
      });

      // 4. Esperar confirmación
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

      if (receipt.contractAddress) {
        setDeployedAddress(receipt.contractAddress);
        setDeployContract(null);
        const successMsg = isNFT
          ? `There it is. 🎉 Your NFT collection is live on Base.\n\nContract: ${receipt.contractAddress}\n\nGo check it on Basescan — that's your collection, on-chain, forever.`
          : `There it is. 🎉 Your token is live on Base.\n\nContract: ${receipt.contractAddress}\n\nGo check it on Basescan — that's your token, on-chain, forever.`;
        const updatedMessages = [...messages, { role: 'assistant' as const, content: successMsg }];
        setMessages(updatedMessages);
        if (isNFT) {
          const metadataPrompt = { role: 'user' as const, content: `The NFT collection was deployed successfully at ${receipt.contractAddress}. Now guide me through adding images and metadata to my collection.` };
          const metaRes = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: [...updatedMessages, metadataPrompt], context: 'deploy' }),
          });
          const metaData = await metaRes.json();
          setMessages(prev => [...prev, { role: 'assistant', content: metaData.message }]);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      if (msg.includes('rejected') || msg.includes('denied')) {
        setMessages(prev => [...prev, { role: 'assistant', content: "No worries — you cancelled the transaction. Hit Deploy again whenever you're ready." }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: `Something went wrong: ${msg}. Try again?` }]);
      }
    }
    setDeploying(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
          context: 'deploy',
          walletConnected: isConnected,
          walletAddress: address,
        }),
      });
      const data = await res.json();
      const parsed = parseDeployBlock(data.message);
      if (parsed) setDeployContract(parsed);
      const step = parseMiniAppStep(data.message);
      if (step !== null) setMiniAppStep(step);
      setMessages(prev => [...prev, { role: 'assistant', content: data.message.replace(/DEPLOY_CONTRACT:\{[^}]+\}/, '').replace(/MINIAPP_STEP:\d/, '').trim() }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "Something went wrong. Try again?" }]);
    }
    setLoading(false);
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
          <Link href="/deploy" style={{ fontSize: '14px', color: 'var(--blue-accent)', fontWeight: '600', textDecoration: 'none' }}>Easy Deploy</Link>
          <ConnectButton chainStatus="none" showBalance={false} />
        </div>
      </nav>

      {/* LAYOUT: contenido izquierda + Finn derecha */}
      <div style={{ display: 'flex', gap: '32px', maxWidth: '1200px', margin: '0 auto', padding: '40px 24px', alignItems: 'flex-start' }}>

        {/* IZQUIERDA — info y estado del deploy */}
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)', fontFamily: 'var(--font-serif)', marginBottom: '8px' }}>Easy Deploy</h1>
          <p style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '32px', lineHeight: 1.6 }}>
            Create tokens, NFTs and smart contracts on Base — no code required. Just tell Finn what you want to build.
          </p>

          {/* CARDS de lo que puedes crear */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
            {[
              { icon: '🪙', title: 'ERC-20 Token', desc: 'Your own fungible token on Base. Set name, symbol and supply.', message: 'I want to create an ERC-20 token' },
              { icon: '🖼️', title: 'NFT Collection', desc: 'Deploy an ERC-721 or ERC-1155 collection with metadata.', message: 'I want to create an NFT collection' },
              { icon: '🔵', title: 'Base Mini App', desc: 'Deploy a Mini App on Base App with MiniKit. Reach users where they already are.', message: 'I want to create a Base Mini App' },
            ].map((item) => (
              <button
                key={item.title}
                onClick={() => {
                  setMessages(prev => [...prev, { role: 'user', content: item.message }]);
                  setLoading(true);
                  fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: [...messages, { role: 'user', content: item.message }], context: 'deploy', walletConnected: isConnected, walletAddress: address }),
                  }).then(r => r.json()).then(data => {
                    const parsed = parseDeployBlock(data.message);
                    if (parsed) setDeployContract(parsed);
                    const step = parseMiniAppStep(data.message);
                    if (step !== null) setMiniAppStep(step);
                    setMessages(prev => [...prev, { role: 'assistant', content: data.message.replace(/DEPLOY_CONTRACT:\{[^}]+\}/, '').replace(/MINIAPP_STEP:\d/, '').trim() }]);
                    setLoading(false);
                  }).catch(() => setLoading(false));
                }}
                style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '20px', textAlign: 'left', cursor: 'pointer', transition: 'border-color 0.2s', fontFamily: 'var(--font-sans)' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--blue-accent)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--blue-mist)')}
              >
                <div style={{ fontSize: '28px', marginBottom: '10px' }}>{item.icon}</div>
                <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '6px' }}>{item.title}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item.desc}</div>
              </button>
            ))}
          </div>

          {/* MINI APP STEPPER */}
          {miniAppStep > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--blue-accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>Mini App Setup</div>
              {[
                { step: 1, icon: '📁', title: 'Get the template', desc: 'Clone the Base MiniKit starter repo', link: 'https://github.com/builders-garden/base-minikit-starter', linkLabel: 'Open on GitHub →' },
                { step: 2, icon: '🚀', title: 'Deploy to Vercel', desc: 'Import your repo and get a public URL', link: 'https://vercel.com', linkLabel: 'Open Vercel →' },
                { step: 3, icon: '🔑', title: 'Set environment variables', desc: 'Add API keys in Vercel settings', link: 'https://upstash.com', linkLabel: 'Get Redis keys (Upstash) →' },
                { step: 4, icon: '⚙️', title: 'Configure your manifest', desc: 'Set up account association with Farcaster', link: 'https://docs.base.org/builderkits/minikit/quickstart', linkLabel: 'Read the docs →' },
                { step: 5, icon: '✅', title: 'Validate your app', desc: 'Test your Mini App before going live', link: 'https://base.dev/preview', linkLabel: 'Open validator →' },
                { step: 6, icon: '🎨', title: 'Customize & build', desc: 'Edit app/page.tsx and make it yours', link: 'https://docs.base.org/builderkits/minikit/debugging', linkLabel: 'Debugging guide →' },
              ].map(({ step, icon, title, desc, link, linkLabel }) => {
                const isActive = miniAppStep === step;
                const isDone = miniAppStep > step;
                return (
                  <div key={step} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '12px 16px', borderRadius: '12px', marginBottom: '8px', background: isActive ? 'var(--blue-soft)' : isDone ? 'transparent' : 'transparent', border: isActive ? '1px solid var(--blue-accent)' : '1px solid transparent', opacity: isDone ? 0.5 : 1, transition: 'all 0.2s' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: isDone ? 'var(--blue-accent)' : isActive ? 'var(--blue-accent)' : 'var(--blue-mist)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isDone ? '14px' : '13px', color: isDone || isActive ? 'white' : 'var(--text-secondary)', fontWeight: '700', flexShrink: 0 }}>
                      {isDone ? '✓' : step}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: isActive ? 'var(--blue-deep)' : 'var(--text-primary)', marginBottom: '2px' }}>{icon} {title}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: isActive ? '6px' : '0' }}>{desc}</div>
                      {isActive && (
                        <a href={link} target="_blank" rel="noopener noreferrer" style={{ fontSize: '12px', color: 'var(--blue-accent)', fontWeight: '600', textDecoration: 'none' }}>{linkLabel}</a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {/* ESTADO — contrato generado, deploy button */}
          {!isConnected && (
            <div style={{ background: 'var(--blue-tint)', border: '1px solid var(--blue-mist)', borderRadius: '16px', padding: '24px', textAlign: 'center' }}>
              <p style={{ fontSize: '15px', color: 'var(--text-secondary)', marginBottom: '16px' }}>Connect your wallet to start deploying on Base.</p>
              <ConnectButton chainStatus="none" showBalance={false} />
            </div>
          )}

          {deployContract && isConnected && (
            <div style={{ background: 'var(--blue-tint)', border: '2px solid var(--blue-accent)', borderRadius: '16px', padding: '24px', marginTop: '8px' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--blue-accent)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ready to Deploy</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                {[
                  { label: 'Name', value: deployContract.name },
                  { label: 'Symbol', value: deployContract.symbol },
                  ...(deployContract.type === 'ERC721' ? [
                    { label: 'Max Supply', value: Number(deployContract.maxSupply).toLocaleString() },
                    { label: 'Mint Price', value: `${deployContract.mintPrice || '0'} ETH` },
                  ] : [
                    { label: 'Supply', value: Number(deployContract.supply).toLocaleString() },
                    { label: 'Mintable', value: deployContract.mintable ? 'Yes' : 'No' },
                  ]),
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--white)', borderRadius: '10px', padding: '10px 14px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>{item.label}</div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{item.value}</div>
                  </div>
                ))}
              </div>
              <button
                onClick={handleDeploy}
                disabled={deploying}
                style={{ width: '100%', background: deploying ? 'var(--blue-mist)' : 'var(--blue-accent)', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontSize: '15px', fontWeight: '700', cursor: deploying ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}
              >
                {deploying ? 'Deploying...' : 'Deploy to Base Mainnet →'}
              </button>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '8px' }}>Estimated gas: ~$0.01–0.05</div>
            </div>
          )}

          {deployedAddress && (
            <div style={{ background: '#f0fdf4', border: '2px solid #22c55e', borderRadius: '16px', padding: '24px', marginTop: '8px' }}>
              <div style={{ fontSize: '15px', fontWeight: '700', color: '#16a34a', marginBottom: '8px' }}>🎉 Token deployed!</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Contract address</div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', wordBreak: 'break-all', marginBottom: '12px' }}>{deployedAddress}</div>
              <a href={`https://basescan.org/address/${deployedAddress}`} target="_blank" rel="noopener noreferrer"
                style={{ fontSize: '13px', color: 'var(--blue-accent)', fontWeight: '600', textDecoration: 'none' }}>
                View on Basescan →
              </a>
            </div>
          )}
        </div>

        {/* DERECHA — Finn panel fijo */}
        <div style={{ width: '380px', flexShrink: 0, position: 'sticky', top: '24px' }}>
          <div style={{ background: 'var(--white)', border: '1px solid var(--blue-mist)', borderRadius: '20px', boxShadow: '0 4px 24px rgba(0,0,0,0.07)', display: 'flex', flexDirection: 'column', height: '600px', overflow: 'hidden' }}>
            {/* HEADER */}
            <div style={{ background: 'var(--blue-tint)', borderBottom: '1px solid var(--blue-mist)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', overflow: 'hidden', border: '1.5px solid var(--blue-mist)', flexShrink: 0 }}>
                <Image src="/Finn.png" alt="Finn" width={40} height={40} style={{ objectFit: 'cover', objectPosition: 'center top' }} />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Finn</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Your deploy guide</div>
              </div>
            </div>

            {/* MENSAJES */}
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

            {/* INPUT */}
            <div style={{ borderTop: '1px solid var(--blue-mist)', padding: '12px', display: 'flex', gap: '8px' }}>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                placeholder="Tell Finn what you want to build..."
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
