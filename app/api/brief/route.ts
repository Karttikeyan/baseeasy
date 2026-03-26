import { NextRequest, NextResponse } from 'next/server';

const MORALIS_API_KEY = process.env.MORALIS_API_KEY!;
const BASE_CHAIN_ID = '0x2105';

async function fetchMoralis(url: string) {
  const res = await fetch(url, { headers: { 'X-API-Key': MORALIS_API_KEY } });
  if (!res.ok) return null;
  return res.json();
}

async function getBaseBalances(address: string) {
  const [nativeData, tokensData] = await Promise.all([
    fetchMoralis(`https://deep-index.moralis.io/api/v2.2/${address}/balance?chain=${BASE_CHAIN_ID}`),
    fetchMoralis(`https://deep-index.moralis.io/api/v2.2/${address}/erc20?chain=${BASE_CHAIN_ID}`),
  ]);
  const nativeBalance = nativeData ? Number(nativeData.balance) / 1e18 : 0;
  const tokens = (tokensData || [])
    .filter((t: Record<string, string>) => Number(t.balance) > 0)
    .map((t: Record<string, string>) => ({
      name: t.name,
      symbol: t.symbol,
      balance: Number(t.balance) / Math.pow(10, Number(t.decimals || 18)),
      address: t.token_address,
    }))
    .slice(0, 10);
  return { nativeBalance, tokens };
}

async function getEthPrice() {
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true',
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return {
      usd: data.ethereum?.usd,
      change24h: data.ethereum?.usd_24h_change,
    };
  } catch {
    return null;
  }
}

async function getDefiLlamaBase() {
  try {
    const [protocolsRes, yieldsRes] = await Promise.all([
      fetch('https://api.llama.fi/v2/chains', { next: { revalidate: 3600 } }),
      fetch('https://yields.llama.fi/pools', { next: { revalidate: 3600 } }),
    ]);
    let baseTvl = null;
    if (protocolsRes.ok) {
      const chains = await protocolsRes.json();
      const base = chains.find((c: Record<string, unknown>) => c.name === 'Base');
      baseTvl = base ? base.tvl : null;
    }
    let topYields: unknown[] = [];
    if (yieldsRes.ok) {
      const yieldsData = await yieldsRes.json();
      topYields = (yieldsData.data || [])
        .filter((p: Record<string, unknown>) => p.chain === 'Base' && (p.apy as number) > 0 && (p.tvlUsd as number) > 100000)
        .sort((a: Record<string, unknown>, b: Record<string, unknown>) => (b.tvlUsd as number) - (a.tvlUsd as number))
        .slice(0, 5)
        .map((p: Record<string, unknown>) => ({
          protocol: p.project,
          pool: p.symbol,
          apy: Number(p.apy).toFixed(2),
          tvl: p.tvlUsd,
        }));
    }
    return { baseTvl, topYields };
  } catch {
    return { baseTvl: null, topYields: [] };
  }
}

async function getRecentTxs(address: string) {
  const data = await fetchMoralis(
    `https://deep-index.moralis.io/api/v2.2/${address}?chain=${BASE_CHAIN_ID}&limit=5`
  );
  if (!data?.result) return [];
  return data.result.map((tx: Record<string, string>) => ({
    hash: tx.hash,
    type: tx.input && tx.input !== '0x' ? 'contract' : 'transfer',
    value: Number(tx.value || 0) / 1e18,
    timestamp: tx.block_timestamp,
    to: tx.to_address,
  }));
}

export async function POST(req: NextRequest) {
  try {
    const { address } = await req.json();
    if (!address) return NextResponse.json({ error: 'No address' }, { status: 400 });
    const [balances, ethPrice, defi, recentTxs] = await Promise.all([
      getBaseBalances(address),
      getEthPrice(),
      getDefiLlamaBase(),
      getRecentTxs(address),
    ]);
    return NextResponse.json({
      address,
      portfolio: { nativeBalance: balances.nativeBalance, tokens: balances.tokens },
      market: { eth: ethPrice },
      defi: { baseTvl: defi.baseTvl, topYields: defi.topYields },
      activity: { recentTxs },
    });
  } catch (error) {
    console.error('Brief API error:', error);
    return NextResponse.json({ error: 'Failed to fetch brief data' }, { status: 500 });
  }
}
