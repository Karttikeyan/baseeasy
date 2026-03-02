'use client';
import { useState, useEffect } from 'react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';

import Image from 'next/image';
import Link from 'next/link';
import AnimatedBackground from '../components/AnimatedBackground';
import { parseUnits, parseEther } from 'viem';
import { getContractAddresses } from '../../contracts/addresses';
import { VAULT_FACTORY_ABI, ERC20_ABI } from '../../contracts/abis';
import { base } from 'wagmi/chains';
import { useVaultInfo, useStakersCount, useRewardsPool, useTokenInfo, useVaultStakers } from '../../hooks/useVaultData';

type View = 'overview' | 'deploy' | 'manage';

interface TierBenefits {
  bronze: string[];
  silver: string[];
  gold: string[];
}

const DEFAULT_BENEFITS: TierBenefits = {
  bronze: ['Access to community Discord', 'Monthly newsletter'],
  silver: ['All Bronze benefits', 'Exclusive content access', 'Early announcements'],
  gold: ['All Silver benefits', 'Direct creator access', 'Exclusive merch discount', 'VIP events'],
};

function loadBenefits(vaultAddress: string): TierBenefits {
  if (typeof window === 'undefined') return DEFAULT_BENEFITS;
  try {
    const saved = localStorage.getItem(`benefits_${vaultAddress}`);
    return saved ? JSON.parse(saved) : DEFAULT_BENEFITS;
  } catch {
    return DEFAULT_BENEFITS;
  }
}

function saveBenefits(vaultAddress: string, benefits: TierBenefits) {
  if (typeof window === 'undefined') return;
  // Save in vault_benefits_ format compatible with vault page
  const formatted = {
    bronze: benefits.bronze.map(d => ({ description: d })),
    silver: benefits.silver.map(d => ({ description: d })),
    gold: benefits.gold.map(d => ({ description: d })),
  };
  localStorage.setItem(`vault_benefits_${vaultAddress.toLowerCase()}`, JSON.stringify(formatted));
  // Also save legacy format
  localStorage.setItem(`benefits_${vaultAddress}`, JSON.stringify(benefits));
}

export default function CreatorDashboard() {
  const { address, isConnected } = useAccount();
  const [selectedView, setSelectedView] = useState<View>('deploy');
  const [vaultChecked, setVaultChecked] = useState(false);

  const [tokenAddress, setTokenAddress] = useState('');
  const [apr, setApr] = useState('');
  const [bronzeTier, setBronzeTier] = useState('100');
  const [silverTier, setSilverTier] = useState('500');
  const [goldTier, setGoldTier] = useState('2000');

  const [fundAmount, setFundAmount] = useState('');
  const [newApr, setNewApr] = useState('');

  const [benefits, setBenefits] = useState<TierBenefits>(DEFAULT_BENEFITS);
  const [editingBenefits, setEditingBenefits] = useState(false);
  const [benefitsSaved, setBenefitsSaved] = useState(false);
  const [bronzeInput, setBronzeInput] = useState('');
  const [silverInput, setSilverInput] = useState('');
  const [goldInput, setGoldInput] = useState('');

  const { data: primaryVault, isLoading: vaultLoading } = useReadContract({
    address: getContractAddresses(base.id).vaultFactory as `0x${string}`,
    abi: VAULT_FACTORY_ABI,
    functionName: 'getCreatorPrimaryVault',
    args: address ? [address] : undefined,
  });

  const hasVault =
    primaryVault &&
    typeof primaryVault === 'string' &&
    primaryVault !== '0x0000000000000000000000000000000000000000';

  const vaultInfo = useVaultInfo(hasVault ? (primaryVault as `0x${string}`) : undefined);
  const { stakersCount } = useStakersCount(hasVault ? (primaryVault as `0x${string}`) : undefined);
  const { rewardsPool } = useRewardsPool(hasVault ? (primaryVault as `0x${string}`) : undefined);
  const tokenInfo = useTokenInfo(vaultInfo.tokenAddress as `0x${string}` | undefined, address);

  const { stakers } = useVaultStakers(hasVault ? (primaryVault as `0x${string}`) : undefined, Number(stakersCount || BigInt(0)));

  const { writeContract: createVault, data: createHash, isPending: isCreating } = useWriteContract();
  const { isSuccess: createSuccess } = useWaitForTransactionReceipt({ hash: createHash });
  const { writeContract: approveToken, data: approveHash, isPending: isApproving } = useWriteContract();
  const { isSuccess: approveSuccess } = useWaitForTransactionReceipt({ hash: approveHash });
  const { writeContract: fundRewards, data: fundHash, isPending: isFunding } = useWriteContract();
  const { isSuccess: fundSuccess } = useWaitForTransactionReceipt({ hash: fundHash });
  const { writeContract: updateAPR, data: updateHash, isPending: isUpdating } = useWriteContract();
  const { isSuccess: updateSuccess } = useWaitForTransactionReceipt({ hash: updateHash });

  useEffect(() => {
    if (isConnected) {
      const timer = setTimeout(() => {
        setVaultChecked(true);
        if (hasVault) {
          setSelectedView('overview');
        } else {
          setSelectedView('deploy');
        }
      }, 2000);
      if (!vaultLoading) {
        clearTimeout(timer);
        setVaultChecked(true);
        if (hasVault) {
          setSelectedView('overview');
        } else {
          setSelectedView('deploy');
        }
      }
      return () => clearTimeout(timer);
    }
  }, [vaultLoading, isConnected, hasVault]);

  useEffect(() => {
    if (hasVault && primaryVault) {
      const saved = loadBenefits(primaryVault as string);
      setBenefits(saved);
      setBronzeInput(saved.bronze.join('\n'));
      setSilverInput(saved.silver.join('\n'));
      setGoldInput(saved.gold.join('\n'));
    }
  }, [hasVault, primaryVault]);

  useEffect(() => {
    if (approveSuccess && fundAmount && primaryVault) {
      const amount = parseUnits(fundAmount, tokenInfo.decimals || 18);
      fundRewards({
        address: getContractAddresses(base.id).vaultFactory as `0x${string}`,
        abi: VAULT_FACTORY_ABI,
        functionName: 'fundRewardsPool',
        args: [primaryVault as `0x${string}`, amount],
      });
    }
  }, [approveSuccess]);

  useEffect(() => {
    if (fundSuccess) setFundAmount('');
  }, [fundSuccess]);

  const handleFundRewards = async () => {
    if (!fundAmount || !primaryVault || !vaultInfo.tokenAddress) return;
    const amount = parseUnits(fundAmount, tokenInfo.decimals || 18);
    approveToken({
      address: vaultInfo.tokenAddress as `0x${string}`,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [getContractAddresses(base.id).vaultFactory as `0x${string}`, amount],
    });
  };

  const handleUpdateAPR = () => {
    if (!newApr || !primaryVault) return;
    updateAPR({
      address: getContractAddresses(base.id).vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'updateAPR',
      args: [primaryVault as `0x${string}`, BigInt(newApr)],
    });
  };

  const handleDeploy = () => {
    if (!tokenAddress || !apr || !bronzeTier || !silverTier || !goldTier) {
      alert('Please fill all fields');
      return;
    }
    createVault({
      address: getContractAddresses(base.id).vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'createVault',
      args: [
        tokenAddress as `0x${string}`,
        BigInt(apr),
        parseUnits(bronzeTier, 18),
        parseUnits(silverTier, 18),
        parseUnits(goldTier, 18),
      ],
      value: parseEther('0.001'),
    });
  };

  const handleSaveBenefits = () => {
    if (!primaryVault) return;
    const newBenefits: TierBenefits = {
      bronze: bronzeInput.split('\n').map(s => s.trim()).filter(Boolean),
      silver: silverInput.split('\n').map(s => s.trim()).filter(Boolean),
      gold: goldInput.split('\n').map(s => s.trim()).filter(Boolean),
    };
    saveBenefits(primaryVault as string, newBenefits);
    setBenefits(newBenefits);
    setEditingBenefits(false);
    setBenefitsSaved(true);
    setTimeout(() => setBenefitsSaved(false), 3000);
  };

  const formatAmount = (amount: bigint | undefined, decimals = 18) => {
    if (!amount) return '0';
    return (Number(amount) / Number(BigInt(10 ** decimals))).toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  if (!isConnected) {
    return (
      <main className="h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1b35] to-[#0a1628] relative overflow-hidden flex items-center justify-center">
        
        <div className="relative z-10 text-center max-w-md mx-auto px-8">
          <div className="relative w-16 h-16 rounded-2xl overflow-hidden ring-2 ring-[#0052FF]/30 mx-auto mb-6">
            <Image src="/logo.jpg" alt="Creator Vault" fill sizes="64px" className="object-cover" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">Creator Dashboard</h2>
          <p className="text-gray-400 mb-8">Connect your wallet to continue</p>
          <ConnectButton />
        </div>
      </main>
    );
  }

  if (!vaultChecked) {
    return (
      <main className="h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1b35] to-[#0a1628] relative overflow-hidden flex items-center justify-center">
        
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0052FF]"></div>
          <p className="text-gray-400 text-sm">Loading...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1b35] to-[#0a1628] relative overflow-y-auto overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none"><AnimatedBackground /></div>
      

      <div className="relative z-10">
        <nav className="border-b border-white/[0.08] bg-[#0a1628]/60 backdrop-blur-2xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-8">
            <div className="flex items-center justify-between h-16 relative">
              <Link href="/" className="flex items-center gap-2" style={{textDecoration:"none", color:"white"}}>
                <div style={{position:"relative", width:"32px", height:"32px", borderRadius:"8px", overflow:"hidden", border:"2px solid rgba(0,82,255,0.3)", flexShrink:0}}>
                  <Image src="/logo.jpg" alt="Creator Vault" fill sizes="32px" style={{objectFit:"cover"}} />
                </div>
                <h1 className="text-base font-bold text-white">Creator Vault</h1>
              </Link>
              <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-2">
                <button
                  onClick={() => setSelectedView('overview')}
                  disabled={!hasVault}
                  className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'overview' ? 'bg-[#0052FF] text-white' : hasVault ? 'text-gray-400 hover:text-white' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
                  Overview
                </button>
                <button
                  onClick={() => setSelectedView('deploy')}
                  disabled={!!hasVault}
                  className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'deploy' ? 'bg-[#0052FF] text-white' : !hasVault ? 'text-gray-400 hover:text-white' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
                  Deploy
                </button>
                <button
                  onClick={() => setSelectedView('manage')}
                  disabled={!hasVault}
                  className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'manage' ? 'bg-[#0052FF] text-white' : hasVault ? 'text-gray-400 hover:text-white' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
                  Manage
                </button>
              </div>
              <ConnectButton />
            </div>
          </div>
        </nav>

        {/* Mobile tabs */}
        <div className="flex md:hidden justify-center gap-2 px-4 py-3 border-b border-white/[0.08] bg-[#0a1628]/60">
          <button onClick={() => setSelectedView('overview')} disabled={!hasVault}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'overview' ? 'bg-[#0052FF] text-white' : hasVault ? 'text-gray-400' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
            Overview
          </button>
          <button onClick={() => setSelectedView('deploy')} disabled={!!hasVault}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'deploy' ? 'bg-[#0052FF] text-white' : !hasVault ? 'text-gray-400' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
            Deploy
          </button>
          <button onClick={() => setSelectedView('manage')} disabled={!hasVault}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'manage' ? 'bg-[#0052FF] text-white' : hasVault ? 'text-gray-400' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
            Manage
          </button>
        </div>

        {/* Mobile tabs */}
        <div className="flex md:hidden justify-center gap-2 px-4 py-3 border-b border-white/[0.08] bg-[#0a1628]/60">
          <button onClick={() => setSelectedView('overview')} disabled={!hasVault}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'overview' ? 'bg-[#0052FF] text-white' : hasVault ? 'text-gray-400' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
            Overview
          </button>
          <button onClick={() => setSelectedView('deploy')} disabled={!!hasVault}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'deploy' ? 'bg-[#0052FF] text-white' : !hasVault ? 'text-gray-400' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
            Deploy
          </button>
          <button onClick={() => setSelectedView('manage')} disabled={!hasVault}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${selectedView === 'manage' ? 'bg-[#0052FF] text-white' : hasVault ? 'text-gray-400' : 'text-gray-600 opacity-50 cursor-not-allowed'}`}>
            Manage
          </button>
        </div>

        {selectedView === 'overview' && hasVault && (
          <div style={{maxWidth:"512px", margin:"0 auto", padding:"64px 32px"}}>
            <div style={{background:"linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))", border:"1px solid rgba(0,82,255,0.2)", borderRadius:"16px", padding:"32px", textAlign:"center"}}>
              <p className="text-sm text-gray-400 mb-2">Your Active Vault</p>
              <h2 className="text-3xl font-bold text-white mb-2">${tokenInfo.symbol}</h2>
              <p className="text-xs text-gray-500 font-mono mb-6 break-all">{(primaryVault as string)?.slice(0,6)}...{(primaryVault as string)?.slice(-4)}</p>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-[#0a1628]/60 rounded-xl p-4">
                  <p className="text-xs text-gray-400 mb-1">Total Locked</p>
                  <p className="text-2xl font-bold text-white">{formatAmount(vaultInfo.totalStaked)}</p>
                </div>
                <div className="bg-[#0a1628]/60 rounded-xl p-4">
                  <p className="text-xs text-gray-400 mb-1">APR</p>
                  <p className="text-2xl font-bold text-green-400">{vaultInfo.apr?.toString()}%</p>
                </div>
                <div className="bg-[#0a1628]/60 rounded-xl p-4">
                  <p className="text-xs text-gray-400 mb-1">Stakers</p>
                  <p className="text-2xl font-bold text-white">{stakersCount?.toString() || '0'}</p>
                </div>
                <div className="bg-[#0a1628]/60 rounded-xl p-4">
                  <p className="text-xs text-gray-400 mb-1">Rewards Pool</p>
                  <p className="text-2xl font-bold text-white">{formatAmount(rewardsPool)}</p>
                </div>
              </div>
              <div className="space-y-3">
                <button
                  onClick={() => setSelectedView('manage')}
                  className="w-full bg-gradient-to-r from-[#0052FF] to-[#0046DD] text-white py-4 rounded-xl font-bold hover:from-[#0046DD] hover:to-[#003BB8] transition-all">
                  Manage Vault
                </button>
                
                <a
                  href={`https://basescan.org/address/${primaryVault}`}
                  target="_blank"
                  style={{display:"block", width:"100%", background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.1)", color:"white", padding:"12px 0", borderRadius:"12px", fontWeight:"600", fontSize:"14px", textDecoration:"none", textAlign:"center"}}>
                  View on BaseScan
                </a>
              </div>
            </div>
          </div>
        )}

        {selectedView === 'deploy' && !hasVault && (
          <div style={{maxWidth:"512px", margin:"0 auto", padding:"48px 32px"}}>
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-white mb-3">What brings you here?</h2>
              <p className="text-gray-400">Choose your path to get started</p>
            </div>
            <div className="space-y-4 mb-10">
              <Link href="/explore" style={{display:'block', width:'100%'}}>
                <div style={{background:'linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'12px', padding:'20px', cursor:'pointer', boxSizing:'border-box'}}>
                  <div style={{display:'flex', alignItems:'center', gap:'16px'}}>
                    <div style={{width:'40px', height:'40px', background:'rgba(34,197,94,0.2)', borderRadius:'12px', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
                      <span style={{color:'#4ade80', fontSize:'20px'}}>⌕</span>
                    </div>
                    <div style={{flex:1}}>
                      <p style={{color:'white', fontWeight:'bold', fontSize:'15px'}}>I am a Holder</p>
                      <p style={{color:'#9ca3af', fontSize:'13px'}}>Browse vaults and stake to earn rewards</p>
                    </div>
                    <span style={{color:'#6b7280', fontSize:'18px'}}>›</span>
                  </div>
                </div>
              </Link>
              <button
                onClick={() => {
                  const form = document.getElementById('deploy-form');
                  if (form) form.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{width:'100%', background:'linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))', border:'1px solid rgba(0,82,255,0.2)', borderRadius:'12px', padding:'20px', textAlign:'left', marginTop:'16px', cursor:'pointer', boxSizing:'border-box'}}>
                <div style={{display:'flex', alignItems:'center', gap:'16px'}}>
                  <div style={{width:'40px', height:'40px', background:'rgba(0,82,255,0.2)', borderRadius:'12px', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
                    <span style={{color:'#0052FF', fontSize:'20px'}}>+</span>
                  </div>
                  <div style={{flex:1}}>
                    <p style={{color:'white', fontWeight:'bold', fontSize:'15px'}}>I am a Creator</p>
                    <p style={{color:'#9ca3af', fontSize:'13px'}}>Launch a vault with custom rewards and tiers</p>
                  </div>
                  <span style={{color:'#6b7280', fontSize:'18px'}}>›</span>
                </div>
              </button>
            </div>
            <div id="deploy-form" style={{background:"linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))", border:"1px solid rgba(0,82,255,0.2)", borderRadius:"16px", padding:"32px"}}>
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">Launch Your Vault</h2>
                <p className="text-gray-400 text-sm">Configure staking rewards and member tiers</p>
              </div>
              {isCreating && (
                <div className="mb-6 bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 flex items-center gap-3">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-400"></div>
                  <p className="text-blue-400 font-semibold">Creating vault...</p>
                </div>
              )}
              {createSuccess && (
                <div className="mb-6 bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                  <p className="text-green-400 font-semibold">Vault created!</p>
                </div>
              )}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Token Address</label>
                  <input
                    type="text"
                    value={tokenAddress}
                    onChange={(e) => setTokenAddress(e.target.value)}
                    placeholder="0x..."
                    style={{ color: 'white' }}
                    className="w-full bg-[#0a1628]/80 border border-white/10 rounded-xl px-4 py-4 text-white caret-white font-mono text-sm focus:outline-none focus:border-[#0052FF]"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">APR</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={apr}
                      onChange={(e) => setApr(e.target.value)}
                      placeholder="20"
                      style={{ color: 'white' }}
                      className="w-full bg-[#0a1628]/80 border border-white/10 rounded-xl px-4 py-6 text-white caret-white text-4xl font-bold text-center focus:outline-none focus:border-[#0052FF]"
                    />
                    <span className="absolute right-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-500">%</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-3">Member Tiers</label>
                  <div className="space-y-3">
                    {[
                      { emoji: '🥉', label: 'Bronze', value: bronzeTier, set: setBronzeTier, placeholder: '100' },
                      { emoji: '🥈', label: 'Silver', value: silverTier, set: setSilverTier, placeholder: '500' },
                      { emoji: '🥇', label: 'Gold', value: goldTier, set: setGoldTier, placeholder: '2000' },
                    ].map(({ emoji, label, value, set, placeholder }) => (
                      <div key={label} className="flex items-center gap-3">
                        <span className="text-xl w-7 text-center">{emoji}</span>
                        <input
                          type="number"
                          value={value}
                          onChange={(e) => set(e.target.value)}
                          placeholder={placeholder}
                          style={{ color: 'white' }}
                          className="flex-1 bg-[#0a1628]/80 border border-white/10 rounded-lg px-4 py-3 text-white caret-white text-lg font-bold focus:outline-none focus:border-[#0052FF]"
                        />
                        <span className="text-sm text-gray-400 w-14">{label}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Minimum tokens to reach each tier</p>
                </div>
                <button
                  onClick={handleDeploy}
                  disabled={isCreating}
                  className="w-full bg-gradient-to-r from-[#0052FF] to-[#0046DD] text-white py-5 rounded-xl font-bold text-lg hover:from-[#0046DD] hover:to-[#003BB8] transition-all disabled:opacity-50">
                  {isCreating ? 'Deploying...' : 'Deploy Vault'}
                </button>
                <p className="text-xs text-gray-500 text-center">Fee: 0.001 ETH</p>
              </div>
            </div>
          </div>
        )}

        {selectedView === 'manage' && hasVault && (
          <div style={{maxWidth:"1100px", margin:"0 auto", padding:"48px 32px"}}>
            <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:"24px", alignItems:"start"}}>
            <div style={{display:"flex", flexDirection:"column", gap:"24px"}}>
            <div style={{background:"linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"16px", padding:"24px"}}>
              <h3 className="text-lg font-bold text-white mb-4">Fund Rewards</h3>
              {(isApproving || isFunding) && (
                <div className="mb-4 bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400"></div>
                  <p className="text-blue-400 text-sm">{isApproving ? '1/2: Approving...' : '2/2: Funding...'}</p>
                </div>
              )}
              {fundSuccess && (
                <div className="mb-4 bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                  <p className="text-green-400 text-sm font-semibold">Rewards added!</p>
                </div>
              )}
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">Amount</label>
                <input
                  type="number"
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  placeholder="1000"
                  disabled={isApproving || isFunding}
                  style={{ color: 'white' }}
                  className="w-full bg-[#0a1628]/80 border border-white/10 rounded-xl px-4 py-6 text-white caret-white text-3xl font-bold text-center disabled:opacity-50"
                />
                <div className="flex justify-between mt-2 text-xs">
                  <span className="text-gray-500">Pool: {formatAmount(rewardsPool)}</span>
                  <span className="text-gray-400">{tokenInfo.symbol}</span>
                </div>
              </div>
              <button
                onClick={handleFundRewards}
                disabled={isApproving || isFunding || !fundAmount}
                className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-xl font-bold disabled:opacity-50 transition-all">
                {isApproving ? '1/2: Approving...' : isFunding ? '2/2: Funding...' : 'Add Rewards'}
              </button>
            </div>

            <div style={{background:"linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"16px", padding:"24px"}}>
              <h3 className="text-lg font-bold text-white mb-4">Update APR</h3>
              {updateSuccess && (
                <div className="mb-4 bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                  <p className="text-green-400 text-sm font-semibold">APR updated!</p>
                </div>
              )}
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">New APR</label>
                <div className="relative">
                  <input
                    type="number"
                    value={newApr}
                    onChange={(e) => setNewApr(e.target.value)}
                    placeholder="25"
                    disabled={isUpdating}
                    style={{ color: 'white' }}
                    className="w-full bg-[#0a1628]/80 border border-white/10 rounded-xl px-4 py-6 text-white caret-white text-3xl font-bold text-center disabled:opacity-50"
                  />
                  <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xl font-bold text-gray-500">%</span>
                </div>
                <p className="text-xs text-gray-500 mt-2 text-center">Current: {vaultInfo.apr?.toString()}%</p>
              </div>
              <button
                onClick={handleUpdateAPR}
                disabled={isUpdating || !newApr}
                className="w-full bg-[#0052FF] hover:bg-[#0046DD] text-white py-4 rounded-xl font-bold disabled:opacity-50 transition-all">
                {isUpdating ? 'Updating...' : 'Update APR'}
              </button>
            </div>

            <div style={{background:"linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"16px", padding:"24px"}}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-white">Member Benefits</h3>
                <button
                  onClick={() => {
                    setEditingBenefits(!editingBenefits);
                    if (!editingBenefits) {
                      setBronzeInput(benefits.bronze.join('\n'));
                      setSilverInput(benefits.silver.join('\n'));
                      setGoldInput(benefits.gold.join('\n'));
                    }
                  }}
                  className="text-sm text-[#0052FF] hover:text-blue-300 font-semibold transition-colors">
                  {editingBenefits ? 'Cancel' : 'Edit'}
                </button>
              </div>
              {benefitsSaved && (
                <div className="mb-4 bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                  <p className="text-green-400 text-sm font-semibold">Benefits saved!</p>
                </div>
              )}
              {editingBenefits ? (
                <div className="space-y-4">
                  <p className="text-xs text-gray-500">One benefit per line</p>
                  {[
                    { emoji: '🥉', label: 'Bronze', color: 'text-orange-400', value: bronzeInput, set: setBronzeInput },
                    { emoji: '🥈', label: 'Silver', color: 'text-gray-300', value: silverInput, set: setSilverInput },
                    { emoji: '🥇', label: 'Gold', color: 'text-yellow-400', value: goldInput, set: setGoldInput },
                  ].map(({ emoji, label, color, value, set }) => (
                    <div key={label}>
                      <label className={`block text-sm font-semibold mb-2 ${color}`}>{emoji} {label}</label>
                      <textarea
                        value={value}
                        onChange={(e) => set(e.target.value)}
                        rows={3}
                        style={{ color: 'white' }}
                        className="w-full bg-[#0a1628]/80 border border-white/10 rounded-xl px-4 py-3 text-white caret-white text-sm focus:outline-none focus:border-[#0052FF] resize-none"
                      />
                    </div>
                  ))}
                  <button
                    onClick={handleSaveBenefits}
                    className="w-full bg-gradient-to-r from-[#0052FF] to-[#0046DD] text-white py-3 rounded-xl font-bold transition-all">
                    Save Benefits
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {[
                    { emoji: '🥉', label: 'Bronze', color: 'text-orange-400', border: 'border-orange-500/20', items: benefits.bronze },
                    { emoji: '🥈', label: 'Silver', color: 'text-gray-300', border: 'border-gray-400/20', items: benefits.silver },
                    { emoji: '🥇', label: 'Gold', color: 'text-yellow-400', border: 'border-yellow-500/20', items: benefits.gold },
                  ].map(({ emoji, label, color, border, items }) => (
                    <div key={label} className={`bg-[#0a1628]/60 border ${border} rounded-xl p-4`}>
                      <p className={`text-sm font-bold mb-2 ${color}`}>{emoji} {label}</p>
                      <ul className="space-y-1">
                        {items.length > 0 ? items.map((item, i) => (
                          <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                            <span className="text-gray-600 mt-0.5">-</span>
                            {item}
                          </li>
                        )) : (
                          <li className="text-sm text-gray-600 italic">No benefits set</li>
                        )}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="text-center pb-8">
              <a href={`https://basescan.org/address/${primaryVault}`} target="_blank"
                style={{display:"inline-block", background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.1)", color:"white", padding:"12px 24px", borderRadius:"12px", fontWeight:"600", fontSize:"14px", textDecoration:"none"}}>
                View on BaseScan
              </a>
            </div>
            </div>

            {/* Holders */}
            <div style={{background:"linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"16px", padding:"24px", position:"sticky", top:"88px", maxHeight:"80vh", overflowY:"auto"}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"16px"}}>
                <h3 className="text-lg font-bold text-white">Holders</h3>
                <span style={{background:"rgba(0,82,255,0.15)", border:"1px solid rgba(0,82,255,0.3)", borderRadius:"20px", padding:"4px 12px", color:"#9ca3af", fontSize:"13px"}}>{stakers.length} stakers</span>
              </div>
              {stakers.length === 0 ? (
                <p style={{color:"#6b7280", fontSize:"14px", textAlign:"center", padding:"32px 0"}}>No holders yet</p>
              ) : (
                <div style={{display:"flex", flexDirection:"column", gap:"8px"}}>
                  <div style={{display:"grid", gridTemplateColumns:"1fr 60px 90px", gap:"8px", padding:"0 8px", marginBottom:"4px"}}>
                    <span style={{color:"#6b7280", fontSize:"11px"}}>ADDRESS</span>
                    <span style={{color:"#6b7280", fontSize:"11px", textAlign:"center"}}>TIER</span>
                    <span style={{color:"#6b7280", fontSize:"11px", textAlign:"right"}}>STAKED</span>
                  </div>
                  {stakers.map((staker, i) => {
                    if (!staker.address) return null;
                    const amt = Number(staker.stakedAmount || BigInt(0));
                    const gold = Number(vaultInfo.goldTier || BigInt(0));
                    const silver = Number(vaultInfo.silverTier || BigInt(0));
                    const bronze = Number(vaultInfo.bronzeTier || BigInt(0));
                    const tier = amt >= gold && gold > 0 ? {name:'Gold', emoji:'🥇'} : amt >= silver && silver > 0 ? {name:'Silver', emoji:'🥈'} : amt >= bronze && bronze > 0 ? {name:'Bronze', emoji:'🥉'} : null;
                    return (
                      <div key={i} style={{display:"grid", gridTemplateColumns:"1fr 60px 90px", gap:"8px", background:"rgba(10,22,40,0.6)", borderRadius:"10px", padding:"12px", alignItems:"center"}}>
                        <a href={`https://basescan.org/address/${staker.address}`} target="_blank" rel="noopener noreferrer"
                          style={{color:"#0052FF", fontSize:"13px", fontFamily:"monospace", textDecoration:"none"}}>
                          {staker.address.slice(0,6)}...{staker.address.slice(-4)}
                        </a>
                        <div style={{textAlign:"center"}}>
                          {tier ? <span style={{fontSize:"16px"}} title={tier.name}>{tier.emoji}</span> : <span style={{color:"#4b5563", fontSize:"12px"}}>—</span>}
                        </div>
                        <div style={{textAlign:"right"}}>
                          <p style={{color:"white", fontSize:"13px", fontWeight:"600"}}>{formatAmount(staker.stakedAmount)}</p>
                          <p style={{color:"#6b7280", fontSize:"10px"}}>{tokenInfo.symbol}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            </div>
          </div>
        )}
      </div>
    </main>
  );
}
