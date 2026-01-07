# Ferretero ERP Sync

Simulación de sincronización con ERP (Softland/SAP B1) para el MVP de Ferretero.

## Arquitectura

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   ERP Simulado  │────▶│   WooCommerce   │────▶│    Next.js      │
│    (SQLite)     │◀────│   REST API      │◀────│   Frontend      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                       │                       │
        │                       │                       │
        ▼                       ▼                       ▼
   Stock/Precios           Webhooks              Revalidación
   Listas B2B              Pedidos               ISR Cache
```

## Instalación

```bash
cd erp-sync
npm install

# Copiar configuración
cp .env.example .env
# Editar .env con tus credenciales de WooCommerce
```

## Configuración

Edita el archivo `.env`:

```env
# WooCommerce API
WC_URL=http://localhost:8000
WC_CONSUMER_KEY=ck_xxx
WC_CONSUMER_SECRET=cs_xxx

# Next.js Revalidation
NEXTJS_URL=http://localhost:3000
NEXTJS_REVALIDATE_SECRET=your_secret

# ERP Server
ERP_SERVER_PORT=3001

# Sync
SYNC_INTERVAL_MINUTES=5
BATCH_SIZE=50
```

## Comandos

### Servidor ERP (Webhooks + API)

```bash
npm run erp:server
```

Inicia el servidor que:
- Recibe webhooks de pedidos de WooCommerce
- Expone API de consulta del ERP
- Permite simular cambios de stock/precios

### Sincronización de Stock

```bash
# Sincronizar ERP → WooCommerce
npm run sync:stock

# Sincronizar WooCommerce → ERP
node src/sync-stock.js from-wc
```

### Precios B2B

```bash
# Ver reporte de precios
node src/b2b-pricing.js

# Sincronizar precios B2B a WooCommerce
node src/b2b-pricing.js sync
```

### Seed de Datos

```bash
# Cargar productos desde WooCommerce
node src/seed-data.js

# Cargar datos mock de prueba
node src/seed-data.js mock
```

### Configurar Webhooks

```bash
# Configurar webhooks en WooCommerce
node src/setup-webhooks.js

# Listar webhooks existentes
node src/setup-webhooks.js list

# Eliminar todos los webhooks
node src/setup-webhooks.js delete
```

## API del Servidor ERP

### Health Check
```
GET /health
```

### Productos
```
GET /api/products
GET /api/products/:sku
GET /api/products/:sku/price/:priceList
```

### Listas de Precios
```
GET /api/price-lists
```

### Alertas
```
GET /api/low-stock
GET /api/sync-log
```

### Simulación de Cambios

```bash
# Cambiar stock de un producto
curl -X POST http://localhost:3001/api/simulate/stock-change \
  -H "Content-Type: application/json" \
  -d '{"sku": "TAL-001", "quantity": 50, "type": "set"}'

# Cambiar precio
curl -X POST http://localhost:3001/api/simulate/price-change \
  -H "Content-Type: application/json" \
  -d '{"sku": "TAL-001", "price": 1499.00}'

# Cambios masivos de stock
curl -X POST http://localhost:3001/api/simulate/bulk-stock \
  -H "Content-Type: application/json" \
  -d '{"updates": [{"sku": "TAL-001", "stock": 100}, {"sku": "SIE-001", "stock": 50}]}'
```

## Listas de Precios B2B

| Código | Nombre | Descuento |
|--------|--------|-----------|
| GENERAL | Cliente General | 0% |
| CONTRATISTA | Contratista | 15% |
| MAYORISTA | Mayorista | 25% |
| DISTRIBUIDOR | Distribuidor | 35% |
| VIP | Cliente VIP | 10% |

## Flujo de Sincronización

### 1. Cambio de Stock en ERP
```
ERP cambia stock → sync-stock.js → WooCommerce API → Revalidar Next.js
```

### 2. Nuevo Pedido en WooCommerce
```
Pedido creado → Webhook → ERP Server → Reservar inventario → Actualizar WC → Revalidar
```

### 3. Precios B2B
```
Usuario se loguea → WordPress detecta rol → Plugin aplica precio de lista
```

## Plugin WordPress: Ferretero B2B Pricing

El plugin `ferretero-b2b-pricing` debe activarse en WordPress para:

1. Registrar roles personalizados (contratista, mayorista, distribuidor, vip)
2. Aplicar precios dinámicos según el rol del usuario
3. Exponer endpoints REST para consultar precios B2B
4. Mostrar precios B2B en el admin de productos

### Activar Plugin

```bash
# Desde wp-cli
docker exec -it wordpress wp plugin activate ferretero-b2b-pricing

# O desde wp-admin > Plugins
```

## Estructura de Archivos

```
erp-sync/
├── src/
│   ├── index.js              # Entry point
│   ├── erp-database.js       # Base de datos SQLite del ERP
│   ├── woocommerce-client.js # Cliente REST API de WooCommerce
│   ├── erp-server.js         # Servidor Express (webhooks + API)
│   ├── sync-stock.js         # Sincronización de stock
│   ├── sync-scheduler.js     # Sincronización programada (cron)
│   ├── b2b-pricing.js        # Gestión de precios B2B
│   ├── seed-data.js          # Carga de datos iniciales
│   └── setup-webhooks.js     # Configuración de webhooks
├── data/
│   └── erp.db                # Base de datos SQLite
├── .env.example
├── package.json
└── README.md
```

## Notas de Integración

- La integridad del inventario es CRÍTICA. Siempre sincronizar antes de confirmar pedidos.
- Los precios B2B se almacenan como meta_data en WooCommerce (`_price_contratista`, etc.)
- La revalidación de Next.js requiere configurar `REVALIDATE_SECRET` en el frontend
- El scheduler de sincronización corre cada 5 minutos por defecto
