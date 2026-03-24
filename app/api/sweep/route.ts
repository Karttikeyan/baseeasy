import { NextRequest, NextResponse } from 'next/server';

const MORALIS_API_KEY = process.env.MORALIS_API_KEY!;

const CHAINS = [
  { id: '0x1',        name: 'Ethereum',      symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://eth.llamarpc.com' },
  { id: '0x89',       name: 'Polygon',       symbol: 'POL',  coingeckoId: 'matic-network',   rpcUrl: 'https://polygon.llamarpc.com' },
  { id: '0xa',        name: 'Optimism',      symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://mainnet.optimism.io' },
  { id: '0xa4b1',     name: 'Arbitrum One',  symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://arb1.arbitrum.io/rpc' },
  { id: '0x2105',     name: 'Base',          symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://mainnet.base.org' },
  { id: '0xa86a',     name: 'Avalanche',     symbol: 'AVAX', coingeckoId: 'avalanche-2',     rpcUrl: 'https://api.avax.network/ext/bc/C/rpc' },
  { id: '0x38',       name: 'BNB Chain',     symbol: 'BNB',  coingeckoId: 'binancecoin',     rpcUrl: 'https://bsc-dataseed.binance.org' },
  { id: '0xfa',       name: 'Fantom',        symbol: 'FTM',  coingeckoId: 'fantom',          rpcUrl: 'https://rpc.ftm.tools' },
  { id: '0x19',       name: 'Cronos',        symbol: 'CRO',  coingeckoId: 'crypto-com-chain',rpcUrl: 'https://evm.cronos.org' },
  { id: '0x152',      name: 'zkSync Era',    symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://mainnet.era.zksync.io' },
  { id: '0x44d',      name: 'Polygon zkEVM', symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://zkevm-rpc.com' },
  { id: '0xe708',     name: 'Linea',         symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://rpc.linea.build' },
  { id: '0x1388',     name: 'Mantle',        symbol: 'MNT',  coingeckoId: 'mantle',          rpcUrl: 'https://rpc.mantle.xyz' },
  { id: '0x1284',     name: 'Moonbeam',      symbol: 'GLMR', coingeckoId: 'moonbeam',        rpcUrl: 'https://rpc.api.moonbeam.network' },
  { id: '0x504',      name: 'Moonriver',     symbol: 'MOVR', coingeckoId: 'moonriver',       rpcUrl: 'https://rpc.api.moonriver.moonbeam.network' },
  { id: '0x64',       name: 'Gnosis',        symbol: 'xDAI', coingeckoId: 'xdai',            rpcUrl: 'https://rpc.gnosischain.com' },
  { id: '0x46f',      name: 'Scroll',        symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://rpc.scroll.io' },
  { id: '0xcc',       name: 'Metis',         symbol: 'METIS',coingeckoId: 'metis-token',     rpcUrl: 'https://andromeda.metis.io/?owner=1088' },
  { id: '0x13e31',    name: 'Blast',         symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://rpc.blast.io' },
  { id: '0xa9',       name: 'Manta Pacific', symbol: 'ETH',  coingeckoId: 'ethereum',        rpcUrl: 'https://pacific-rpc.manta.network/http' },
];

const GAS_SAFETY_BUFFER = 2.0;
const BRIDGE_GAS_BY_CHAIN: Record<string, number> = {
  '0x1':     500000,  // Ethereum
  '0x89':    300000,  // Polygon
  '0xa':     300000,  // Optimism
  '0xa4b1':  300000,  // Arbitrum
  '0x2105':  300000,  // Base
  '0xa86a':  400000,  // Avalanche
  '0x38':    400000,  // BNB Chain
  '0x152':   500000,  // zkSync Era
  '0x44d':   500000,  // Polygon zkEVM
  '0xe708':  300000,  // Linea
  '0x1388':  300000,  // Mantle
  '0x1284':  300000,  // Moonbeam
  '0x504':   300000,  // Moonriver
  '0x64':    300000,  // Gnosis
  '0x46f':   500000,  // Scroll
  '0xcc':    300000,  // Metis
  '0x13e31': 300000,  // Blast
  '0xa9':    300000,  // Manta Pacific
};
const BRIDGE_GAS_ESTIMATE = 400000;

async function getGasPrice(rpcUrl: string): Promise<bigint> {
  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'eth_gasPrice', params: [], id: 1 }),
    });
    const data = await res.json();
    return BigInt(data.result || '0x0');
  } catch {
    return BigInt(0);
  }
}

async function getNativePrices(): Promise<Record<string, number>> {
  try {
    const ids = [...new Set(CHAINS.map(c => c.coingeckoId))].join(',');
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`,
      { next: { revalidate: 60 } }
    );
    const data = await res.json();
    const prices: Record<string, number> = {};
    for (const [id, val] of Object.entries(data)) {
      prices[id] = (val as any).usd || 0;
    }
    return prices;
  } catch {
    return {};
  }
}

export async function POST(req: NextRequest) {
  const { address } = await req.json();
  if (!address) return NextResponse.json({ error: 'No address' }, { status: 400 });

  const nativePrices = await getNativePrices();

  const results = await Promise.all(
    CHAINS.map(async (chain) => {
      try {
        const [erc20Res, nativeRes, gasPrice] = await Promise.all([
          fetch(`https://deep-index.moralis.io/api/v2.2/${address}/erc20?chain=${chain.id}`, {
            headers: { 'X-API-Key': MORALIS_API_KEY },
          }),
          fetch(`https://deep-index.moralis.io/api/v2.2/${address}/balance?chain=${chain.id}`, {
            headers: { 'X-API-Key': MORALIS_API_KEY },
          }),
          getGasPrice(chain.rpcUrl),
        ]);

        const erc20Data = await erc20Res.json();
        const nativeData = await nativeRes.json();

        const tokens = (erc20Data.result || []).map((t: any) => ({
          symbol: t.symbol,
          name: t.name,
          balance: parseFloat(t.balance) / Math.pow(10, parseInt(t.decimals)),
          usdValue: t.usd_value || 0,
          native: false,
          sweepable: true,
          sweepableAmount: parseFloat(t.balance) / Math.pow(10, parseInt(t.decimals)),
        }));

        const nativeBalance = parseFloat(nativeData.balance || '0') / 1e18;
        const nativePrice = nativePrices[chain.coingeckoId] || 0;
        const nativeUsd = nativeBalance * nativePrice;

        // Calcular gas reservado para la tx
        const chainGasEstimate = BRIDGE_GAS_BY_CHAIN[chain.id] ?? BRIDGE_GAS_ESTIMATE;
        const gasCostWei = gasPrice * BigInt(chainGasEstimate) * BigInt(Math.round(GAS_SAFETY_BUFFER * 100)) / BigInt(100);
        const gasCostEth = Number(gasCostWei) / 1e18;
        const sweepableNative = Math.max(0, nativeBalance - gasCostEth);
        const sweepableNativeUsd = sweepableNative * nativePrice;

        if (nativeBalance > 0) {
          tokens.unshift({
            symbol: chain.symbol,
            name: chain.symbol,
            balance: nativeBalance,
            usdValue: nativeUsd,
            native: true,
            sweepable: sweepableNative > 0,
            sweepableAmount: sweepableNative,
            gasCostEth: gasCostEth,
            sweepableUsd: sweepableNativeUsd,
          });
        }

        return { chain: chain.name, chainId: chain.id, tokens };
      } catch {
        return { chain: chain.name, chainId: chain.id, tokens: [] };
      }
    })
  );

  const total = results.reduce(
    (sum, c) => sum + c.tokens.reduce((s: number, t: any) => s + (t.sweepableUsd ?? t.usdValue), 0),
    0
  );

  return NextResponse.json({ chains: results, totalUsd: total });
}
