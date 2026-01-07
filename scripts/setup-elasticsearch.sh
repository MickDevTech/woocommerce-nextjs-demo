#!/bin/bash
#
# Elasticsearch Setup Script
# Run after WordPress is initialized and ElasticPress is configured
#
# Usage: docker compose run wpcli sh /scripts/setup-elasticsearch.sh
#

set -e

echo "=========================================="
echo "ElasticPress/Elasticsearch Setup"
echo "=========================================="

# Wait for Elasticsearch
echo "[1/4] Checking Elasticsearch connection..."
until curl -s http://elasticsearch:9200/_cluster/health | grep -q '"status"'; do
    echo "Waiting for Elasticsearch..."
    sleep 5
done
echo "Elasticsearch is ready!"

# Configure ElasticPress host
echo "[2/4] Configuring ElasticPress..."
wp option update ep_host "http://elasticsearch:9200" --allow-root

# Enable features for WooCommerce
echo "[3/4] Enabling ElasticPress features..."
wp elasticpress settings update active_features '["search","woocommerce","facets","autosuggest","related_posts"]' --allow-root 2>/dev/null || true

# Create index
echo "[4/4] Creating Elasticsearch index..."
wp elasticpress index --setup --yes --allow-root

echo ""
echo "=========================================="
echo "Elasticsearch setup complete!"
echo "=========================================="
echo ""
echo "Index status: http://localhost:9200/_cat/indices"
echo ""
