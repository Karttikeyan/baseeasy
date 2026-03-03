'use client';
import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import AnimatedBackground from './components/AnimatedBackground';
import Image from 'next/image';
import Link from 'next/link';

export default function Home() {
  const [showHow, setShowHow] = useState(false);

  const ShieldIcon = () => (
    <svg style={{width:'20px',height:'20px'}} fill="#4ade80" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
  );
  const KeyIcon = () => (
    <svg style={{width:'20px',height:'20px'}} fill="#4ade80" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z" clipRule="evenodd" />
    </svg>
  );
  const CheckIcon = () => (
    <svg style={{width:'20px',height:'20px'}} fill="#4ade80" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
    </svg>
  );
  const GithubIcon = () => (
    <svg style={{width:'20px',height:'20px'}} fill="#4ade80" viewBox="0 0 24 24">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.605-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z"/>
    </svg>
  );

  const securityItems = [
    { label: 'Audited', desc: 'Slither analysis', icon: <ShieldIcon />, link: '/slither-report.txt', linkText: 'Report →' },
    { label: 'Non-custodial', desc: 'You own your keys', icon: <KeyIcon />, link: null, linkText: '' },
    { label: 'Verified', desc: 'On-chain contract', icon: <CheckIcon />, link: 'https://basescan.org/address/0x5d4aAE1184fb8DDd757df7E3Edd06d05792cb382', linkText: 'BaseScan →' },
    { label: 'Open Source', desc: 'Public repository', icon: <GithubIcon />, link: 'https://github.com/Karttikeyan/creator-vault-frontend', linkText: 'GitHub →' },
  ];

  return (
    <main style={{minHeight:'100vh', background:'linear-gradient(135deg, #0a1628, #0d1b35, #0a1628)', position:'relative', display:'flex', flexDirection:'column'}}>
      <div style={{position:'fixed', inset:0, zIndex:0, pointerEvents:'none'}}><AnimatedBackground /></div>

      <div style={{position:'relative', zIndex:10, flex:1, display:'flex', flexDirection:'column'}}>

        <nav style={{borderBottom:'1px solid rgba(255,255,255,0.08)', background:'rgba(10,22,40,0.6)', backdropFilter:'blur(24px)', position:'sticky', top:0, zIndex:50}}>
          <div style={{maxWidth:'1280px', margin:'0 auto', padding:'0 32px'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', height:'56px'}}>
              <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                <div style={{position:'relative', width:'32px', height:'32px', borderRadius:'8px', overflow:'hidden', border:'2px solid rgba(0,82,255,0.3)', flexShrink:0}}>
                  <Image src="/logo.jpg" alt="Creator Vault" fill sizes="32px" style={{objectFit:'cover'}} priority />
                </div>
                <span style={{color:'white', fontWeight:'bold', fontSize:'15px'}}>Creator Vault</span>
              </div>
              <div style={{display:'flex', alignItems:'center', gap:'20px'}}>
                <Link href="/explore" style={{color:'#9ca3af', fontSize:'14px', textDecoration:'none'}}>Explore</Link>
                <div style={{display:"flex", alignItems:"center", gap:"16px"}}>
                  <a href="https://creator-vault-1.gitbook.io/creator-vault-docs/" target="_blank" style={{color:"#9ca3af", fontSize:"14px", fontWeight:"600", textDecoration:"none"}}>Docs</a>
                  <ConnectButton />
                </div>
              </div>
            </div>
          </div>
        </nav>

        <div style={{flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'32px'}}>
          <div style={{maxWidth:'680px', width:'100%', margin:'0 auto'}}>

            <div style={{textAlign:'center', marginBottom:'36px'}}>
              <h1 style={{fontSize:'52px', fontWeight:'800', lineHeight:1.1, marginBottom:'14px',
                background:'linear-gradient(180deg, #ffffff 0%, #c0c0c0 60%, #808080 100%)',
                WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent'}}>
                The First Utility Layer
              </h1>
              <h2 style={{fontSize:'24px', fontWeight:'700', color:'white', marginBottom:'14px'}}>
                for Creator Tokens on Base
              </h2>
              <p style={{color:'#9ca3af', fontSize:'16px', lineHeight:1.6}}>
                Creator coins fail because they lack utility beyond speculation.{' '}
                <span style={{color:'white', fontWeight:'600'}}>We fix that.</span>
              </p>
            </div>

            <div style={{background:'linear-gradient(135deg, rgba(15,30,58,0.9), rgba(10,22,40,0.7))', border:'1px solid rgba(0,82,255,0.15)', borderRadius:'20px', padding:'24px', marginBottom:'28px'}}>
              {[
                {label:'Staking with APR', desc:'Earn real yield on your creator tokens'},
                {label:'Membership Tiers', desc:'Bronze, Silver & Gold unlockable benefits'},
                {label:'Real Holder Benefits', desc:'Discord, content, events and more'},
              ].map(({label, desc}, i) => (
                <div key={label} style={{display:'flex', alignItems:'center', gap:'16px', padding:'12px 0', borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.05)' : 'none', justifyContent:'center'}}>
                  <div style={{width:'32px', height:'32px', borderRadius:'50%', background:'rgba(34,197,94,0.15)', border:'1px solid rgba(34,197,94,0.2)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
                    <span style={{color:'#4ade80', fontSize:'16px'}}>✓</span>
                  </div>
                  <div>
                    <p style={{color:'white', fontWeight:'600', fontSize:'15px'}}>{label}</p>
                    <p style={{color:'#6b7280', fontSize:'13px'}}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div style={{display:'flex', gap:'14px', justifyContent:'center', marginBottom:'36px'}}>
              <Link href="/creator">
                <button style={{background:'linear-gradient(135deg, #0052FF, #0046DD)', color:'white', padding:'16px 40px', borderRadius:'14px', fontWeight:'bold', fontSize:'16px', border:'none', cursor:'pointer', display:'flex', alignItems:'center', gap:'8px', boxShadow:'0 8px 32px rgba(0,82,255,0.3)'}}>
                  Get Started <span style={{fontSize:'18px'}}>→</span>
                </button>
              </Link>
              <Link href="/explore">
                <button style={{background:'rgba(0,82,255,0.08)', color:'white', padding:'16px 40px', borderRadius:'14px', fontWeight:'600', fontSize:'16px', border:'1px solid rgba(0,82,255,0.2)', cursor:'pointer'}}>
                  Explore Vaults
                </button>
              </Link>
            </div>

            <div style={{borderTop:'1px solid rgba(255,255,255,0.06)', paddingTop:'28px', marginBottom:'24px'}}>
              <p style={{color:'#6b7280', fontSize:'11px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.1em', textAlign:'center', marginBottom:'18px'}}>Security</p>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:'12px'}}>
                {securityItems.map(({label, desc, icon, link, linkText}) => (
                  <div key={label} style={{background:'linear-gradient(135deg, rgba(15,30,58,0.9), rgba(10,22,40,0.7))', border:'1px solid rgba(0,82,255,0.15)', borderRadius:'14px', padding:'16px 10px', textAlign:'center'}}>
                    <div style={{width:'36px', height:'36px', borderRadius:'10px', background:'rgba(34,197,94,0.15)', border:'1px solid rgba(34,197,94,0.2)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 10px'}}>
                      {icon}
                    </div>
                    <p style={{color:'white', fontSize:'12px', fontWeight:'600', marginBottom:'4px'}}>{label}</p>
                    <p style={{color:'#6b7280', fontSize:'10px', marginBottom: link ? '6px' : '0'}}>{desc}</p>
                    {link && <a href={link} target="_blank" rel="noopener noreferrer" style={{color:'#0052FF', fontSize:'10px', textDecoration:'none', fontWeight:'600'}}>{linkText}</a>}
                  </div>
                ))}
              </div>
            </div>

            <div style={{textAlign:'center'}}>
              <button onClick={() => setShowHow(!showHow)}
                style={{color:'#6b7280', fontSize:'13px', fontWeight:'500', background:'none', border:'none', cursor:'pointer', display:'flex', alignItems:'center', gap:'6px', margin:'0 auto'}}>
                How it works <span style={{fontSize:'10px'}}>{showHow ? '▲' : '▼'}</span>
              </button>
              {showHow && (
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'14px', marginTop:'18px'}}>
                  {[
                    {n:'1', title:'Create', desc:'Deploy your vault and set APR & tiers'},
                    {n:'2', title:'Stake', desc:'Holders lock tokens and earn rewards'},
                    {n:'3', title:'Retain', desc:'Build an aligned, rewarded community'},
                  ].map(({n, title, desc}) => (
                    <div key={n} style={{background:'linear-gradient(135deg, rgba(15,30,58,0.9), rgba(10,22,40,0.7))', border:'1px solid rgba(0,82,255,0.15)', borderRadius:'14px', padding:'20px 14px'}}>
                      <div style={{width:'36px', height:'36px', background:'linear-gradient(135deg, #0052FF, #0046DD)', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:'bold', fontSize:'16px', margin:'0 auto 12px'}}>
                        {n}
                      </div>
                      <p style={{color:'white', fontWeight:'700', fontSize:'14px', marginBottom:'6px'}}>{title}</p>
                      <p style={{color:'#6b7280', fontSize:'12px', lineHeight:1.5}}>{desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

        <div style={{borderTop:'1px solid rgba(255,255,255,0.06)', background:'rgba(10,22,40,0.6)', backdropFilter:'blur(24px)', marginTop:'32px'}}>
          <div style={{maxWidth:'1280px', margin:'0 auto', padding:'14px 32px', display:'flex', justifyContent:'center', gap:'16px'}}>
            <span style={{color:'#4b5563', fontSize:'11px'}}>Built on <span style={{color:'#0052FF', fontWeight:'600'}}>Base</span></span>
            <span style={{color:'#4b5563', fontSize:'11px'}}>•</span>
            <a href="https://basescan.org/address/0x5d4aAE1184fb8DDd757df7E3Edd06d05792cb382" target="_blank" rel="noopener noreferrer" style={{color:'#4b5563', fontSize:'11px', textDecoration:'none'}}>Contract</a>
            <span style={{color:'#4b5563', fontSize:'11px'}}>•</span>
            <a href="mailto:creatorvaultsupport@gmail.com" style={{color:'#4b5563', fontSize:'11px', textDecoration:'none'}}>Contact</a>
          </div>
        </div>

      </div>
    </main>
  );
}
