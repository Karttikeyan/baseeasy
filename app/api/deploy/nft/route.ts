import contractData from './contract.json';

export async function POST(req: Request) {
  try {
    const { name, symbol, maxSupply, mintPrice } = await req.json();

    if (!name || !symbol || !maxSupply) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    return Response.json({
      abi: contractData.abi,
      bytecode: `0x${contractData.bytecode}`,
      constructorArgs: {
        name,
        symbol,
        maxSupply,
        mintPrice: mintPrice ?? '0',
      },
    });
  } catch (error) {
    console.error('NFT Deploy API error:', error);
    return Response.json({ error: 'Failed to prepare contract' }, { status: 500 });
  }
}
