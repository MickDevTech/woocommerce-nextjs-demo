import { NextRequest, NextResponse } from 'next/server';

const WC_API_URL = 'http://localhost';
const WC_CONSUMER_KEY = 'ck_17e3a25140f2c04e75b8ba3cb30468e2b1900f3f';
const WC_CONSUMER_SECRET = 'cs_1835792d825fe3d69dad4dcf23fb1a87bbd64f2c';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams.toString();
  const queryString = searchParams ? `${searchParams}&` : '';
  
  const url = `${WC_API_URL}/wp-json/wc/v3/products/categories?${queryString}consumer_key=${WC_CONSUMER_KEY}&consumer_secret=${WC_CONSUMER_SECRET}`;
  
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
    }, { status: response.status });
  } catch (error) {
    console.error('WooCommerce API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}
