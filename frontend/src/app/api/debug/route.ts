import { NextResponse } from 'next/server';

const WC_API_URL = process.env.NEXT_PUBLIC_WORDPRESS_URL || 'http://localhost';
const WC_CONSUMER_KEY = process.env.WC_CONSUMER_KEY || 'ck_17e3a25140f2c04e75b8ba3cb30468e2b1900f3f';
const WC_CONSUMER_SECRET = process.env.WC_CONSUMER_SECRET || 'cs_1835792d825fe3d69dad4dcf23fb1a87bbd64f2c';

export async function GET() {
  const url = `${WC_API_URL}/wp-json/wc/v3/products?per_page=1&consumer_key=${WC_CONSUMER_KEY}&consumer_secret=${WC_CONSUMER_SECRET}`;
  
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    
    const data = await response.json();
    
    return NextResponse.json({
      debug: {
        url_called: url.replace(WC_CONSUMER_SECRET, '***SECRET***'),
        status: response.status,
        WC_API_URL,
        hasKey: !!WC_CONSUMER_KEY,
        keyPrefix: WC_CONSUMER_KEY.substring(0, 15),
      },
      response: data,
    });
  } catch (error) {
    return NextResponse.json({
      error: String(error),
      url_attempted: url.replace(WC_CONSUMER_SECRET, '***SECRET***'),
    }, { status: 500 });
  }
}
