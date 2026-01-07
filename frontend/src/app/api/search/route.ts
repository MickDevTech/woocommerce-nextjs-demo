import { NextRequest, NextResponse } from 'next/server';

const ES_HOST = process.env.ELASTICSEARCH_HOST || 'http://localhost:9200';
const ES_INDEX = 'ferretero_products';

interface SearchParams {
  q?: string;
  page?: number;
  per_page?: number;
  category?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  // Technical attributes
  voltaje?: string;
  amperaje?: string;
  potencia?: string;
  torque?: string;
  material?: string;
  tipo_rosca?: string;
  diametro?: string;
  longitud?: string;
  capacidad?: string;
  grado_resistencia?: string;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const params: SearchParams = {
    q: searchParams.get('q') || '',
    page: parseInt(searchParams.get('page') || '1'),
    per_page: parseInt(searchParams.get('per_page') || '12'),
    category: searchParams.get('category') || undefined,
    min_price: searchParams.get('min_price') ? parseFloat(searchParams.get('min_price')!) : undefined,
    max_price: searchParams.get('max_price') ? parseFloat(searchParams.get('max_price')!) : undefined,
    in_stock: searchParams.get('in_stock') === 'true',
    // Technical attributes
    voltaje: searchParams.get('voltaje') || undefined,
    amperaje: searchParams.get('amperaje') || undefined,
    potencia: searchParams.get('potencia') || undefined,
    torque: searchParams.get('torque') || undefined,
    material: searchParams.get('material') || undefined,
    tipo_rosca: searchParams.get('tipo_rosca') || undefined,
    diametro: searchParams.get('diametro') || undefined,
    longitud: searchParams.get('longitud') || undefined,
    capacidad: searchParams.get('capacidad') || undefined,
    grado_resistencia: searchParams.get('grado_resistencia') || undefined,
  };

  const from = ((params.page || 1) - 1) * (params.per_page || 12);

  // Construir query de Elasticsearch
  let esQuery: any;
  
  if (params.q) {
    // Crear wildcard pattern para búsqueda parcial
    const wildcardPattern = `*${params.q.toLowerCase()}*`;
    
    esQuery = {
      bool: {
        should: [
          // Búsqueda exacta con mayor peso
          {
            multi_match: {
              query: params.q,
              fields: ['post_title^10', 'technical_attributes_text^5', 'post_content^2', 'categories^3'],
              type: 'best_fields',
              boost: 3
            }
          },
          // Búsqueda fuzzy con tolerancia máxima (prefix_length: 0 para cambios en primera letra)
          {
            multi_match: {
              query: params.q,
              fields: ['post_title^5', 'technical_attributes_text^3', 'post_content', 'categories^2'],
              type: 'best_fields',
              fuzziness: '2',
              prefix_length: 0,
              max_expansions: 100
            }
          },
          // Búsqueda wildcard para coincidencias parciales
          {
            wildcard: {
              post_title: {
                value: wildcardPattern,
                boost: 1,
                case_insensitive: true
              }
            }
          },
          // Búsqueda por prefijo para autocompletado (solo campos text)
          {
            match_phrase_prefix: {
              post_title: {
                query: params.q,
                boost: 2
              }
            }
          }
        ],
        minimum_should_match: 1,
        filter: [{ term: { post_status: 'publish' } }]
      }
    };
  } else {
    esQuery = {
      bool: {
        must: [{ match_all: {} }],
        filter: [{ term: { post_status: 'publish' } }]
      }
    };
  }

  // Añadir filtros opcionales
  if (params.category) {
    esQuery.bool.filter.push({ term: { categories: params.category } });
  }
  
  if (params.min_price !== undefined) {
    esQuery.bool.filter.push({ range: { price: { gte: params.min_price } } });
  }
  
  if (params.max_price !== undefined) {
    esQuery.bool.filter.push({ range: { price: { lte: params.max_price } } });
  }
  
  if (params.in_stock) {
    esQuery.bool.filter.push({ term: { stock_status: 'instock' } });
  }

  // Add technical attribute filters
  const techAttrs = [
    'voltaje', 'amperaje', 'potencia', 'torque', 'material',
    'tipo_rosca', 'diametro', 'longitud', 'capacidad', 'grado_resistencia'
  ] as const;
  
  techAttrs.forEach(attr => {
    const value = (params as Record<string, any>)[attr];
    if (value) {
      // Search in attributes object or in technical_attributes_text
      esQuery.bool.filter.push({
        bool: {
          should: [
            { term: { [`attributes.${attr}`]: value } },
            { match: { technical_attributes_text: value } }
          ],
          minimum_should_match: 1
        }
      });
    }
  });

  const body = {
    from,
    size: params.per_page || 12,
    query: esQuery,
    highlight: {
      fields: {
        post_title: {},
        post_content: { fragment_size: 150 },
        technical_attributes_text: {}
      },
      pre_tags: ['<mark>'],
      post_tags: ['</mark>']
    }
  };

  try {
    const startTime = Date.now();
    
    const response = await fetch(`${ES_HOST}/${ES_INDEX}/_search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Elasticsearch error:', errorText);
      return NextResponse.json(
        { error: 'Search failed', details: errorText },
        { status: 500 }
      );
    }

    const result = await response.json();
    const endTime = Date.now();

    const products = (result.hits?.hits || []).map((hit: any) => ({
      id: hit._source.post_id,
      name: hit._source.post_title,
      slug: hit._source.post_title?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      description: hit._source.post_content,
      short_description: hit._source.post_excerpt,
      price: hit._source.price?.toString() || '0',
      regular_price: hit._source.regular_price?.toString() || '0',
      sale_price: hit._source.sale_price?.toString() || '',
      on_sale: hit._source.sale_price > 0 && hit._source.sale_price < hit._source.regular_price,
      stock_status: hit._source.stock_status,
      stock_quantity: hit._source.stock_quantity,
      categories: (hit._source.categories || []).map((name: string, idx: number) => ({
        id: idx,
        name,
        slug: name.toLowerCase().replace(/\s+/g, '-')
      })),
      images: hit._source.thumbnail ? [{
        id: 1,
        src: hit._source.thumbnail,
        alt: hit._source.post_title
      }] : [],
      attributes: Object.entries(hit._source.attributes || {}).map(([key, values]: [string, any]) => ({
        id: 0,
        name: key.charAt(0).toUpperCase() + key.slice(1).replace(/-/g, ' '),
        options: Array.isArray(values) ? values : [values]
      })),
      _score: hit._score,
      _highlights: hit.highlight || {}
    }));

    return NextResponse.json({
      data: products,
      meta: {
        total: result.hits?.total?.value || 0,
        totalPages: Math.ceil((result.hits?.total?.value || 0) / (params.per_page || 12)),
        page: params.page || 1,
        perPage: params.per_page || 12,
        took_ms: result.took || 0,
        total_time_ms: endTime - startTime
      }
    });

  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      { error: 'Search failed', message: (error as Error).message },
      { status: 500 }
    );
  }
}
