import { NextRequest, NextResponse } from 'next/server';

const WC_API_URL = 'http://localhost';
const WC_CONSUMER_KEY = 'ck_17e3a25140f2c04e75b8ba3cb30468e2b1900f3f';
const WC_CONSUMER_SECRET = 'cs_1835792d825fe3d69dad4dcf23fb1a87bbd64f2c';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const pathStr = path.join('/');
  
  // Get query params from request
  const queryParams = request.nextUrl.searchParams.toString();
  const existingParams = queryParams ? `${queryParams}&` : '';
  
  // Build URL exactly like the working debug endpoint
  const url = `${WC_API_URL}/wp-json/wc/v3/${pathStr}?${existingParams}consumer_key=${WC_CONSUMER_KEY}&consumer_secret=${WC_CONSUMER_SECRET}`;
  
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json({
      data,
      meta: {
        total: parseInt(response.headers.get('X-WP-Total') || '0', 10),
        totalPages: parseInt(response.headers.get('X-WP-TotalPages') || '0', 10),
      },
    }, {
      status: response.status,
    });
  } catch (error) {
    console.error('WooCommerce API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch from WooCommerce API' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const pathStr = path.join('/');
  const url = `${WC_API_URL}/wp-json/wc/v3/${pathStr}?consumer_key=${WC_CONSUMER_KEY}&consumer_secret=${WC_CONSUMER_SECRET}`;
  const body = await request.json();

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    return NextResponse.json({ data }, { status: response.status });
  } catch (error) {
    console.error('WooCommerce API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch from WooCommerce API' },
      { status: 500 }
    );
  }
}
