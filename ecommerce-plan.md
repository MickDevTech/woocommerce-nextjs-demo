Plan de Desarrollo: MVP eCommerce Ferretero Headless

Objetivo Técnico
Construir una arquitectura desacoplada utilizando WooCommerce como motor de inventario (Backend) y Next.js como interfaz de alto rendimiento (Frontend), eliminando cuellos de botella de rendimiento mediante indexación NoSQL y almacenamiento optimizado de pedidos.

Etapa 1: Infraestructura Dockerizada y Entorno Base

Objetivo: Establecer paridad total entre desarrollo local y producción mediante contenedores aislados.

Configuración de Servicios (Docker Compose):
WordPress/WooCommerce: Imagen basada en PHP 8.3-fpm.
Servidor Web: Nginx optimizado para FastCGI.
Base de Datos: MySQL 8.0 o MariaDB.
Caché: Redis para almacenamiento de objetos.
Motor de Búsqueda: Nodo de Elasticsearch (v8.x).

Configuración Post-Etapa (WordPress/WooCommerce):
Ajuste de Recursos: Configurar WP_MEMORY_LIMIT a 512MB para soportar la indexación de catálogos densos.
Permalinks: Configurar enlaces permanentes en modo post-name para compatibilidad con la REST API de WooCommerce.

Etapa 2: Optimización de Datos y HPOS

Objetivo: Preparar la base de datos para manejar miles de productos con atributos complejos sin degradar el rendimiento.

Activación de HPOS: Migrar a High-Performance Order Storage para mover los pedidos a tablas dedicadas y normalizadas, reduciendo la carga en wp_postmeta.

Estructura de Atributos: Definir atributos técnicos (diámetro, voltaje, torque) como taxonomías globales para facilitar su indexación.

Configuración Post-Etapa (WordPress/WooCommerce):

Habilitar HPOS: En WooCommerce > Configuración > Avanzado > Características, activar el almacenamiento de pedidos de alto rendimiento.
Tablas de Búsqueda: Ejecutar la regeneración de las Product Attributes Lookup Tables para acelerar las consultas SQL iniciales.

Etapa 3: Búsqueda Ultra-Rápida con Elasticsearch

Objetivo: Sustituir la búsqueda nativa de MySQL (lenta en catálogos grandes) por un motor de búsqueda difusa e instantánea.

Integración de ElasticPress: Configurar el puente entre WooCommerce y Elasticsearch.
Indexación NoSQL: Mapear el catálogo ferretero a documentos JSON para evitar operaciones de JOIN masivas en la base de datos.

Configuración Post-Etapa (WordPress/WooCommerce):

Sincronización: Realizar el primer "index build" completo de productos y meta-datos.
Fuzzy Search: Configurar niveles de tolerancia a errores ortográficos para mejorar la conversión.

Etapa 4: Capa API y Desacoplamiento (Headless)

Objetivo: Exponer la lógica de negocio mediante APIs rápidas y seguras para el consumo del frontend.

Endpoint Setup: Instalación de WPGraphQL y WooGraphQL para permitir consultas de datos estructurados en una sola petición (reduciendo latencia de red).
Seguridad: Implementar JWT (JSON Web Tokens) para gestionar sesiones de usuario de forma stateless.

Configuración Post-Etapa (WordPress/WooCommerce):

Desactivar Frontend Legacy: Implementar una redirección de todas las peticiones frontales hacia la URL de Next.js, manteniendo accesible únicamente /wp-admin y la API.
WooCommerce REST API: Generar llaves de API (Consumer Key/Secret) con permisos de lectura/escritura para procesos de sincronización.

Etapa 5: Frontend con Next.js y Performance

Objetivo: Crear una "Single Page Application" que ofrezca tiempos de carga instantáneos y experiencia de app nativa.

Arquitectura de Datos: Implementar Incremental Static Regeneration (ISR) para servir páginas de producto estáticas que se actualizan automáticamente al cambiar el stock en WooCommerce.
UI de Búsqueda: Crear componentes de filtrado dinámico que consulten directamente a la API de búsqueda sin recargar la página.


Configuración Post-Etapa (WordPress/WooCommerce):

Caché de Objetos: Configurar Redis en el backend para acelerar la respuesta de la API GraphQL.
Webhooks: Configurar webhooks en WooCommerce para disparar revalidaciones en Next.js cada vez que un producto sea actualizado o el inventario cambie.

Documentación de Referencia para Windsurf
WooCommerce Docs: https://woocommerce.com/documentation/woocommerce/

WooCommerce REST API: https://woocommerce.github.io/woocommerce-rest-api-docs/
WPGraphQL Docs: Para la integración de la capa de datos desacoplada.