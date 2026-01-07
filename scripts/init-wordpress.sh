#!/bin/bash
#
# WordPress/WooCommerce Initialization Script
# Ferretero Headless MVP
#
# Usage: docker compose run wpcli sh /scripts/init-wordpress.sh
#

set -e

echo "=========================================="
echo "Ferretero MVP - WordPress Initialization"
echo "=========================================="

# Wait for WordPress files to be available
echo "[1/8] Waiting for WordPress installation..."
until [ -f /var/www/html/wp-includes/version.php ]; do
    echo "Waiting for WordPress files..."
    sleep 5
done

# Wait for database connection
echo "[2/8] Checking database connection..."
until wp db check --allow-root 2>/dev/null; do
    echo "Waiting for database..."
    sleep 5
done

# Check if WordPress is installed
if ! wp core is-installed --allow-root 2>/dev/null; then
    echo "[3/8] Installing WordPress..."
    wp core install \
        --url="${SITE_URL:-http://localhost}" \
        --title="Ferretero MVP" \
        --admin_user="${WP_ADMIN_USER:-admin}" \
        --admin_password="${WP_ADMIN_PASSWORD:-admin123}" \
        --admin_email="${WP_ADMIN_EMAIL:-admin@ferretero.local}" \
        --skip-email \
        --allow-root
else
    echo "[3/8] WordPress already installed, skipping..."
fi

# Configure permalinks for REST API compatibility
echo "[4/8] Configuring permalinks..."
wp rewrite structure '/%postname%/' --hard --allow-root
wp rewrite flush --allow-root

# Install and activate WooCommerce
echo "[5/8] Installing WooCommerce..."
if ! wp plugin is-installed woocommerce --allow-root 2>/dev/null; then
    wp plugin install woocommerce --activate --allow-root
else
    wp plugin activate woocommerce --allow-root 2>/dev/null || true
fi

# Enable High-Performance Order Storage (HPOS)
echo "[6/8] Enabling HPOS (High-Performance Order Storage)..."
wp option update woocommerce_feature_custom_order_tables_enabled 'yes' --allow-root
wp option update woocommerce_custom_orders_table_enabled 'yes' --allow-root

# Run HPOS migration if needed
if wp wc cot verify --allow-root 2>/dev/null; then
    echo "HPOS tables verified successfully"
else
    echo "Initializing HPOS tables..."
    wp wc cot enable --allow-root 2>/dev/null || true
fi

# Install Redis Object Cache plugin
echo "[7/8] Installing Redis Object Cache..."
if ! wp plugin is-installed redis-cache --allow-root 2>/dev/null; then
    wp plugin install redis-cache --activate --allow-root
    wp redis enable --allow-root 2>/dev/null || true
else
    wp plugin activate redis-cache --allow-root 2>/dev/null || true
fi

# Install plugins for headless architecture
echo "[8/8] Installing headless plugins..."

# WPGraphQL for GraphQL API
if ! wp plugin is-installed wp-graphql --allow-root 2>/dev/null; then
    wp plugin install wp-graphql --activate --allow-root
else
    wp plugin activate wp-graphql --allow-root 2>/dev/null || true
fi

# JWT Authentication
if ! wp plugin is-installed jwt-authentication-for-wp-rest-api --allow-root 2>/dev/null; then
    wp plugin install jwt-authentication-for-wp-rest-api --activate --allow-root
else
    wp plugin activate jwt-authentication-for-wp-rest-api --allow-root 2>/dev/null || true
fi

# ElasticPress for Elasticsearch integration
if ! wp plugin is-installed elasticpress --allow-root 2>/dev/null; then
    wp plugin install elasticpress --activate --allow-root
else
    wp plugin activate elasticpress --allow-root 2>/dev/null || true
fi

# Configure WooCommerce basic settings
echo "Configuring WooCommerce settings..."
wp option update woocommerce_store_address "123 Demo Street" --allow-root
wp option update woocommerce_store_city "Ciudad Demo" --allow-root
wp option update woocommerce_default_country "MX" --allow-root
wp option update woocommerce_currency "MXN" --allow-root
wp option update woocommerce_price_thousand_sep "," --allow-root
wp option update woocommerce_price_decimal_sep "." --allow-root
wp option update woocommerce_calc_taxes "no" --allow-root

# Create product attribute taxonomies for hardware store
echo "Creating ferretería product attributes..."

# Technical attributes for hardware products
wp wc product_attribute create --name="Diámetro" --slug="diametro" --type="select" --order_by="menu_order" --has_archives=true --user=1 --allow-root 2>/dev/null || true
wp wc product_attribute create --name="Voltaje" --slug="voltaje" --type="select" --order_by="menu_order" --has_archives=true --user=1 --allow-root 2>/dev/null || true
wp wc product_attribute create --name="Torque" --slug="torque" --type="select" --order_by="menu_order" --has_archives=true --user=1 --allow-root 2>/dev/null || true
wp wc product_attribute create --name="Material" --slug="material" --type="select" --order_by="menu_order" --has_archives=true --user=1 --allow-root 2>/dev/null || true
wp wc product_attribute create --name="Longitud" --slug="longitud" --type="select" --order_by="menu_order" --has_archives=true --user=1 --allow-root 2>/dev/null || true
wp wc product_attribute create --name="Potencia" --slug="potencia" --type="select" --order_by="menu_order" --has_archives=true --user=1 --allow-root 2>/dev/null || true
wp wc product_attribute create --name="Marca" --slug="marca" --type="select" --order_by="name" --has_archives=true --user=1 --allow-root 2>/dev/null || true

# Regenerate Product Attributes Lookup Tables
echo "Regenerating attribute lookup tables..."
wp wc tool run regenerate_product_attributes_lookup_table --user=1 --allow-root 2>/dev/null || true

# Generate WooCommerce REST API keys
echo "Generating API keys..."
API_KEYS=$(wp wc api create \
    --user=1 \
    --description="Frontend Next.js API Key" \
    --permissions="read_write" \
    --format=json \
    --allow-root 2>/dev/null) || true

if [ -n "$API_KEYS" ]; then
    echo ""
    echo "=========================================="
    echo "API Keys Generated (save these!):"
    echo "$API_KEYS"
    echo "=========================================="
fi

echo ""
echo "=========================================="
echo "WordPress/WooCommerce initialization complete!"
echo "=========================================="
echo ""
echo "Admin URL: ${SITE_URL:-http://localhost}/wp-admin"
echo "REST API: ${SITE_URL:-http://localhost}/wp-json/wc/v3/"
echo "GraphQL: ${SITE_URL:-http://localhost}/graphql"
echo ""
echo "Next steps:"
echo "1. Install WooGraphQL plugin manually from WordPress admin"
echo "2. Configure ElasticPress in WooCommerce > ElasticPress"
echo "3. Run initial Elasticsearch index: wp elasticpress index --setup --allow-root"
echo ""
