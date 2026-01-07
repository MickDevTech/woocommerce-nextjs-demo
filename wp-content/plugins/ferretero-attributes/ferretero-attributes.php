<?php
/**
 * Plugin Name: Ferretero Technical Attributes
 * Description: Registra atributos técnicos globales para productos ferreteros como taxonomías optimizadas
 * Version: 1.0.0
 * Author: Ferretero Dev Team
 * Requires Plugins: woocommerce
 */

defined('ABSPATH') || exit;

// Include additional classes
require_once plugin_dir_path(__FILE__) . 'includes/class-elasticpress-config.php';
require_once plugin_dir_path(__FILE__) . 'includes/class-mock-data-generator.php';
require_once plugin_dir_path(__FILE__) . 'includes/class-elasticsearch-indexer.php';

class Ferretero_Technical_Attributes {
    
    /**
     * Atributos técnicos para productos ferreteros
     * Definidos como taxonomías globales para evitar colapso del modelo EAV
     */
    private static $technical_attributes = [
        'pa_voltaje' => [
            'name' => 'Voltaje',
            'slug' => 'voltaje',
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['12V', '18V', '20V', '110V', '220V', '380V']
        ],
        'pa_amperaje' => [
            'name' => 'Amperaje',
            'slug' => 'amperaje', 
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['1A', '2A', '3A', '5A', '10A', '15A', '20A']
        ],
        'pa_potencia' => [
            'name' => 'Potencia',
            'slug' => 'potencia',
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['500W', '750W', '1000W', '1200W', '1500W', '2000W', '2500W', '3000W']
        ],
        'pa_torque' => [
            'name' => 'Torque',
            'slug' => 'torque',
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['10Nm', '20Nm', '30Nm', '40Nm', '50Nm', '60Nm', '80Nm', '100Nm']
        ],
        'pa_material' => [
            'name' => 'Material',
            'slug' => 'material',
            'type' => 'select',
            'order_by' => 'name',
            'terms' => ['Acero Inoxidable', 'Acero al Carbono', 'Aluminio', 'Bronce', 'Cobre', 'Hierro', 'Plástico ABS', 'Titanio', 'Zinc']
        ],
        'pa_tipo-rosca' => [
            'name' => 'Tipo de Rosca',
            'slug' => 'tipo-rosca',
            'type' => 'select',
            'order_by' => 'name',
            'terms' => ['Métrica M3', 'Métrica M4', 'Métrica M5', 'Métrica M6', 'Métrica M8', 'Métrica M10', 'Métrica M12', 'Whitworth', 'UNC', 'UNF']
        ],
        'pa_diametro' => [
            'name' => 'Diámetro',
            'slug' => 'diametro',
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['3mm', '4mm', '5mm', '6mm', '8mm', '10mm', '12mm', '14mm', '16mm', '20mm', '25mm']
        ],
        'pa_longitud' => [
            'name' => 'Longitud',
            'slug' => 'longitud',
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['10mm', '15mm', '20mm', '25mm', '30mm', '40mm', '50mm', '60mm', '80mm', '100mm', '150mm', '200mm']
        ],
        'pa_capacidad' => [
            'name' => 'Capacidad',
            'slug' => 'capacidad',
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['1L', '2L', '5L', '10L', '20L', '1Ah', '2Ah', '4Ah', '5Ah', '6Ah']
        ],
        'pa_grado-resistencia' => [
            'name' => 'Grado de Resistencia',
            'slug' => 'grado-resistencia',
            'type' => 'select',
            'order_by' => 'menu_order',
            'terms' => ['Grado 2', 'Grado 5', 'Grado 8', 'Grado 10.9', 'Grado 12.9', 'A2-70', 'A4-80']
        ]
    ];

    public static function init() {
        add_action('init', [__CLASS__, 'register_attributes'], 5);
        add_action('admin_init', [__CLASS__, 'maybe_create_attributes']);
        
        // Hook para ElasticPress - indexar atributos técnicos
        add_filter('ep_prepare_meta_allowed_protected_keys', [__CLASS__, 'allow_meta_keys_for_indexing']);
        add_filter('ep_post_sync_args', [__CLASS__, 'add_attributes_to_index'], 10, 2);
        
        // Hook para WPGraphQL - exponer atributos
        add_action('graphql_register_types', [__CLASS__, 'register_graphql_types']);
    }

    /**
     * Registra las taxonomías de atributos
     */
    public static function register_attributes() {
        if (!function_exists('wc_get_attribute_taxonomies')) {
            return;
        }

        foreach (self::$technical_attributes as $taxonomy => $config) {
            if (!taxonomy_exists($taxonomy)) {
                register_taxonomy(
                    $taxonomy,
                    'product',
                    [
                        'hierarchical' => false,
                        'labels' => [
                            'name' => $config['name'],
                            'singular_name' => $config['name'],
                        ],
                        'show_ui' => true,
                        'show_in_quick_edit' => false,
                        'show_admin_column' => false,
                        'query_var' => true,
                        'rewrite' => ['slug' => $config['slug']],
                        'show_in_rest' => true,
                        'show_in_graphql' => true,
                        'graphql_single_name' => 'productAttribute' . ucfirst($config['slug']),
                        'graphql_plural_name' => 'productAttributes' . ucfirst($config['slug']),
                    ]
                );
            }
        }
    }

    /**
     * Crea los atributos en WooCommerce si no existen
     */
    public static function maybe_create_attributes() {
        if (get_option('ferretero_attributes_installed')) {
            return;
        }

        self::create_wc_attributes();
        update_option('ferretero_attributes_installed', true);
    }

    /**
     * Crea atributos globales en WooCommerce con sus términos
     */
    public static function create_wc_attributes() {
        global $wpdb;

        foreach (self::$technical_attributes as $taxonomy => $config) {
            // Verificar si el atributo ya existe
            $attribute_id = wc_attribute_taxonomy_id_by_name($config['slug']);
            
            if (!$attribute_id) {
                // Crear el atributo
                $attribute_id = wc_create_attribute([
                    'name' => $config['name'],
                    'slug' => $config['slug'],
                    'type' => $config['type'],
                    'order_by' => $config['order_by'],
                    'has_archives' => true,
                ]);

                if (is_wp_error($attribute_id)) {
                    error_log('Error creating attribute ' . $config['slug'] . ': ' . $attribute_id->get_error_message());
                    continue;
                }

                // Registrar la taxonomía inmediatamente
                register_taxonomy(
                    wc_attribute_taxonomy_name($config['slug']),
                    'product',
                    [
                        'hierarchical' => false,
                        'show_ui' => true,
                        'query_var' => true,
                        'rewrite' => ['slug' => $config['slug']],
                        'show_in_rest' => true,
                    ]
                );
            }

            // Crear términos para el atributo
            $taxonomy_name = wc_attribute_taxonomy_name($config['slug']);
            
            foreach ($config['terms'] as $index => $term_name) {
                if (!term_exists($term_name, $taxonomy_name)) {
                    wp_insert_term($term_name, $taxonomy_name, [
                        'slug' => sanitize_title($term_name),
                    ]);
                }
            }
        }

        // Limpiar caché de transients
        delete_transient('wc_attribute_taxonomies');
        
        // Flush rewrite rules
        flush_rewrite_rules();
    }

    /**
     * Permite que ElasticPress indexe las meta keys de atributos
     */
    public static function allow_meta_keys_for_indexing($keys) {
        foreach (self::$technical_attributes as $taxonomy => $config) {
            $keys[] = '_product_attributes';
            $keys[] = 'attribute_' . $config['slug'];
        }
        return array_unique($keys);
    }

    /**
     * Añade atributos técnicos al índice de Elasticsearch
     */
    public static function add_attributes_to_index($post_args, $post_id) {
        if (get_post_type($post_id) !== 'product') {
            return $post_args;
        }

        $product = wc_get_product($post_id);
        if (!$product) {
            return $post_args;
        }

        // Añadir atributos técnicos al documento
        $technical_attrs = [];
        foreach (self::$technical_attributes as $taxonomy => $config) {
            $taxonomy_name = wc_attribute_taxonomy_name($config['slug']);
            $terms = wp_get_post_terms($post_id, $taxonomy_name, ['fields' => 'names']);
            
            if (!is_wp_error($terms) && !empty($terms)) {
                $technical_attrs[$config['slug']] = $terms;
                
                // También añadir como campo searchable
                if (!isset($post_args['meta'])) {
                    $post_args['meta'] = [];
                }
                $post_args['meta']['attr_' . $config['slug']] = [
                    'value' => implode(' ', $terms),
                    'raw' => $terms
                ];
            }
        }

        // Añadir campo especial para búsqueda agregada de atributos
        $post_args['technical_attributes'] = $technical_attrs;
        
        // Añadir texto combinado para fuzzy search
        $searchable_attrs = [];
        foreach ($technical_attrs as $key => $values) {
            $searchable_attrs = array_merge($searchable_attrs, (array)$values);
        }
        $post_args['technical_attributes_text'] = implode(' ', $searchable_attrs);

        return $post_args;
    }

    /**
     * Registra tipos para WPGraphQL
     */
    public static function register_graphql_types() {
        // Registrar tipo TechnicalAttribute
        register_graphql_object_type('TechnicalAttribute', [
            'description' => 'Atributo técnico de producto ferretero',
            'fields' => [
                'name' => ['type' => 'String', 'description' => 'Nombre del atributo'],
                'slug' => ['type' => 'String', 'description' => 'Slug del atributo'],
                'values' => ['type' => ['list_of' => 'String'], 'description' => 'Valores del atributo'],
            ],
        ]);

        // Añadir campo technicalAttributes a Product
        register_graphql_field('Product', 'technicalAttributes', [
            'type' => ['list_of' => 'TechnicalAttribute'],
            'description' => 'Atributos técnicos del producto ferretero',
            'resolve' => function($product) {
                $product_id = $product->databaseId;
                $attributes = [];

                foreach (self::$technical_attributes as $taxonomy => $config) {
                    $taxonomy_name = wc_attribute_taxonomy_name($config['slug']);
                    $terms = wp_get_post_terms($product_id, $taxonomy_name, ['fields' => 'names']);
                    
                    if (!is_wp_error($terms) && !empty($terms)) {
                        $attributes[] = [
                            'name' => $config['name'],
                            'slug' => $config['slug'],
                            'values' => $terms,
                        ];
                    }
                }

                return $attributes;
            }
        ]);

        // Registrar filtro de búsqueda por atributos técnicos
        register_graphql_field('RootQuery', 'productsByTechnicalAttribute', [
            'type' => ['list_of' => 'Product'],
            'description' => 'Buscar productos por atributo técnico',
            'args' => [
                'attribute' => ['type' => 'String', 'description' => 'Slug del atributo'],
                'value' => ['type' => 'String', 'description' => 'Valor del atributo'],
            ],
            'resolve' => function($root, $args) {
                $taxonomy = 'pa_' . $args['attribute'];
                
                $query_args = [
                    'post_type' => 'product',
                    'posts_per_page' => 100,
                    'tax_query' => [
                        [
                            'taxonomy' => $taxonomy,
                            'field' => 'slug',
                            'terms' => sanitize_title($args['value']),
                        ]
                    ]
                ];

                $query = new WP_Query($query_args);
                return $query->posts;
            }
        ]);
    }

    /**
     * Obtiene todos los atributos técnicos disponibles
     */
    public static function get_technical_attributes() {
        return self::$technical_attributes;
    }

    /**
     * Reinstala los atributos (útil para desarrollo)
     */
    public static function reinstall_attributes() {
        delete_option('ferretero_attributes_installed');
        self::create_wc_attributes();
        update_option('ferretero_attributes_installed', true);
    }
}

// Inicializar el plugin
add_action('plugins_loaded', ['Ferretero_Technical_Attributes', 'init']);

// Activación del plugin
register_activation_hook(__FILE__, function() {
    Ferretero_Technical_Attributes::create_wc_attributes();
    update_option('ferretero_attributes_installed', true);
});

// Desactivación del plugin
register_deactivation_hook(__FILE__, function() {
    delete_option('ferretero_attributes_installed');
});

// CLI command para reinstalar atributos
if (defined('WP_CLI') && WP_CLI) {
    WP_CLI::add_command('ferretero reinstall-attributes', function() {
        Ferretero_Technical_Attributes::reinstall_attributes();
        WP_CLI::success('Atributos técnicos reinstalados correctamente.');
    });
}
