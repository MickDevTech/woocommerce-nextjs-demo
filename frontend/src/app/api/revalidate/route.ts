/**
 * Next.js ISR Revalidation API
 * Endpoint para revalidar páginas cuando el inventario cambia
 */

import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret');
  const path = searchParams.get('path');
  const tag = searchParams.get('tag');

  // Verificar secret
  const expectedSecret = process.env.REVALIDATE_SECRET;
  
  if (expectedSecret && secret !== expectedSecret) {
    return NextResponse.json(
      { error: 'Invalid revalidation secret' },
      { status: 401 }
    );
  }

  try {
    // Revalidar por path
    if (path) {
      revalidatePath(path);
      console.log(`[Revalidate] Path: ${path}`);
      return NextResponse.json({ 
        revalidated: true, 
        path,
        timestamp: Date.now() 
      });
    }

    // Revalidar por tag
    if (tag) {
      revalidateTag(tag);
      console.log(`[Revalidate] Tag: ${tag}`);
      return NextResponse.json({ 
        revalidated: true, 
        tag,
        timestamp: Date.now() 
      });
    }

    return NextResponse.json(
      { error: 'Missing path or tag parameter' },
      { status: 400 }
    );

  } catch (error) {
    console.error('[Revalidate] Error:', error);
    return NextResponse.json(
      { error: 'Revalidation failed', message: (error as Error).message },
      { status: 500 }
    );
  }
}

// También soportar GET para compatibilidad
export async function GET(request: NextRequest) {
  return POST(request);
}
