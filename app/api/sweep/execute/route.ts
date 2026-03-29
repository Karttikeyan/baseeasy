import { NextRequest, NextResponse } from 'next/server';

const HEX_TO_CHAINID: Record<string, string> = {
  '0x1':     '1',
  '0x89':    '137',
  '0xa':     '10',
  '0xa4b1':  '42161',
  '0x2105':  '8453',
  '0xa86a':  '43114',
  '0x38':    '56',
  '0x152':   '324',
  '0x44d':   '1101',
  '0xe708':  '59144',
  '0x1388':  '5000',
  '0x1284':  '1284',
  '0x504':   '1285',
  '0x64':    '100',
  '0x46f':   '534352',
  '0xcc':    '1088',
  '0x13e31': '81457',
  '0xa9':    '169',
};

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { fromChainId, fromToken, fromAmount, fromAddress } = body;

  const fromChain = HEX_TO_CHAINID[fromChainId] || fromChainId;

  console.log('SWEEP REQUEST:', { fromChain, fromToken, fromAmount, fromAddress });

  try {
    const params = new URLSearchParams({
      fromChain,
      toChain: '8453',
      fromToken,
      toToken: '0x0000000000000000000000000000000000000000',
      fromAmount,
      fromAddress,
      slippage: '0.03',
      integrator: 'baseeasy',
      fee: '0.005',
    });

    const url = `https://li.quest/v1/quote?${params}`;
    console.log('LIFI URL:', url);

    const quoteRes = await fetch(url);
    const quote = await quoteRes.json();

    console.log('LIFI RESPONSE:', JSON.stringify(quote).slice(0, 500));

    if (quote.message || quote.code) {
      return NextResponse.json({ error: quote.message }, { status: 400 });
    }

    console.log('TX REQUEST:', JSON.stringify(quote.transactionRequest));
    return NextResponse.json({ quote });
  } catch (err) {
    console.error('SWEEP ERROR:', err);
    return NextResponse.json({ error: 'Failed to get quote' }, { status: 500 });
  }
}
