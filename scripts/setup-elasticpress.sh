#!/bin/bash
# Script para instalar y configurar ElasticPress con Elasticsearch

set -e

echo "=== Configuración de ElasticPress para Ferretero ==="

# Verificar que Elasticsearch está corriendo
echo "1. Verificando conexión con Elasticsearch..."
until curl -s http://localhost:9200/_cluster/health > /dev/null 2>&1; do
    echo "   Esperando a Elasticsearch..."
    sleep 2
done
echo "   ✓ Elasticsearch está corriendo"

# Verificar health del cluster
ES_HEALTH=$(curl -s http://localhost:9200/_cluster/health | python3 -c "import sys,json; print(json.load(sys.stdin)['status'])" 2>/dev/null || echo "unknown")
echo "   Status del cluster: $ES_HEALTH"

# Instalar ElasticPress via composer o wp-cli
echo ""
echo "2. Instalando ElasticPress..."

# Verificar si wp-cli está disponible en el contenedor
docker compose exec wordpress bash -c "
    # Descargar e instalar wp-cli si no existe
    if ! command -v wp &> /dev/null; then
        curl -O https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar
        chmod +x wp-cli.phar
        mv wp-cli.phar /usr/local/bin/wp
    fi
    
    # Instalar ElasticPress
    wp plugin install elasticpress --activate --allow-root || echo 'ElasticPress ya instalado'
    
    # Instalar WPGraphQL si no está instalado
    wp plugin install wp-graphql --activate --allow-root || echo 'WPGraphQL ya instalado'
    
    # Instalar WooGraphQL para exponer WooCommerce en GraphQL
    wp plugin install wp-graphql-woocommerce --activate --allow-root || echo 'WooGraphQL ya instalado'
"

echo "   ✓ Plugins instalados"

# Configurar ElasticPress
echo ""
echo "3. Configurando ElasticPress..."

docker compose exec wordpress bash -c "
    # Configurar el host de Elasticsearch
    wp option update ep_host 'http://elasticsearch:9200' --allow-root
    
    # Habilitar indexación de productos
    wp option update ep_active_modules '{\"search\":true,\"woocommerce\":true,\"autosuggest\":true}' --format=json --allow-root
    
    # Configurar idioma
    wp option update ep_language 'es' --allow-root
"

echo "   ✓ ElasticPress configurado"

# Activar el plugin de atributos ferreteros
echo ""
echo "4. Activando plugin Ferretero Attributes..."

docker compose exec wordpress bash -c "
    wp plugin activate ferretero-attributes --allow-root || echo 'Plugin ya activo o no encontrado'
"

echo "   ✓ Plugin activado"

# Crear índice en Elasticsearch
echo ""
echo "5. Creando índice inicial en Elasticsearch..."

docker compose exec wordpress bash -c "
    # Ejecutar indexación inicial
    wp elasticpress index --setup --yes --allow-root 2>/dev/null || echo 'Indexación manual requerida'
"

echo "   ✓ Índice creado"

# Verificar índice
echo ""
echo "6. Verificando índice..."
curl -s http://localhost:9200/_cat/indices?v | grep -E "health|ferretero|wordpress" || echo "   Índices pendientes de crear"

echo ""
echo "=== Configuración completada ==="
echo ""
echo "Próximos pasos:"
echo "1. Accede a wp-admin > ElasticPress > Settings"
echo "2. Verifica la conexión con Elasticsearch"
echo "3. Ejecuta 'Sync' para indexar productos"
echo "4. Genera productos de prueba con: wp ferretero generate-products --count=100"
