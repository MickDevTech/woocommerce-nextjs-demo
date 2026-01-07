# Arquitectura - Ferretero MVP

## Diagrama General

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENTE (Browser)                               │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ HTTP/HTTPS
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Next.js :3000)                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │    Home     │  │  Catálogo   │  │  Producto   │  │  Categoría  │        │
│  │     /       │  │  /catalogo  │  │ /producto/* │  │ /categoria/*│        │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘        │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        API Routes (Next.js)                          │   │
│  │  /api/search    /api/products    /api/categories    /api/revalidate  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
          │                    │                           │
          │ Elasticsearch      │ REST API                  │ Revalidate
          ▼                    ▼                           ▼
┌─────────────────┐  ┌─────────────────────────────────────────────────────┐
│  Elasticsearch  │  │              BACKEND (WordPress/WooCommerce)        │
│     :9200       │  │                        :8000                        │
│                 │  │  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │
│  ┌───────────┐  │  │  │   Nginx     │  │  PHP-FPM    │  │   Redis    │  │
│  │  Index:   │  │  │  │   :80       │  │  WordPress  │  │   :6379    │  │
│  │ ferretero │◀─┼──┼──│             │  │ WooCommerce │  │   Cache    │  │
│  │ _products │  │  │  └─────────────┘  └──────┬──────┘  └────────────┘  │
│  └───────────┘  │  │                          │                          │
└─────────────────┘  │                          ▼                          │
                     │                   ┌─────────────┐                   │
                     │                   │   MySQL     │                   │
                     │                   │   8.0       │                   │
                     │                   │   :3306     │                   │
                     │                   └─────────────┘                   │
                     └─────────────────────────────────────────────────────┘
                                          │
                                          │ Webhooks
                                          ▼
                     ┌─────────────────────────────────────────────────────┐
                     │              ERP SYNC (Node.js :3001)                │
                     │  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │
                     │  │   Express   │  │   SQLite    │  │   Cron     │  │
                     │  │   Server    │  │   Database  │  │   Jobs     │  │
                     │  └─────────────┘  └─────────────┘  └────────────┘  │
                     └─────────────────────────────────────────────────────┘
```

---

## Flujo de Datos

### 1. Búsqueda de Productos

```
Usuario escribe "sierra"
        │
        ▼
┌─────────────────┐
│  InstantSearch  │  (Componente React con debounce 300ms)
│   Component     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  /api/search    │  (Next.js API Route)
│  ?q=sierra      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────────────────────────┐
│  Elasticsearch  │────▶│  Query:                             │
│  :9200          │     │  - multi_match (fuzziness: 2)       │
│                 │     │  - wildcard (*sierra*)              │
└────────┬────────┘     │  - match_phrase_prefix              │
         │              └─────────────────────────────────────┘
         ▼
┌─────────────────┐
│  Resultados     │
│  con score      │
└─────────────────┘
```

### 2. Filtros Técnicos

```
Usuario aplica filtro: material=Acero
        │
        ▼
┌─────────────────┐
│ TechnicalFilters│  (Actualiza URL con searchParams)
│   Component     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  /api/search    │
│  ?material=Acero│
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────────────────────────┐
│  Elasticsearch  │────▶│  Filter:                            │
│  Query          │     │  bool.filter: [                     │
│                 │     │    { term: { "attributes.material": │
└────────┬────────┘     │             "Acero" } }             │
         │              │  ]                                  │
         ▼              └─────────────────────────────────────┘
┌─────────────────┐
│  Productos      │
│  filtrados      │
└─────────────────┘
```

### 3. Sincronización ERP → WooCommerce

```
┌─────────────────┐
│  ERP Database   │  (Stock cambia en SQLite)
│  SQLite         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  sync-stock.js  │  (Cron job cada 5 minutos)
│                 │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────┐
│  WooCommerce    │────▶│  REST API       │
│  REST API       │     │  PUT /products  │
│  Batch Update   │     │  stock_quantity │
└────────┬────────┘     └─────────────────┘
         │
         ▼
┌─────────────────┐
│  Next.js        │  (Revalidación ISR)
│  /api/revalidate│
└─────────────────┘
```

### 4. Webhook de Pedidos

```
┌─────────────────┐
│  WooCommerce    │  (Nuevo pedido creado)
│  Order Created  │
└────────┬────────┘
         │
         │ Webhook POST
         ▼
┌─────────────────┐
│  ERP Server     │  (Express :3001)
│  /webhook/      │
│  order-created  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  1. Crear orden │
│     en ERP      │
│  2. Reservar    │
│     inventario  │
│  3. Sync stock  │
│     a WC        │
└─────────────────┘
```

---

## Componentes del Sistema

### Frontend (Next.js 14)

| Componente | Ubicación | Función |
|------------|-----------|---------|
| `InstantSearch` | `/components/search/` | Búsqueda con sugerencias |
| `TechnicalFilters` | `/components/filters/` | Filtros de atributos |
| `ProductCard` | `/components/products/` | Card de producto |
| `Header` | `/components/layout/` | Navegación y búsqueda |
| `CatalogResults` | `/components/catalog/` | Grid con filtros |

### APIs (Next.js API Routes)

| Endpoint | Método | Función |
|----------|--------|---------|
| `/api/search` | GET | Búsqueda Elasticsearch |
| `/api/products` | GET | Proxy a WooCommerce |
| `/api/categories` | GET | Lista de categorías |
| `/api/revalidate` | POST | Invalidar caché ISR |

### Backend (WordPress/WooCommerce)

| Plugin | Función |
|--------|---------|
| `ferretero-attributes` | Indexación a Elasticsearch |
| `ferretero-b2b-pricing` | Roles y precios B2B |
| WooCommerce | Gestión de productos |
| Redis Object Cache | Caché de objetos |

### ERP Sync (Node.js)

| Módulo | Función |
|--------|---------|
| `erp-database.js` | Base de datos SQLite |
| `erp-server.js` | Servidor webhooks |
| `sync-stock.js` | Sincronización de stock |
| `b2b-pricing.js` | Listas de precios B2B |

---

## Índice Elasticsearch

### Mapping

```json
{
  "mappings": {
    "properties": {
      "post_title": { "type": "text", "analyzer": "spanish" },
      "post_content": { "type": "text" },
      "sku": { "type": "keyword" },
      "price": { "type": "float" },
      "stock_quantity": { "type": "integer" },
      "stock_status": { "type": "keyword" },
      "categories": { "type": "keyword" },
      "attributes": {
        "properties": {
          "voltaje": { "type": "keyword" },
          "amperaje": { "type": "keyword" },
          "material": { "type": "keyword" },
          "diametro": { "type": "keyword" },
          "longitud": { "type": "keyword" }
        }
      }
    }
  }
}
```

### Query de Búsqueda

```json
{
  "bool": {
    "should": [
      { "multi_match": { "query": "sierra", "boost": 3 } },
      { "multi_match": { "query": "sierra", "fuzziness": "2" } },
      { "wildcard": { "post_title": "*sierra*" } }
    ],
    "filter": [
      { "term": { "attributes.voltaje": "18V" } }
    ]
  }
}
```

---

## Puertos y Servicios

| Servicio | Puerto | Contenedor |
|----------|--------|------------|
| Next.js Frontend | 3000 | host |
| WordPress/Nginx | 8000 | ferretero_nginx |
| MySQL | 3306 | ferretero_mysql |
| Redis | 6379 | ferretero_redis |
| Elasticsearch | 9200 | ferretero_elasticsearch |
| ERP Server | 3001 | host |

---

## Seguridad

### API Keys
- WooCommerce Consumer Key/Secret para REST API
- REVALIDATE_SECRET para endpoints de revalidación

### Roles B2B
| Rol | Capabilities |
|-----|--------------|
| customer | read |
| contratista | read |
| mayorista | read |
| distribuidor | read |
| vip | read |

---

## Escalabilidad

### Horizontal
- Frontend: Múltiples instancias Next.js detrás de load balancer
- Elasticsearch: Cluster con múltiples nodos
- Redis: Cluster mode o Sentinel

### Vertical
- MySQL: Aumentar recursos del contenedor
- WordPress: Aumentar PHP workers y memory_limit

### Caching
- **ISR**: Páginas estáticas con revalidación on-demand
- **Redis**: Object cache para WordPress
- **React Query**: Stale-while-revalidate en frontend
