const MORALIS_API_KEY = process.env.MORALIS_API_KEY!;

const CHAINS = [
  { id: '0x2105', name: 'Base', native: 'ETH', ethEquivalent: true },
  { id: '0x1', name: 'Ethereum', native: 'ETH', ethEquivalent: true },
  { id: '0x89', name: 'Polygon', native: 'MATIC', ethEquivalent: false },
  { id: '0xa', name: 'Optimism', native: 'ETH', ethEquivalent: true },
  { id: '0xa4b1', name: 'Arbitrum', native: 'ETH', ethEquivalent: true },
  { id: '0x38', name: 'BNB', native: 'BNB', ethEquivalent: false },
];

async function fetchWithKey(url: string) {
  const res = await fetch(url, { headers: { 'X-API-Key': MORALIS_API_KEY } });
  if (!res.ok) return null;
  return res.json();
}

async function fetchAllPages(baseUrl: string, maxTxs = 500) {
  const allResults: Record<string, unknown>[] = [];
  let cursor: string | null = null;

  while (allResults.length < maxTxs) {
    const url = cursor ? `${baseUrl}&cursor=${cursor}` : baseUrl;
    const data = await fetchWithKey(url);
    if (!data?.result?.length) break;
    allResults.push(...data.result);
    cursor = data.cursor || null;
    if (!cursor) break;
  }

  return allResults.slice(0, maxTxs);
}

export async function POST(req: Request) {
  try {
    const { address } = await req.json();
    if (!address) return Response.json({ error: 'No address provided' }, { status: 400 });

    const results = await Promise.allSettled(
      CHAINS.map(async (chain) => {
        const [txs, erc20Txs, nftTxs] = await Promise.all([
          fetchAllPages(`https://deep-index.moralis.io/api/v2.2/${address}?chain=${chain.id}&limit=100`, 500),
          fetchAllPages(`https://deep-index.moralis.io/api/v2.2/${address}/erc20/transfers?chain=${chain.id}&limit=100`, 300),
          fetchAllPages(`https://deep-index.moralis.io/api/v2.2/${address}/nft/transfers?chain=${chain.id}&limit=100`, 200),
        ]);

        // Gas gastado
        let gasSpentWei = BigInt(0);
        for (const tx of txs) {
          const t = tx as Record<string, string>;
          if (t.from_address?.toLowerCase() === address.toLowerCase()) {
            gasSpentWei += BigInt(t.receipt_gas_used || 0) * BigInt(t.gas_price || 0);
          }
        }

        // Detectar swaps
        const txGroups: Record<string, number> = {};
        for (const t of erc20Txs) {
          const tx = t as Record<string, string>;
          txGroups[tx.transaction_hash] = (txGroups[tx.transaction_hash] || 0) + 1;
        }
        const swaps = Object.values(txGroups).filter(v => v >= 2).length;

        // Actividad mensual (todos los datos)
        const monthlyActivity: Record<string, number> = {};
        let txs2526 = 0;
        let gasWei2526 = BigInt(0);
        let swaps2526 = 0;
        let transfers2526 = 0;
        let contractInteractions2526 = 0;

        for (const tx of txs) {
          const t = tx as Record<string, string>;
          if (t.block_timestamp) {
            const month = t.block_timestamp.substring(0, 7);
            monthlyActivity[month] = (monthlyActivity[month] || 0) + 1;

            // Stats 2025-2026
            const year = parseInt(t.block_timestamp.substring(0, 4));
            if (year >= 2025) {
              txs2526++;
              if (t.from_address?.toLowerCase() === address.toLowerCase()) {
                gasWei2526 += BigInt(t.receipt_gas_used || 0) * BigInt(t.gas_price || 0);
                if (t.input && t.input !== '0x') contractInteractions2526++;
                else transfers2526++;
              }
            }
          }
        }

        // Swaps 2025-2026
        const txGroups2526: Record<string, number> = {};
        for (const t of erc20Txs) {
          const tx = t as Record<string, string>;
          if (tx.block_timestamp && parseInt(tx.block_timestamp.substring(0, 4)) >= 2025) {
            txGroups2526[tx.transaction_hash] = (txGroups2526[tx.transaction_hash] || 0) + 1;
          }
        }
        swaps2526 = Object.values(txGroups2526).filter(v => v >= 2).length;

        // Primera tx (fecha de inicio en esta chain)
        const firstTx = txs.length > 0
          ? (txs[txs.length - 1] as Record<string, string>).block_timestamp
          : null;

        return {
          chain: chain.name,
          chainId: chain.id,
          nativeToken: chain.native,
          ethEquivalent: chain.ethEquivalent,
          txCount: txs.length,
          erc20TxCount: erc20Txs.length,
          nftTxCount: nftTxs.length,
          gasSpentEth: Number(gasSpentWei) / 1e18,
          swaps,
          firstTx,
          monthlyActivity,
          stats2526: {
            txCount: txs2526,
            gasSpentEth: Number(gasWei2526) / 1e18,
            swaps: swaps2526,
            transfers: transfers2526,
            contractInteractions: contractInteractions2526,
          },
          recentTxs: txs.slice(0, 5).map((tx) => {
            const t = tx as Record<string, string>;
            return {
              hash: t.hash,
              from: t.from_address,
              to: t.to_address,
              value: Number(t.value || 0) / 1e18,
              blockTimestamp: t.block_timestamp,
              type: t.input && t.input !== '0x' ? 'contract' : 'transfer',
            };
          }),
        };
      })
    );

    const chainData = results
      .filter(r => r.status === 'fulfilled')
      .map(r => (r as PromiseFulfilledResult<unknown>).value)
      .filter(Boolean) as Record<string, unknown>[];

    // Totales
    const totalTxs = chainData.reduce((a, c) => a + (c.txCount as number), 0);
    const totalGasEth = chainData.reduce((a, c) => a + (c.gasSpentEth as number), 0);
    const totalSwaps = chainData.reduce((a, c) => a + (c.swaps as number), 0);
    const totalNftTxs = chainData.reduce((a, c) => a + (c.nftTxCount as number), 0);
    const chainsActive = chainData.filter(c => (c.txCount as number) > 0).length;

    // Actividad mensual global (merge de todas las chains)
    const globalMonthly: Record<string, number> = {};
    for (const chain of chainData) {
      const monthly = chain.monthlyActivity as Record<string, number>;
      for (const [month, count] of Object.entries(monthly)) {
        globalMonthly[month] = (globalMonthly[month] || 0) + count;
      }
    }

    // Totales 2025-2026
    const total2526Txs = chainData.reduce((a, c) => a + ((c.stats2526 as Record<string, number>)?.txCount || 0), 0);
    const total2526Gas = chainData.reduce((a, c) => a + ((c.stats2526 as Record<string, number>)?.gasSpentEth || 0), 0);
    const total2526Swaps = chainData.reduce((a, c) => a + ((c.stats2526 as Record<string, number>)?.swaps || 0), 0);
    const total2526Contracts = chainData.reduce((a, c) => a + ((c.stats2526 as Record<string, number>)?.contractInteractions || 0), 0);
    const total2526Transfers = chainData.reduce((a, c) => a + ((c.stats2526 as Record<string, number>)?.transfers || 0), 0);

    // Meses activos en 2025-2026
    const months2526 = Object.entries(globalMonthly)
      .filter(([m]) => parseInt(m.substring(0, 4)) >= 2025);
    const avgMonthly2526 = months2526.length > 0
      ? Math.round(months2526.reduce((a, [, v]) => a + v, 0) / months2526.length)
      : 0;
    const peakMonth2526 = months2526.sort(([, a], [, b]) => b - a)[0];

    // Primera actividad global
    const allFirstTxs = chainData
      .map(c => c.firstTx as string)
      .filter(Boolean)
      .sort();
    const firstActivityDate = allFirstTxs[0] || null;

    return Response.json({
      address,
      summary: {
        totalTxs,
        totalGasEth: totalGasEth.toFixed(6),
        totalSwaps,
        totalNftTxs,
        chainsActive,
        firstActivityDate,
      },
      chains: chainData,
      monthlyActivity: globalMonthly,
      stats2526: {
        totalTxs: total2526Txs,
        totalGasEth: total2526Gas.toFixed(6),
        totalSwaps: total2526Swaps,
        totalContracts: total2526Contracts,
        totalTransfers: total2526Transfers,
        avgMonthlyTxs: avgMonthly2526,
        peakMonth: peakMonth2526 ? peakMonth2526[0] : null,
        peakMonthTxs: peakMonth2526 ? peakMonth2526[1] : 0,
      },
    });

  } catch (error) {
    console.error('Wallet API error:', error);
    return Response.json({ error: 'Failed to fetch wallet data' }, { status: 500 });
  }
}
