<?php
/**
 * Configuración de ElasticPress para búsqueda fuzzy de productos ferreteros
 */

defined('ABSPATH') || exit;

class Ferretero_ElasticPress_Config {

    public static function init() {
        // Configurar host de Elasticsearch
        add_filter('ep_host', [__CLASS__, 'set_elasticsearch_host']);
        
        // Configurar índice de productos
        add_filter('ep_index_name', [__CLASS__, 'set_index_name'], 10, 2);
        
        // Habilitar fuzzy search
        add_filter('ep_formatted_args', [__CLASS__, 'enable_fuzzy_search'], 10, 2);
        
        // Configurar campos de búsqueda con boost
        add_filter('ep_weighting_configuration', [__CLASS__, 'configure_search_weights']);
        
        // Añadir campos personalizados al mapping
        add_filter('ep_post_mapping', [__CLASS__, 'add_custom_mapping']);
        
        // Configurar synonyms para términos ferreteros
        add_filter('ep_config_mapping', [__CLASS__, 'add_analyzer_config']);
        
        // Hook para sincronización automática al guardar producto
        add_action('woocommerce_update_product', [__CLASS__, 'sync_product_on_save']);
    }

    /**
     * Configura el host de Elasticsearch (contenedor Docker)
     */
    public static function set_elasticsearch_host($host) {
        // Usar variable de entorno o default al contenedor
        $es_host = getenv('ELASTICSEARCH_HOST') ?: 'http://elasticsearch:9200';
        return $es_host;
    }

    /**
     * Configura el nombre del índice
     */
    public static function set_index_name($index_name, $blog_id) {
        return 'ferretero_products_' . $blog_id;
    }

    /**
     * Habilita búsqueda fuzzy con configuración optimizada
     */
    public static function enable_fuzzy_search($formatted_args, $args) {
        if (!isset($formatted_args['query']['bool']['should'])) {
            return $formatted_args;
        }

        // Configurar fuzzy search para cada campo
        $search_term = isset($args['s']) ? $args['s'] : '';
        
        if (empty($search_term)) {
            return $formatted_args;
        }

        // Añadir queries fuzzy para tolerancia a errores
        $fuzzy_queries = [
            // Fuzzy en título del producto
            [
                'match' => [
                    'post_title' => [
                        'query' => $search_term,
                        'fuzziness' => 'AUTO',
                        'prefix_length' => 2,
                        'max_expansions' => 50,
                        'boost' => 3.0
                    ]
                ]
            ],
            // Fuzzy en descripción
            [
                'match' => [
                    'post_content' => [
                        'query' => $search_term,
                        'fuzziness' => 'AUTO',
                        'prefix_length' => 2,
                        'boost' => 1.0
                    ]
                ]
            ],
            // Fuzzy en atributos técnicos
            [
                'match' => [
                    'technical_attributes_text' => [
                        'query' => $search_term,
                        'fuzziness' => 'AUTO',
                        'prefix_length' => 1,
                        'boost' => 2.0
                    ]
                ]
            ],
            // Búsqueda exacta con boost alto
            [
                'match_phrase' => [
                    'post_title' => [
                        'query' => $search_term,
                        'boost' => 5.0
                    ]
                ]
            ],
            // Wildcard para coincidencias parciales
            [
                'wildcard' => [
                    'post_title.raw' => [
                        'value' => '*' . strtolower($search_term) . '*',
                        'boost' => 1.5
                    ]
                ]
            ]
        ];

        // Añadir queries fuzzy al should
        $formatted_args['query']['bool']['should'] = array_merge(
            $formatted_args['query']['bool']['should'],
            $fuzzy_queries
        );

        // Reducir minimum_should_match para más flexibilidad
        $formatted_args['query']['bool']['minimum_should_match'] = 1;

        return $formatted_args;
    }

    /**
     * Configura los pesos de búsqueda por campo
     */
    public static function configure_search_weights($config) {
        $config['product'] = [
            'post_title' => [
                'weight' => 5.0,
                'enabled' => true,
                'fuzziness' => 'auto'
            ],
            'post_content' => [
                'weight' => 1.0,
                'enabled' => true,
                'fuzziness' => 'auto'
            ],
            'post_excerpt' => [
                'weight' => 2.0,
                'enabled' => true,
                'fuzziness' => 'auto'
            ],
            'meta._sku.value' => [
                'weight' => 4.0,
                'enabled' => true,
                'fuzziness' => 0
            ],
            'terms.product_cat.name' => [
                'weight' => 2.0,
                'enabled' => true,
                'fuzziness' => 'auto'
            ],
            'technical_attributes_text' => [
                'weight' => 3.0,
                'enabled' => true,
                'fuzziness' => 'auto'
            ]
        ];

        return $config;
    }

    /**
     * Añade campos personalizados al mapping de Elasticsearch
     */
    public static function add_custom_mapping($mapping) {
        // Añadir campo para atributos técnicos
        $mapping['mappings']['properties']['technical_attributes'] = [
            'type' => 'object',
            'dynamic' => true
        ];

        $mapping['mappings']['properties']['technical_attributes_text'] = [
            'type' => 'text',
            'analyzer' => 'ferretero_analyzer',
            'fields' => [
                'raw' => [
                    'type' => 'keyword'
                ],
                'suggest' => [
                    'type' => 'completion'
                ]
            ]
        ];

        // Campos específicos para cada atributo técnico
        $technical_attrs = [
            'voltaje', 'amperaje', 'potencia', 'torque', 'material',
            'tipo-rosca', 'diametro', 'longitud', 'capacidad', 'grado-resistencia'
        ];

        foreach ($technical_attrs as $attr) {
            $field_name = 'attr_' . str_replace('-', '_', $attr);
            $mapping['mappings']['properties']['meta'][$field_name] = [
                'type' => 'object',
                'properties' => [
                    'value' => [
                        'type' => 'text',
                        'analyzer' => 'ferretero_analyzer'
                    ],
                    'raw' => [
                        'type' => 'keyword'
                    ]
                ]
            ];
        }

        return $mapping;
    }

    /**
     * Configura analizadores personalizados para términos ferreteros
     */
    public static function add_analyzer_config($config) {
        $config['settings']['analysis'] = [
            'analyzer' => [
                'ferretero_analyzer' => [
                    'type' => 'custom',
                    'tokenizer' => 'standard',
                    'filter' => [
                        'lowercase',
                        'ferretero_synonyms',
                        'spanish_stemmer',
                        'asciifolding'
                    ]
                ]
            ],
            'filter' => [
                'ferretero_synonyms' => [
                    'type' => 'synonym',
                    'synonyms' => [
                        // Herramientas eléctricas
                        'taladro, perforadora, drill => taladro',
                        'atornillador, destornillador electrico => atornillador',
                        'sierra circular, cierra, sierra => sierra',
                        'amoladora, esmeril, grinder => amoladora',
                        'lijadora, pulidora => lijadora',
                        
                        // Tornillería
                        'tornillo, perno, screw => tornillo',
                        'tuerca, nut => tuerca',
                        'arandela, washer => arandela',
                        'pija, autorroscante => pija',
                        
                        // Materiales
                        'acero inox, inoxidable, stainless => acero inoxidable',
                        'galvanizado, zinc => galvanizado',
                        
                        // Medidas
                        'mm, milimetros, milímetros => mm',
                        'pulgadas, pulg, inch, in => pulgadas',
                        
                        // Electricidad
                        'volt, voltios, v => v',
                        'watt, vatios, w => w',
                        'ampere, amperios, amp, a => a'
                    ]
                ],
                'spanish_stemmer' => [
                    'type' => 'stemmer',
                    'language' => 'spanish'
                ]
            ]
        ];

        return $config;
    }

    /**
     * Sincroniza producto con Elasticsearch al guardar
     */
    public static function sync_product_on_save($product_id) {
        if (function_exists('ElasticPress\Indexables')) {
            $indexable = ElasticPress\Indexables::factory()->get('post');
            if ($indexable) {
                $indexable->index($product_id);
            }
        }
    }

    /**
     * Fuerza reindexación de todos los productos
     */
    public static function reindex_all_products() {
        if (!function_exists('ep_sync_manager')) {
            return new WP_Error('elasticpress_not_active', 'ElasticPress no está activo');
        }

        // Iniciar sincronización
        ep_sync_manager()->add_to_queue([
            'post_type' => 'product',
            'force' => true
        ]);

        return true;
    }
}

// Inicializar si ElasticPress está activo
add_action('plugins_loaded', function() {
    if (class_exists('ElasticPress\Elasticsearch')) {
        Ferretero_ElasticPress_Config::init();
    }
}, 20);
