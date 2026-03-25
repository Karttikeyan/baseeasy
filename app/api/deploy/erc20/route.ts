import contractData from './contract.json';

export async function POST(req: Request) {
  try {
    const { name, symbol, supply, mintable } = await req.json();

    if (!name || !symbol || !supply) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    return Response.json({
      abi: contractData.abi,
      bytecode: `0x${contractData.bytecode}`,
      constructorArgs: {
        name,
        symbol,
        initialSupply: supply,
        mintable: mintable ?? false,
      },
    });

  } catch (error) {
    console.error('Deploy API error:', error);
    return Response.json({ error: 'Failed to prepare contract' }, { status: 500 });
  }
}
