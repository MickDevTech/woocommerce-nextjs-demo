# Plan de Desarrollo: MVP eCommerce Ferretero Headless

## Objetivo Técnico

Construir una arquitectura desacoplada utilizando **WooCommerce** como motor de inventario (Backend) y **Next.js** como interfaz de alto rendimiento (Frontend), eliminando cuellos de botella de rendimiento mediante indexación NoSQL y almacenamiento optimizado de pedidos.

---

## Etapa 1: Infraestructura Dockerizada y Entorno Base ✅

**Objetivo:** Establecer paridad total entre desarrollo local y producción mediante contenedores aislados.

### Configuración de Servicios (Docker Compose)
- ✅ WordPress/WooCommerce: PHP 8.3-fpm
- ✅ Servidor Web: Nginx optimizado para FastCGI
- ✅ Base de Datos: MySQL 8.0
- ✅ Caché: Redis para almacenamiento de objetos
- ✅ Motor de Búsqueda: Elasticsearch 8.x

### Configuración Completada
- ✅ WP_MEMORY_LIMIT configurado a 1024MB
- ✅ Permalinks en modo post-name
- ✅ REST API habilitada

---

## Etapa 2: Optimización de Datos y HPOS ✅

**Objetivo:** Preparar la base de datos para manejar miles de productos con atributos complejos.

### Implementaciones
- ✅ HPOS (High-Performance Order Storage) habilitado
- ✅ Atributos técnicos definidos como taxonomías globales:
  - Voltaje, Amperaje, Potencia, Torque
  - Material, Tipo de Rosca, Diámetro
  - Longitud, Capacidad, Grado de Resistencia
- ✅ Product Attributes Lookup Tables regeneradas

---

## Etapa 3: Búsqueda Ultra-Rápida con Elasticsearch ✅

**Objetivo:** Sustituir la búsqueda nativa de MySQL por un motor de búsqueda difusa e instantánea.

### Implementaciones
- ✅ Plugin `ferretero-attributes` para indexación personalizada
- ✅ Índice `ferretero_products` en Elasticsearch con:
  - Campos de texto analizados para búsqueda fuzzy
  - Atributos técnicos como campos keyword para filtrado
  - Stock y precios para ordenamiento
- ✅ Búsqueda fuzzy con tolerancia a errores (fuzziness: 2)
- ✅ Autocompletado con match_phrase_prefix
- ✅ Wildcard search para coincidencias parciales

### API de Búsqueda
```
GET /api/search?q=sierra&voltaje=18V&material=Acero
```

---

## Etapa 4: Frontend Headless con Next.js ✅

**Objetivo:** Crear una SPA de alto rendimiento con experiencia de app nativa.

### Implementaciones
- ✅ Next.js 14 con App Router
- ✅ TypeScript para tipado estricto
- ✅ TailwindCSS para estilos
- ✅ React Query para data fetching

### Páginas Implementadas
| Ruta | Descripción |
|------|-------------|
| `/` | Home con productos destacados |
| `/catalogo` | Catálogo con filtros técnicos |
| `/productos` | Lista de productos con filtro por categoría |
| `/producto/[slug]` | Detalle de producto |
| `/categoria/[slug]` | Productos por categoría |
| `/categorias` | Grid de categorías |
| `/buscar` | Resultados de búsqueda |
| `/ofertas` | Productos en oferta |

### Componentes Principales
- ✅ `InstantSearch`: Búsqueda con sugerencias en tiempo real
- ✅ `TechnicalFilters`: Filtros de atributos técnicos
- ✅ `ProductCardOptimized`: Cards con lazy loading
- ✅ `Header`: Navegación con búsqueda unificada

---

## Etapa 5: Simulación de Sincronización con ERP ✅

**Objetivo:** Conectar el backend de WooCommerce con lógica de ERP (simulando Softland/SAP B1).

### Implementaciones

#### Sistema ERP Simulado (`erp-sync/`)
- ✅ Base de datos SQLite para productos, stock y precios
- ✅ Listas de precios B2B (GENERAL, CONTRATISTA, MAYORISTA, DISTRIBUIDOR, VIP)
- ✅ Servidor Express para webhooks y API REST
- ✅ Sincronización programada con cron

#### Sincronización de Stock
```bash
npm run sync:stock      # ERP → WooCommerce
npm run erp:server      # Servidor de webhooks
```

#### Webhooks Configurados
- `order.created` → Reserva de inventario en ERP
- `order.updated` → Actualización de estado

#### Roles B2B en WordPress
| Rol | Descuento |
|-----|-----------|
| customer | 0% |
| contratista | 15% |
| mayorista | 25% |
| distribuidor | 35% |
| vip | 10% |

#### Revalidación ISR
- ✅ Endpoint `/api/revalidate` para invalidar caché
- ✅ Revalidación automática tras cambios de inventario

---

## Exclusiones del Alcance

Según el plan original, se **ignora** por completo:
- ❌ Carrito de compras
- ❌ Proceso de checkout
- ❌ Pagos y pasarelas
- ❌ Envíos y logística
- ❌ Perfiles de usuario
- ❌ Autenticación de clientes

---

## Stack Tecnológico Final

### Backend
| Tecnología | Versión | Uso |
|------------|---------|-----|
| WordPress | 6.x | CMS y admin |
| WooCommerce | 8.x | Gestión de productos |
| Elasticsearch | 8.x | Motor de búsqueda |
| Redis | 7.x | Cache de objetos |
| MySQL | 8.0 | Base de datos |
| Nginx | latest | Servidor web |

### Frontend
| Tecnología | Versión | Uso |
|------------|---------|-----|
| Next.js | 14.x | Framework React |
| TypeScript | 5.x | Tipado estático |
| TailwindCSS | 3.x | Estilos |
| React Query | 5.x | Data fetching |
| Lucide React | latest | Iconos |

### ERP Sync
| Tecnología | Uso |
|------------|-----|
| Node.js | Runtime |
| Express | Servidor HTTP |
| better-sqlite3 | Base de datos ERP |
| node-cron | Sincronización programada |

---

## Documentación de Referencia

- [WooCommerce REST API](https://woocommerce.github.io/woocommerce-rest-api-docs/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Elasticsearch Guide](https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html)
- [TailwindCSS](https://tailwindcss.com/docs)