<?php
/**
 * Indexador manual de productos para Elasticsearch 8.x
 * Alternativa a ElasticPress para compatibilidad con ES 8.x
 */

defined('ABSPATH') || exit;

class Ferretero_Elasticsearch_Indexer {

    private static $es_host = 'http://elasticsearch:9200';
    private static $index_name = 'ferretero_products';

    public static function init() {
        // Hook para reindexar al guardar producto
        add_action('woocommerce_update_product', [__CLASS__, 'index_product'], 20);
        add_action('woocommerce_new_product', [__CLASS__, 'index_product'], 20);
        add_action('before_delete_post', [__CLASS__, 'delete_product_from_index']);
        
        // API endpoint para búsqueda
        add_action('rest_api_init', [__CLASS__, 'register_search_endpoint']);
    }

    /**
     * Indexa un producto en Elasticsearch
     */
    public static function index_product($product_id) {
        $product = wc_get_product($product_id);
        if (!$product) return false;

        $doc = self::prepare_product_document($product);
        
        $response = wp_remote_request(
            self::$es_host . '/' . self::$index_name . '/_doc/' . $product_id,
            [
                'method' => 'PUT',
                'headers' => ['Content-Type' => 'application/json'],
                'body' => json_encode($doc),
                'timeout' => 30
            ]
        );

        if (is_wp_error($response)) {
            error_log('ES Index Error: ' . $response->get_error_message());
            return false;
        }

        return true;
    }

    /**
     * Prepara documento de producto para Elasticsearch
     */
    public static function prepare_product_document($product) {
        $product_id = $product->get_id();
        
        // Obtener categorías
        $categories = [];
        $terms = get_the_terms($product_id, 'product_cat');
        if ($terms && !is_wp_error($terms)) {
            $categories = wp_list_pluck($terms, 'name');
        }

        // Obtener atributos técnicos
        $technical_attrs = [];
        $technical_text = [];
        
        $attr_taxonomies = [
            'pa_voltaje', 'pa_amperaje', 'pa_potencia', 'pa_torque', 'pa_material',
            'pa_tipo-rosca', 'pa_diametro', 'pa_longitud', 'pa_capacidad', 'pa_grado-resistencia'
        ];

        foreach ($attr_taxonomies as $taxonomy) {
            $terms = get_the_terms($product_id, $taxonomy);
            if ($terms && !is_wp_error($terms)) {
                $attr_slug = str_replace('pa_', '', $taxonomy);
                $values = wp_list_pluck($terms, 'name');
                $technical_attrs[$attr_slug] = $values;
                $technical_text = array_merge($technical_text, $values);
            }
        }

        return [
            'post_id' => $product_id,
            'post_title' => $product->get_name(),
            'post_content' => wp_strip_all_tags($product->get_description()),
            'post_excerpt' => wp_strip_all_tags($product->get_short_description()),
            'post_type' => 'product',
            'post_status' => $product->get_status(),
            'sku' => $product->get_sku(),
            'price' => (float) $product->get_price(),
            'regular_price' => (float) $product->get_regular_price(),
            'sale_price' => (float) $product->get_sale_price(),
            'stock_status' => $product->get_stock_status(),
            'stock_quantity' => $product->get_stock_quantity(),
            'categories' => $categories,
            'attributes' => $technical_attrs,
            'technical_attributes_text' => implode(' ', $technical_text),
            'permalink' => get_permalink($product_id),
            'thumbnail' => get_the_post_thumbnail_url($product_id, 'medium'),
            'date_created' => $product->get_date_created() ? $product->get_date_created()->format('Y-m-d H:i:s') : null,
            'date_modified' => $product->get_date_modified() ? $product->get_date_modified()->format('Y-m-d H:i:s') : null,
        ];
    }

    /**
     * Elimina producto del índice
     */
    public static function delete_product_from_index($post_id) {
        if (get_post_type($post_id) !== 'product') return;

        wp_remote_request(
            self::$es_host . '/' . self::$index_name . '/_doc/' . $post_id,
            ['method' => 'DELETE', 'timeout' => 10]
        );
    }

    /**
     * Indexa todos los productos
     */
    public static function index_all_products() {
        $args = [
            'post_type' => 'product',
            'posts_per_page' => -1,
            'post_status' => 'publish'
        ];

        $products = get_posts($args);
        $indexed = 0;
        $errors = 0;

        foreach ($products as $post) {
            $product = wc_get_product($post->ID);
            if ($product && self::index_product($post->ID)) {
                $indexed++;
            } else {
                $errors++;
            }
        }

        // Refresh index
        wp_remote_post(self::$es_host . '/' . self::$index_name . '/_refresh');

        return [
            'indexed' => $indexed,
            'errors' => $errors,
            'total' => count($products)
        ];
    }

    /**
     * Búsqueda fuzzy en Elasticsearch
     */
    public static function search($query, $args = []) {
        $per_page = isset($args['per_page']) ? (int) $args['per_page'] : 12;
        $page = isset($args['page']) ? (int) $args['page'] : 1;
        $from = ($page - 1) * $per_page;

        // Construir query - simplificado para máxima compatibilidad
        if (!empty($query)) {
            $es_query = [
                'bool' => [
                    'must' => [
                        [
                            'multi_match' => [
                                'query' => $query,
                                'fields' => ['post_title^5', 'technical_attributes_text^3', 'post_content', 'categories^2'],
                                'type' => 'best_fields',
                                'fuzziness' => 'AUTO'
                            ]
                        ]
                    ],
                    'filter' => [
                        ['term' => ['post_status' => 'publish']]
                    ]
                ]
            ];
        } else {
            $es_query = [
                'bool' => [
                    'must' => [['match_all' => new \stdClass()]],
                    'filter' => [['term' => ['post_status' => 'publish']]]
                ]
            ];
        }

        // Añadir filtros opcionales
        if (!empty($args['category'])) {
            $es_query['bool']['filter'][] = ['term' => ['categories' => $args['category']]];
        }
        
        if (!empty($args['min_price'])) {
            $es_query['bool']['filter'][] = ['range' => ['price' => ['gte' => (float) $args['min_price']]]];
        }
        
        if (!empty($args['max_price'])) {
            $es_query['bool']['filter'][] = ['range' => ['price' => ['lte' => (float) $args['max_price']]]];
        }
        
        if (!empty($args['in_stock'])) {
            $es_query['bool']['filter'][] = ['term' => ['stock_status' => 'instock']];
        }

        $body = [
            'from' => $from,
            'size' => $per_page,
            'query' => $es_query
        ];

        // Hacer la petición directamente con curl para evitar problemas con wp_remote_post
        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => 'http://elasticsearch:9200/ferretero_products/_search',
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($body),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 30
        ]);
        
        $response_body = curl_exec($ch);
        $error = curl_error($ch);
        curl_close($ch);

        if ($error) {
            return ['error' => $error, 'products' => [], 'total' => 0, 'took_ms' => 0];
        }

        $result = json_decode($response_body, true);
        
        if (!$result || isset($result['error'])) {
            return ['error' => $result['error']['reason'] ?? 'Unknown error', 'products' => [], 'total' => 0, 'took_ms' => 0];
        }
        
        $products = [];
        foreach ($result['hits']['hits'] ?? [] as $hit) {
            $doc = $hit['_source'];
            $doc['_score'] = $hit['_score'];
            $products[] = $doc;
        }

        return [
            'products' => $products,
            'total' => $result['hits']['total']['value'] ?? 0,
            'took_ms' => $result['took'] ?? 0,
            'page' => $page,
            'per_page' => $per_page,
            'total_pages' => ceil(($result['hits']['total']['value'] ?? 0) / $per_page)
        ];
    }

    /**
     * Registra endpoint REST para búsqueda
     */
    public static function register_search_endpoint() {
        register_rest_route('ferretero/v1', '/search', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'rest_search'],
            'permission_callback' => '__return_true',
            'args' => [
                'q' => ['required' => false, 'type' => 'string'],
                'page' => ['required' => false, 'type' => 'integer', 'default' => 1],
                'per_page' => ['required' => false, 'type' => 'integer', 'default' => 12],
                'category' => ['required' => false, 'type' => 'string'],
                'min_price' => ['required' => false, 'type' => 'number'],
                'max_price' => ['required' => false, 'type' => 'number'],
                'in_stock' => ['required' => false, 'type' => 'boolean'],
            ]
        ]);
    }

    /**
     * Handler REST para búsqueda
     */
    public static function rest_search($request) {
        $query = $request->get_param('q') ?? '';
        
        $args = [
            'page' => $request->get_param('page'),
            'per_page' => $request->get_param('per_page'),
            'category' => $request->get_param('category'),
            'min_price' => $request->get_param('min_price'),
            'max_price' => $request->get_param('max_price'),
            'in_stock' => $request->get_param('in_stock'),
            'attributes' => []
        ];

        // Extraer filtros de atributos del query string
        $attr_slugs = ['voltaje', 'amperaje', 'potencia', 'torque', 'material', 
                       'tipo-rosca', 'diametro', 'longitud', 'capacidad', 'grado-resistencia'];
        
        foreach ($attr_slugs as $attr) {
            $value = $request->get_param($attr);
            if ($value) {
                $args['attributes'][$attr] = $value;
            }
        }

        $result = self::search($query, $args);
        
        return new WP_REST_Response($result, 200);
    }

    /**
     * Verifica estado del índice
     */
    public static function get_index_stats() {
        $response = wp_remote_get(self::$es_host . '/' . self::$index_name . '/_stats');
        
        if (is_wp_error($response)) {
            return ['error' => $response->get_error_message()];
        }

        $result = json_decode(wp_remote_retrieve_body($response), true);
        
        return [
            'docs_count' => $result['indices'][self::$index_name]['primaries']['docs']['count'] ?? 0,
            'size_bytes' => $result['indices'][self::$index_name]['primaries']['store']['size_in_bytes'] ?? 0,
            'status' => 'ok'
        ];
    }
}

// Inicializar
add_action('init', ['Ferretero_Elasticsearch_Indexer', 'init']);

// CLI commands
if (defined('WP_CLI') && WP_CLI) {
    WP_CLI::add_command('ferretero index-products', function() {
        WP_CLI::log('Indexando productos en Elasticsearch...');
        $result = Ferretero_Elasticsearch_Indexer::index_all_products();
        WP_CLI::success("Indexados: {$result['indexed']}, Errores: {$result['errors']}, Total: {$result['total']}");
    });

    WP_CLI::add_command('ferretero search', function($args) {
        $query = $args[0] ?? '';
        $result = Ferretero_Elasticsearch_Indexer::search($query);
        
        if (isset($result['error'])) {
            WP_CLI::error($result['error']);
        }
        
        WP_CLI::log("Búsqueda: '$query'");
        WP_CLI::log("Resultados: {$result['total']} en {$result['took_ms']}ms");
        
        foreach ($result['products'] as $product) {
            WP_CLI::log("  - [{$product['post_id']}] {$product['post_title']} - \${$product['price']}");
        }
    });

    WP_CLI::add_command('ferretero index-stats', function() {
        $stats = Ferretero_Elasticsearch_Indexer::get_index_stats();
        
        if (isset($stats['error'])) {
            WP_CLI::error($stats['error']);
        }
        
        WP_CLI::log("Documentos indexados: {$stats['docs_count']}");
        WP_CLI::log("Tamaño: " . size_format($stats['size_bytes']));
    });
}
