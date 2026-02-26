'use client';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import AnimatedBackground from '../../components/AnimatedBackground';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useVaultInfo, useUserStake, useStakersCount, useRewardsPool, useTokenInfo, useVaultStakers } from '../../../hooks/useVaultData';
import { useStake, useUnstake, useClaimRewards, useApproveToken } from '../../../hooks/useVaultActions';
import { parseUnits } from 'viem';
import { getContractAddresses } from '../../../contracts/addresses';
import { useChainId } from 'wagmi';
import { loadBenefits, getBenefitsByTier, type VaultBenefits } from '../../../lib/benefits';

export default function VaultPage() {
  const params = useParams();
  const vaultAddress = params.address as `0x${string}`;
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const vaultInfo = useVaultInfo(vaultAddress);
  const { stakersCount } = useStakersCount(vaultAddress);
  const { rewardsPool } = useRewardsPool(vaultAddress);
  const tokenInfo = useTokenInfo(vaultInfo.tokenAddress as `0x${string}` | undefined, address);
  const userStake = useUserStake(vaultAddress, address);

  const { stakers } = useVaultStakers(vaultAddress, Number(stakersCount || BigInt(0)));

  // Calcular posición del usuario
  const userPosition = stakers.findIndex(s => s.address?.toLowerCase() === address?.toLowerCase()) + 1;
  const tierCounts = { gold: 0, silver: 0, bronze: 0 };
  const goldMin = Number(vaultInfo.goldTier || BigInt(0));
  const silverMin = Number(vaultInfo.silverTier || BigInt(0));
  const bronzeMin = Number(vaultInfo.bronzeTier || BigInt(0));
  stakers.forEach(s => {
    const amt = Number(s.stakedAmount || BigInt(0));
    if (amt >= goldMin && goldMin > 0) tierCounts.gold++;
    else if (amt >= silverMin && silverMin > 0) tierCounts.silver++;
    else if (amt >= bronzeMin && bronzeMin > 0) tierCounts.bronze++;
  });

  const [benefits, setBenefits] = useState<VaultBenefits | null>(null);
  const [showTiers, setShowTiers] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    const loadedBenefits = loadBenefits(vaultAddress) || loadBenefits(vaultInfo.tokenAddress || '');
    setBenefits(loadedBenefits);
  }, [vaultAddress, vaultInfo.tokenAddress]);

  const tierBenefits = benefits ? getBenefitsByTier(benefits, Number(userStake.tier || BigInt(0))) : [];

  const [stakeAmount, setStakeAmount] = useState('');
  const [unstakeAmount, setUnstakeAmount] = useState('');
  const [activeTab, setActiveTab] = useState<'stake' | 'unstake'>('stake');

  const approveHook = useApproveToken();
  const stakeHook = useStake();
  const unstakeHook = useUnstake();
  const claimHook = useClaimRewards();

  const getUserTier = (staked: bigint) => {
    const stakedNum = Number(staked);
    const bronze = Number(vaultInfo.bronzeTier || BigInt(0));
    const silver = Number(vaultInfo.silverTier || BigInt(0));
    const gold = Number(vaultInfo.goldTier || BigInt(0));
    if (stakedNum >= gold) return { name: 'Gold', emoji: '🥇' };
    if (stakedNum >= silver) return { name: 'Silver', emoji: '🥈' };
    if (stakedNum >= bronze) return { name: 'Bronze', emoji: '🥉' };
    return null;
  };

  const currentTier = getUserTier(userStake.stakedAmount || BigInt(0));

  const getNextTier = () => {
    const stakedNum = Number(userStake.stakedAmount || BigInt(0));
    const bronze = Number(vaultInfo.bronzeTier || BigInt(0));
    const silver = Number(vaultInfo.silverTier || BigInt(0));
    const gold = Number(vaultInfo.goldTier || BigInt(0));
    if (stakedNum < bronze) return { name: 'Bronze', emoji: '🥉', min: bronze };
    if (stakedNum < silver) return { name: 'Silver', emoji: '🥈', min: silver };
    if (stakedNum < gold) return { name: 'Gold', emoji: '🥇', min: gold };
    return null;
  };

  const nextTier = getNextTier();

  const handleStake = async () => {
    if (!stakeAmount || parseFloat(stakeAmount) <= 0) return;
    try {
      const amount = parseUnits(stakeAmount, tokenInfo.decimals || 18);
      await approveHook.approve(
        vaultInfo.tokenAddress as `0x${string}`,
        addresses.vaultFactory as `0x${string}`,
        amount
      );
      if (approveHook.isSuccess) {
        await stakeHook.stake(vaultAddress, amount);
        setStakeAmount('');
      }
    } catch (err) { console.error(err); }
  };

  const handleUnstake = async () => {
    if (!unstakeAmount || parseFloat(unstakeAmount) <= 0) return;
    try {
      const amount = parseUnits(unstakeAmount, tokenInfo.decimals || 18);
      await unstakeHook.unstake(vaultAddress, amount);
      setUnstakeAmount('');
    } catch (err) { console.error(err); }
  };

  const handleClaim = async () => {
    try { await claimHook.claimRewards(vaultAddress); } catch (err) { console.error(err); }
  };

  const formatAmount = (amount: bigint | undefined, decimals = 18) => {
    if (!amount) return '0';
    return (Number(amount) / Number(BigInt(10 ** decimals))).toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  const card = {background:'linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'16px', padding:'24px'};
  const cardBlue = {...card, border:'1px solid rgba(0,82,255,0.2)'};

  return (
    <main style={{minHeight:'100vh', background:'linear-gradient(135deg, #0a1628, #0d1b35, #0a1628)', position:'relative', overflowX:'hidden'}}>
      <div style={{position:'fixed', inset:0, zIndex:0, pointerEvents:'none'}}><AnimatedBackground /></div>

      <div style={{position:'relative', zIndex:10}}>
        <nav style={{borderBottom:'1px solid rgba(255,255,255,0.08)', background:'rgba(10,22,40,0.6)', backdropFilter:'blur(24px)', position:'sticky', top:0, zIndex:50}}>
          <div style={{maxWidth:'1280px', margin:'0 auto', padding:'0 32px'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', height:'64px'}}>
              <Link href="/" style={{display:'flex', alignItems:'center', gap:'8px', textDecoration:'none'}}>
                <div style={{position:'relative', width:'32px', height:'32px', borderRadius:'8px', overflow:'hidden', border:'2px solid rgba(0,82,255,0.3)', flexShrink:0}}>
                  <Image src="/logo.jpg" alt="Creator Vault" fill sizes="32px" style={{objectFit:'cover'}} />
                </div>
                <span style={{color:'white', fontWeight:'bold', fontSize:'15px'}}>Creator Vault</span>
              </Link>
              <ConnectButton />
            </div>
          </div>
        </nav>

        <div style={{maxWidth:'480px', margin:'0 auto', padding:'48px 32px', display:'flex', flexDirection:'column', gap:'24px'}}>

          {/* Header */}
          <div style={{textAlign:'center'}}>
            <div style={{display:'flex', alignItems:'center', justifyContent:'center', gap:'12px', marginBottom:'8px'}}>
              <div style={{width:'48px', height:'48px', background:'linear-gradient(135deg, #0052FF, #0046DD)', borderRadius:'12px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'22px', fontWeight:'bold', color:'white', flexShrink:0}}>
                {tokenInfo.symbol?.charAt(0) || 'V'}
              </div>
              <h1 style={{color:'white', fontSize:'32px', fontWeight:'800'}}>${tokenInfo.symbol} Vault</h1>
            </div>
            <p style={{color:'#6b7280', fontSize:'12px', fontFamily:'monospace'}}>{vaultAddress}</p>
          </div>

          {/* Stats */}
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:'12px'}}>
            {[
              {label:'APR', value:`${vaultInfo.apr?.toString() || '0'}%`, color:'#4ade80'},
              {label:'TVL', value:formatAmount(vaultInfo.totalStaked), color:'white'},
              {label:'Stakers', value:stakersCount?.toString() || '0', color:'white'},
              {label:'Rewards', value:formatAmount(rewardsPool), color:'white'},
            ].map(({label, value, color}) => (
              <div key={label} style={{textAlign:'center'}}>
                <p style={{color:'#9ca3af', fontSize:'11px', marginBottom:'4px'}}>{label}</p>
                <p style={{color, fontWeight:'bold', fontSize:'16px'}}>{value}</p>
              </div>
            ))}
          </div>

          {/* Leaderboard position - solo si conectado y stakeando */}
          {isConnected && userStake.stakedAmount && userStake.stakedAmount > BigInt(0) && stakers.length > 0 && (
            <div style={{background:'linear-gradient(135deg, rgba(15,30,58,0.95), rgba(10,22,40,0.9))', border:'1px solid rgba(0,82,255,0.2)', borderRadius:'16px', padding:'20px'}}>
              <h2 style={{color:'white', fontSize:'16px', fontWeight:'bold', marginBottom:'16px'}}>📊 Your Position</h2>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px', marginBottom:'16px'}}>
                <div style={{textAlign:'center', background:'rgba(10,22,40,0.6)', borderRadius:'12px', padding:'14px'}}>
                  <p style={{color:'#9ca3af', fontSize:'11px', marginBottom:'4px'}}>Rank</p>
                  <p style={{color:'white', fontSize:'24px', fontWeight:'bold'}}>#{userPosition || '—'}</p>
                  <p style={{color:'#6b7280', fontSize:'11px'}}>of {stakers.length} stakers</p>
                </div>
                <div style={{textAlign:'center', background:'rgba(10,22,40,0.6)', borderRadius:'12px', padding:'14px'}}>
                  <p style={{color:'#9ca3af', fontSize:'11px', marginBottom:'4px'}}>Top</p>
                  <p style={{color:'#4ade80', fontSize:'24px', fontWeight:'bold'}}>{userPosition && stakers.length ? Math.round((userPosition / stakers.length) * 100) : '—'}%</p>
                  <p style={{color:'#6b7280', fontSize:'11px'}}>of holders</p>
                </div>
              </div>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'8px'}}>
                {[
                  {emoji:'🥇', label:'Gold', count:tierCounts.gold},
                  {emoji:'🥈', label:'Silver', count:tierCounts.silver},
                  {emoji:'🥉', label:'Bronze', count:tierCounts.bronze},
                ].map(({emoji, label, count}) => (
                  <div key={label} style={{textAlign:'center', background:'rgba(10,22,40,0.4)', borderRadius:'8px', padding:'10px'}}>
                    <p style={{fontSize:'16px', marginBottom:'2px'}}>{emoji}</p>
                    <p style={{color:'white', fontSize:'16px', fontWeight:'bold'}}>{count}</p>
                    <p style={{color:'#6b7280', fontSize:'10px'}}>{label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isConnected ? (
            <div style={cardBlue}>
              <div style={{textAlign:'center', padding:'16px 0'}}>
                <h2 style={{color:'white', fontSize:'22px', fontWeight:'bold', marginBottom:'12px'}}>Connect Wallet</h2>
                <p style={{color:'#9ca3af', marginBottom:'24px'}}>Connect to stake and earn rewards</p>
                <ConnectButton />
              </div>
            </div>
          ) : (
            <>
              {/* Position card */}
              <div style={cardBlue}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
                  <h2 style={{color:'white', fontSize:'20px', fontWeight:'bold'}}>Your Position</h2>
                  {currentTier && (
                    <div style={{display:'flex', alignItems:'center', gap:'8px', background:'rgba(10,22,40,0.6)', borderRadius:'8px', padding:'8px 12px', border:'1px solid rgba(255,255,255,0.1)'}}>
                      <span style={{fontSize:'20px'}}>{currentTier.emoji}</span>
                      <div>
                        <p style={{color:'#9ca3af', fontSize:'10px'}}>Tier</p>
                        <p style={{color:'white', fontSize:'13px', fontWeight:'bold'}}>{currentTier.name}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div style={{display:'flex', justifyContent:'space-between', marginBottom:'20px'}}>
                  <div>
                    <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'4px'}}>Staked</p>
                    <p style={{color:'white', fontSize:'20px', fontWeight:'bold'}}>{formatAmount(userStake.stakedAmount)}</p>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'4px'}}>Wallet</p>
                    <p style={{color:'white', fontSize:'20px', fontWeight:'bold'}}>{formatAmount(tokenInfo.balance)}</p>
                  </div>
                </div>

                {userStake.rewards && userStake.rewards > BigInt(0) && (
                  <div style={{background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)', borderRadius:'12px', padding:'16px', textAlign:'center', marginBottom:'20px'}}>
                    <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'8px'}}>Rewards Available</p>
                    <p style={{color:'#4ade80', fontSize:'28px', fontWeight:'bold', marginBottom:'12px'}}>+{formatAmount(userStake.rewards)}</p>
                    <button onClick={handleClaim} disabled={claimHook.isPending}
                      style={{width:'100%', background:'#22c55e', color:'white', padding:'12px', borderRadius:'8px', fontWeight:'bold', border:'none', cursor:'pointer', opacity:claimHook.isPending?0.5:1}}>
                      {claimHook.isPending ? 'Claiming...' : 'Claim Rewards'}
                    </button>
                  </div>
                )}

                {/* Tabs */}
                <div style={{display:'flex', gap:'8px', marginBottom:'20px'}}>
                  {(['stake','unstake'] as const).map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                      style={{flex:1, padding:'12px', borderRadius:'12px', fontWeight:'600', border:'none', cursor:'pointer',
                        background: activeTab===tab ? 'linear-gradient(135deg, #0052FF, #0046DD)' : 'rgba(255,255,255,0.05)',
                        color: activeTab===tab ? 'white' : '#9ca3af'}}>
                      {tab.charAt(0).toUpperCase()+tab.slice(1)}
                    </button>
                  ))}
                </div>

                {activeTab === 'stake' ? (
                  <div style={{display:'flex', flexDirection:'column', gap:'16px'}}>
                    <div>
                      <div style={{display:'flex', justifyContent:'space-between', marginBottom:'8px'}}>
                        <span style={{color:'#9ca3af', fontSize:'13px'}}>Amount to stake</span>
                        <button onClick={() => setStakeAmount(formatAmount(tokenInfo.balance))}
                          style={{color:'#0052FF', fontSize:'12px', fontWeight:'600', background:'none', border:'none', cursor:'pointer'}}>
                          Max: {formatAmount(tokenInfo.balance)}
                        </button>
                      </div>
                      <div style={{position:'relative'}}>
                        <input type="number" value={stakeAmount} onChange={e => setStakeAmount(e.target.value)}
                          placeholder="0"
                          style={{width:'100%', background:'rgba(10,22,40,0.8)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'12px', padding:'24px 60px 24px 16px', color:'white', fontSize:'32px', fontWeight:'bold', textAlign:'center', outline:'none', boxSizing:'border-box'}} />
                        <span style={{position:'absolute', right:'16px', top:'50%', transform:'translateY(-50%)', color:'#6b7280', fontSize:'16px'}}>{tokenInfo.symbol}</span>
                      </div>
                    </div>
                    {stakeAmount && parseFloat(stakeAmount) > 0 && (
                      <div style={{background:'rgba(10,22,40,0.6)', borderRadius:'12px', padding:'16px'}}>
                        <p style={{color:'#9ca3af', fontSize:'12px', marginBottom:'4px'}}>Estimated yearly earnings</p>
                        <p style={{color:'white', fontSize:'22px', fontWeight:'bold'}}>~{(parseFloat(stakeAmount) * (Number(vaultInfo.apr) || 0) / 100).toFixed(2)} {tokenInfo.symbol}</p>
                      </div>
                    )}
                    <button onClick={handleStake} disabled={!stakeAmount || approveHook.isPending || stakeHook.isPending}
                      style={{width:'100%', background:'linear-gradient(135deg, #0052FF, #0046DD)', color:'white', padding:'20px', borderRadius:'12px', fontWeight:'bold', fontSize:'17px', border:'none', cursor:'pointer', opacity:(!stakeAmount||approveHook.isPending||stakeHook.isPending)?0.5:1}}>
                      {approveHook.isPending || stakeHook.isPending ? 'Processing...' : 'Stake Tokens'}
                    </button>
                  </div>
                ) : (
                  <div style={{display:'flex', flexDirection:'column', gap:'16px'}}>
                    <div>
                      <div style={{display:'flex', justifyContent:'space-between', marginBottom:'8px'}}>
                        <span style={{color:'#9ca3af', fontSize:'13px'}}>Amount to unstake</span>
                        <button onClick={() => setUnstakeAmount(formatAmount(userStake.stakedAmount))}
                          style={{color:'#0052FF', fontSize:'12px', fontWeight:'600', background:'none', border:'none', cursor:'pointer'}}>
                          Max: {formatAmount(userStake.stakedAmount)}
                        </button>
                      </div>
                      <div style={{position:'relative'}}>
                        <input type="number" value={unstakeAmount} onChange={e => setUnstakeAmount(e.target.value)}
                          placeholder="0"
                          style={{width:'100%', background:'rgba(10,22,40,0.8)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'12px', padding:'24px 60px 24px 16px', color:'white', fontSize:'32px', fontWeight:'bold', textAlign:'center', outline:'none', boxSizing:'border-box'}} />
                        <span style={{position:'absolute', right:'16px', top:'50%', transform:'translateY(-50%)', color:'#6b7280', fontSize:'16px'}}>{tokenInfo.symbol}</span>
                      </div>
                    </div>
                    <button onClick={handleUnstake} disabled={!unstakeAmount || unstakeHook.isPending}
                      style={{width:'100%', background:'rgba(255,255,255,0.08)', border:'2px solid rgba(255,255,255,0.2)', color:'white', padding:'20px', borderRadius:'12px', fontWeight:'bold', fontSize:'17px', cursor:'pointer', opacity:(!unstakeAmount||unstakeHook.isPending)?0.5:1}}>
                      {unstakeHook.isPending ? 'Processing...' : 'Unstake Tokens'}
                    </button>
                  </div>
                )}
              </div>

              {/* Benefits */}
              {tierBenefits.length > 0 && (
                <div style={card}>
                  <h2 style={{color:'white', fontSize:'18px', fontWeight:'bold', marginBottom:'4px'}}>✨ Your Benefits</h2>
                  <p style={{color:'#9ca3af', fontSize:'13px', marginBottom:'16px'}}>Unlocked for {currentTier?.name} tier</p>
                  <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                    {tierBenefits.map((benefit, idx) => (
                      <div key={idx} style={{background:'rgba(10,22,40,0.6)', borderRadius:'12px', padding:'14px', border:'1px solid rgba(34,197,94,0.2)', display:'flex', gap:'12px', alignItems:'flex-start'}}>
                        <span style={{color:'#4ade80', fontSize:'16px', flexShrink:0}}>✓</span>
                        <div>
                          <p style={{color:'white', fontWeight:'500'}}>{benefit.description}</p>
                          {benefit.link && (
                            <a href={benefit.link.startsWith('http') ? benefit.link : `https://${benefit.link}`} target="_blank" rel="noopener noreferrer"
                              style={{color:'#0052FF', fontSize:'13px'}}>
                              {benefit.link}
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tiers */}
              <div style={card}>
                <button onClick={() => setShowTiers(!showTiers)}
                  style={{width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center', background:'none', border:'none', cursor:'pointer', padding:0}}>
                  <span style={{color:'white', fontSize:'16px', fontWeight:'bold'}}>Membership Tiers</span>
                  <span style={{color:'#9ca3af'}}>{showTiers ? '▲' : '▼'}</span>
                </button>
                {showTiers && (
                  <div style={{marginTop:'16px', display:'flex', flexDirection:'column', gap:'8px'}}>
                    {[
                      {name:'Bronze', emoji:'🥉', min:vaultInfo.bronzeTier},
                      {name:'Silver', emoji:'🥈', min:vaultInfo.silverTier},
                      {name:'Gold', emoji:'🥇', min:vaultInfo.goldTier},
                    ].map((tier) => {
                      const isActive = currentTier?.name === tier.name;
                      const isUnlocked = (userStake.stakedAmount || BigInt(0)) >= (tier.min || BigInt(0));
                      return (
                        <div key={tier.name} style={{display:'flex', justifyContent:'space-between', alignItems:'center', background:'rgba(10,22,40,0.4)', borderRadius:'8px', padding:'10px 14px', border:`1px solid ${isActive ? 'rgba(0,82,255,0.5)' : 'rgba(255,255,255,0.05)'}`}}>
                          <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                            <span style={{fontSize:'18px'}}>{tier.emoji}</span>
                            <div>
                              <p style={{color:'white', fontSize:'13px', fontWeight:'bold'}}>{tier.name}</p>
                              <p style={{color:'#6b7280', fontSize:'11px'}}>{tier.min?.toString()}+ tokens</p>
                            </div>
                          </div>
                          <span style={{color: isUnlocked ? '#4ade80' : '#4b5563', fontSize:'18px'}}>{isUnlocked ? '✓' : '🔒'}</span>
                        </div>
                      );
                    })}
                    {nextTier && (
                      <div style={{marginTop:'8px', paddingTop:'12px', borderTop:'1px solid rgba(255,255,255,0.05)'}}>
                        <div style={{display:'flex', justifyContent:'space-between', marginBottom:'6px'}}>
                          <span style={{color:'#9ca3af', fontSize:'12px'}}>Next: {nextTier.name}</span>
                          <span style={{color:'white', fontSize:'12px', fontWeight:'600'}}>{Math.round((Number(userStake.stakedAmount||BigInt(0)) / nextTier.min) * 100)}%</span>
                        </div>
                        <div style={{width:'100%', background:'rgba(10,22,40,0.6)', borderRadius:'999px', height:'6px'}}>
                          <div style={{width:`${Math.min((Number(userStake.stakedAmount||BigInt(0))/nextTier.min)*100,100)}%`, background:'linear-gradient(135deg, #0052FF, #0046DD)', height:'100%', borderRadius:'999px'}} />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Vault Info */}
              <div style={card}>
                <button onClick={() => setShowInfo(!showInfo)}
                  style={{width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center', background:'none', border:'none', cursor:'pointer', padding:0}}>
                  <span style={{color:'white', fontSize:'16px', fontWeight:'bold'}}>Vault Info</span>
                  <span style={{color:'#9ca3af'}}>{showInfo ? '▲' : '▼'}</span>
                </button>
                {showInfo && (
                  <div style={{marginTop:'16px', display:'flex', flexDirection:'column', gap:'12px'}}>
                    {[
                      {label:'Creator', value:`${vaultInfo.creator?.slice(0,6)}...${vaultInfo.creator?.slice(-4)}`},
                      {label:'Token', value:`\$${tokenInfo.symbol}`},
                    ].map(({label, value}) => (
                      <div key={label} style={{display:'flex', justifyContent:'space-between', paddingBottom:'12px', borderBottom:'1px solid rgba(255,255,255,0.05)'}}>
                        <span style={{color:'#9ca3af', fontSize:'14px'}}>{label}</span>
                        <span style={{color:'white', fontWeight:'600', fontSize:'14px'}}>{value}</span>
                      </div>
                    ))}
                    <div style={{display:'flex', justifyContent:'space-between'}}>
                      <span style={{color:'#9ca3af', fontSize:'14px'}}>Contract</span>
                      <a href={`https://basescan.org/address/${vaultAddress}`} target="_blank" rel="noopener noreferrer"
                        style={{color:'#0052FF', fontSize:'13px', fontFamily:'monospace'}}>
                        {vaultAddress.slice(0,6)}...{vaultAddress.slice(-4)}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
