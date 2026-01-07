# Ferretero MVP - eCommerce Headless

Demo de arquitectura headless con **WooCommerce** (backend), **Next.js** (frontend) y **Elasticsearch** (búsqueda) para un catálogo de ferretería industrial.

## 🚀 Demo Rápido

```bash
# 1. Levantar backend
docker compose up -d

# 2. Iniciar frontend
cd frontend && npm install && npm run dev

# 3. (Opcional) Iniciar servidor ERP
cd erp-sync && npm install && npm run erp:server
```

**URLs:**
- Frontend: http://localhost:3000
- WordPress Admin: http://localhost:8000/wp-admin (admin / admin123)
- ERP Server: http://localhost:3001

---

## 📋 Requisitos

- Docker & Docker Compose
- Node.js 18+
- ~4GB RAM disponible para los contenedores

---

## 🏗️ Arquitectura

Ver [ARCHITECTURE.md](./ARCHITECTURE.md) para el diagrama completo.

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Next.js    │────▶│  WordPress  │────▶│   MySQL     │
│  Frontend   │     │ WooCommerce │     │   8.0       │
│  :3000      │     │   :8000     │     │   :3306     │
└──────┬──────┘     └──────┬──────┘     └─────────────┘
       │                   │
       │            ┌──────┴──────┐
       │            ▼             ▼
       │     ┌──────────┐  ┌──────────┐
       └────▶│  Redis   │  │Elastic   │
             │  :6379   │  │  :9200   │
             └──────────┘  └──────────┘
                                │
                          ┌─────┴─────┐
                          │ ERP Sync  │
                          │  :3001    │
                          └───────────┘
```

---

## 📁 Estructura del Proyecto

```
.
├── frontend/                 # Next.js 14 App
│   ├── src/
│   │   ├── app/              # Pages (App Router)
│   │   │   ├── api/          # API Routes
│   │   │   │   ├── search/   # Elasticsearch search
│   │   │   │   ├── products/ # WooCommerce proxy
│   │   │   │   └── revalidate/
│   │   │   ├── catalogo/     # Catálogo con filtros
│   │   │   ├── categoria/    # Categorías dinámicas
│   │   │   ├── producto/     # Detalle de producto
│   │   │   └── ...
│   │   ├── components/
│   │   │   ├── search/       # InstantSearch, TechnicalFilters
│   │   │   ├── products/     # ProductCard, ProductGrid
│   │   │   └── layout/       # Header, Footer
│   │   └── lib/
│   │       └── api/          # WooCommerce & Search clients
│   └── package.json
│
├── erp-sync/                 # Simulación ERP (Node.js)
│   ├── src/
│   │   ├── erp-database.js   # SQLite database
│   │   ├── erp-server.js     # Express webhooks
│   │   ├── sync-stock.js     # Stock synchronization
│   │   └── b2b-pricing.js    # B2B price lists
│   └── package.json
│
├── wp-content/plugins/
│   ├── ferretero-attributes/ # Custom ES indexing
│   └── ferretero-b2b-pricing/# B2B roles & prices
│
├── config/                   # Docker configs
├── scripts/                  # Init scripts
├── docker-compose.yml
├── ARCHITECTURE.md           # Diagrama de arquitectura
└── ecommerce-plan.md         # Plan de desarrollo
```

---

## ✨ Características

### Frontend (Next.js)
- ✅ Búsqueda instantánea con sugerencias
- ✅ Filtros técnicos (voltaje, material, diámetro...)
- ✅ Fuzzy search (tolerante a errores)
- ✅ Lazy loading de imágenes
- ✅ Responsive design
- ✅ ISR para revalidación de caché

### Backend (WooCommerce)
- ✅ 104 productos de prueba
- ✅ 15+ categorías ferreteras
- ✅ HPOS habilitado
- ✅ Redis Object Cache
- ✅ REST API configurada

### Elasticsearch
- ✅ Índice optimizado para ferretería
- ✅ Búsqueda fuzzy con fuzziness: 2
- ✅ Filtros por atributos técnicos
- ✅ Autocompletado

### ERP Sync
- ✅ Base de datos SQLite simulada
- ✅ Sincronización de stock
- ✅ Listas de precios B2B
- ✅ Webhooks para pedidos
- ✅ Roles: contratista, mayorista, distribuidor, vip

---

## 🔧 Comandos

### Docker (Backend)

```bash
# Iniciar servicios
docker compose up -d

# Ver logs
docker compose logs -f wordpress

# Reiniciar WordPress
docker restart ferretero_wordpress

# WP-CLI
docker exec ferretero_wordpress wp plugin list --allow-root

# Detener todo
docker compose down
```

### Frontend

```bash
cd frontend

# Desarrollo
npm run dev

# Build producción
npm run build && npm start
```

### ERP Sync

```bash
cd erp-sync

# Servidor de webhooks
npm run erp:server

# Sincronizar stock
npm run sync:stock

# Ver precios B2B
node src/b2b-pricing.js

# Cargar datos de prueba
node src/seed-data.js mock
```

---

## 🌐 URLs y Endpoints

### Frontend
| URL | Descripción |
|-----|-------------|
| http://localhost:3000 | Home |
| http://localhost:3000/catalogo | Catálogo con filtros |
| http://localhost:3000/categoria/tornillos | Categoría por slug |
| http://localhost:3000/productos?category=123 | Productos filtrados |
| http://localhost:3000/producto/[slug] | Detalle producto |

### APIs
| Endpoint | Descripción |
|----------|-------------|
| `/api/search?q=sierra` | Búsqueda Elasticsearch |
| `/api/products?category=123` | Productos WooCommerce |
| `/api/categories` | Lista de categorías |
| `/api/revalidate?path=/catalogo` | Revalidar ISR |

### ERP Server
| Endpoint | Descripción |
|----------|-------------|
| `GET /health` | Health check |
| `GET /api/products` | Productos en ERP |
| `POST /webhook/order-created` | Webhook de pedidos |
| `POST /api/simulate/stock-change` | Simular cambio stock |

---

## 🔑 Credenciales

| Servicio | Usuario | Contraseña |
|----------|---------|------------|
| WordPress Admin | admin | admin123 |
| MySQL | wpuser | wppassword |

---

## 📝 Notas Importantes

1. **Sin checkout**: Este demo NO incluye carrito, pagos ni envíos
2. **Datos de prueba**: Los productos son generados automáticamente
3. **ERP simulado**: El módulo erp-sync simula integración con Softland/SAP
4. **Plugin B2B**: Actualmente desactivado por conflictos de memoria

---

## 📚 Documentación Adicional

- [Plan de Desarrollo](./ecommerce-plan.md) - Etapas y objetivos
- [Arquitectura](./ARCHITECTURE.md) - Diagramas técnicos
- [ERP Sync README](./erp-sync/README.md) - Documentación del módulo ERP
