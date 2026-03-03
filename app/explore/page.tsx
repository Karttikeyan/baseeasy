'use client';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import AnimatedBackground from '../components/AnimatedBackground';
import Image from 'next/image';
import Link from 'next/link';
import { useVaultInfo, useStakersCount } from '../../hooks/useVaultData';

const KNOWN_VAULTS = [
  {
    address: '0xe6d9ACAe3eC2c34836bb5449e0782746Fad4Df55',
    symbol: 'KARTTIKEYA',
    letter: 'K',
  }
];

function VaultCard({ address, symbol, letter }: { address: string, symbol: string, letter: string }) {
  const vaultInfo = useVaultInfo(address as `0x${string}`);
  const { stakersCount } = useStakersCount(address as `0x${string}`);

  const formatAmount = (amount: bigint | undefined) => {
    if (!amount) return '0';
    return (Number(amount) / 1e18).toLocaleString(undefined, { maximumFractionDigits: 0 });
  };

  return (
    <Link href={`/vault/${address}`} style={{display:'block'}}>
      <div style={{background:'linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))', border:'1px solid rgba(0,82,255,0.2)', borderRadius:'16px', padding:'24px', cursor:'pointer', transition:'border-color 0.2s'}}>
        <div style={{width:'48px', height:'48px', background:'linear-gradient(135deg, #0052FF, #0046DD)', borderRadius:'12px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'20px', fontWeight:'bold', color:'white', marginBottom:'16px'}}>
          {letter}
        </div>
        <h3 style={{color:'white', fontWeight:'bold', fontSize:'18px', marginBottom:'4px'}}>${symbol}</h3>
        <p style={{color:'#6b7280', fontSize:'12px', fontFamily:'monospace', marginBottom:'16px'}}>{address.slice(0,10)}...{address.slice(-8)}</p>
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px', marginBottom:'16px'}}>
          <div>
            <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'4px'}}>TVL</p>
            <p style={{color:'white', fontWeight:'bold', fontSize:'16px'}}>{formatAmount(vaultInfo.totalStaked)}</p>
          </div>
          <div>
            <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'4px'}}>APR</p>
            <p style={{color:'#4ade80', fontWeight:'bold', fontSize:'16px'}}>{vaultInfo.apr?.toString() || '0'}%</p>
          </div>
          <div>
            <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'4px'}}>Stakers</p>
            <p style={{color:'white', fontWeight:'bold', fontSize:'16px'}}>{stakersCount?.toString() || '0'}</p>
          </div>
          <div>
            <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'4px'}}>Tiers</p>
            <p style={{color:'white', fontSize:'14px'}}>🥉🥈🥇</p>
          </div>
        </div>
        <div style={{borderTop:'1px solid rgba(255,255,255,0.05)', paddingTop:'12px', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
          <span style={{color:'white', fontSize:'14px', fontWeight:'600', background:'linear-gradient(135deg, #0052FF, #0046DD)', padding:'8px 20px', borderRadius:'8px'}}>Stake now</span>
          <span style={{color:'#0052FF', fontSize:'18px'}}>›</span>
        </div>
      </div>
    </Link>
  );
}

export default function ExplorePage() {
  return (
    <main className="h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1b35] to-[#0a1628] relative overflow-y-auto overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none"><AnimatedBackground /></div>

      <div className="relative z-10">
        <nav style={{borderBottom:'1px solid rgba(255,255,255,0.08)', background:'rgba(10,22,40,0.6)', backdropFilter:'blur(24px)', position:'sticky', top:0, zIndex:50}}>
          <div style={{maxWidth:'1280px', margin:'0 auto', padding:'0 32px'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', height:'64px'}}>
              <Link href="/" style={{display:'flex', alignItems:'center', gap:'8px'}}>
                <div style={{width:'32px', height:'32px', borderRadius:'8px', overflow:'hidden', border:'2px solid rgba(0,82,255,0.3)', position:'relative', flexShrink:0}}>
                  <Image src="/logo.jpg" alt="Creator Vault" fill sizes="32px" className="object-cover" />
                </div>
                <span style={{color:'white', fontWeight:'bold', fontSize:'15px'}}>Creator Vault</span>
              </Link>
              <div style={{display:'flex', alignItems:'center', gap:'24px'}}>
                <Link href="/explore" style={{color:'white', fontWeight:'600', fontSize:'14px'}}>Explore</Link>
                <Link href="/creator" style={{color:'#9ca3af', fontSize:'14px'}}>Dashboard</Link>
                <div style={{display:"flex", alignItems:"center", gap:"16px"}}>
                  <a href="https://creator-vault-1.gitbook.io/creator-vault-docs/" target="_blank" style={{color:"#9ca3af", fontSize:"14px", fontWeight:"600", textDecoration:"none"}}>Docs</a>
                  <ConnectButton />
                </div>
              </div>
            </div>
          </div>
        </nav>

        <div style={{maxWidth:'900px', margin:'0 auto', padding:'64px 32px'}}>
          <div style={{textAlign:'center', marginBottom:'48px'}}>
            <h2 style={{fontSize:'40px', fontWeight:'800', color:'white', marginBottom:'12px'}}>Explore Vaults</h2>
            <p style={{color:'#9ca3af', fontSize:'18px'}}>Stake tokens, unlock benefits, earn rewards</p>
          </div>

          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(280px, 1fr))', gap:'24px', maxWidth:'600px', margin:'0 auto'}}>
            {KNOWN_VAULTS.map(vault => (
              <VaultCard key={vault.address} {...vault} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
