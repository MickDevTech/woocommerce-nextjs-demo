# Ferretero MVP - eCommerce Headless

Arquitectura headless con **WooCommerce** (backend) y **Next.js** (frontend) para una ferretería en línea.

## Arquitectura

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Next.js       │────▶│   WordPress     │────▶│   MySQL 8.0     │
│   Frontend      │     │   WooCommerce   │     │                 │
│   :3000         │     │   :80           │     │   :3306         │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
             ┌──────────┐ ┌──────────┐ ┌──────────────┐
             │  Redis   │ │  Nginx   │ │Elasticsearch │
             │  :6379   │ │  :80     │ │   :9200      │
             └──────────┘ └──────────┘ └──────────────┘
```

## Requisitos

- Docker & Docker Compose
- Node.js 18+ (para desarrollo local del frontend)

## Inicio Rápido

### 1. Configurar variables de entorno

```bash
cp .env.example .env
# Editar .env con tus valores
```

### 2. Levantar backend (WordPress + WooCommerce)

```bash
docker compose up -d
```

### 3. Inicializar WordPress y WooCommerce

```bash
# Esperar a que los servicios estén listos (~30 segundos)
docker compose run --rm wpcli sh /scripts/init-wordpress.sh
```

### 4. Configurar Elasticsearch (opcional)

```bash
docker compose run --rm wpcli sh /scripts/setup-elasticsearch.sh
```

### 5. Iniciar frontend

```bash
cd frontend
cp .env.local.example .env.local
# Editar .env.local con las API keys generadas
npm install
npm run dev
```

## URLs de Acceso

| Servicio | URL |
|----------|-----|
| Frontend Next.js | http://localhost:3000 |
| WordPress Admin | http://localhost/wp-admin |
| REST API | http://localhost/wp-json/wc/v3/ |
| GraphQL | http://localhost/graphql |
| Elasticsearch | http://localhost:9200 |

## Credenciales por Defecto

- **WordPress Admin**: admin / admin123
- **MySQL**: wpuser / wppassword

## Estructura del Proyecto

```
.
├── config/
│   ├── mysql/          # Configuración MySQL
│   ├── nginx/          # Configuración Nginx
│   └── wordpress/      # Dockerfile y wp-config.php
├── frontend/           # Aplicación Next.js
│   ├── src/
│   │   ├── app/        # App Router pages
│   │   ├── components/ # Componentes React
│   │   ├── lib/        # Utilidades y API clients
│   │   └── types/      # TypeScript types
│   └── package.json
├── scripts/            # Scripts de inicialización
├── docker-compose.yml
└── README.md
```

## Características Implementadas

### Backend (WooCommerce)
- [x] HPOS (High-Performance Order Storage) habilitado
- [x] Redis Object Cache configurado
- [x] Atributos técnicos para productos ferreteros
- [x] REST API y GraphQL listos
- [x] Elasticsearch integrado via ElasticPress

### Frontend (Next.js)
- [x] App Router con TypeScript
- [x] ISR (Incremental Static Regeneration)
- [x] TailwindCSS para estilos
- [x] React Query para data fetching
- [x] Componentes de productos y búsqueda
- [x] Tipos TypeScript para WooCommerce

## Comandos Útiles

```bash
# Ver logs
docker compose logs -f wordpress

# Acceder a WP-CLI
docker compose run --rm wpcli wp plugin list

# Reconstruir contenedores
docker compose up -d --build

# Detener todo
docker compose down

# Limpiar volúmenes (CUIDADO: borra datos)
docker compose down -v
```

## Próximos Pasos (según el plan)

1. Instalar WooGraphQL manualmente desde WordPress admin
2. Configurar ElasticPress en WooCommerce > ElasticPress
3. Ejecutar indexación: `wp elasticpress index --setup`
4. Configurar webhooks para revalidación ISR
5. Implementar filtros dinámicos en el frontend

## Notas Técnicas

- **Sin lógica de pagos/envíos**: Según el plan, se ignora por completo
- **Prioridad en atributos complejos**: Estructura preparada para diámetro, voltaje, torque, etc.
- **Velocidad de respuesta**: Redis + Elasticsearch + ISR optimizan las consultas
