<?php
/**
 * Generador de productos mock para testing de búsqueda y filtrado
 * Genera 100 productos de alta complejidad con atributos técnicos
 */

defined('ABSPATH') || exit;

class Ferretero_Mock_Data_Generator {

    /**
     * Categorías de productos ferreteros
     */
    private static $categories = [
        'herramientas-electricas' => [
            'name' => 'Herramientas Eléctricas',
            'children' => [
                'taladros' => 'Taladros',
                'sierras' => 'Sierras',
                'amoladoras' => 'Amoladoras',
                'lijadoras' => 'Lijadoras',
                'atornilladores' => 'Atornilladores'
            ]
        ],
        'tornilleria' => [
            'name' => 'Tornillería',
            'children' => [
                'tornillos' => 'Tornillos',
                'tuercas' => 'Tuercas',
                'arandelas' => 'Arandelas',
                'pernos' => 'Pernos',
                'anclajes' => 'Anclajes'
            ]
        ],
        'herramientas-manuales' => [
            'name' => 'Herramientas Manuales',
            'children' => [
                'martillos' => 'Martillos',
                'destornilladores' => 'Destornilladores',
                'llaves' => 'Llaves',
                'alicates' => 'Alicates',
                'cinceles' => 'Cinceles'
            ]
        ],
        'fijaciones' => [
            'name' => 'Fijaciones',
            'children' => [
                'clavos' => 'Clavos',
                'grapas' => 'Grapas',
                'remaches' => 'Remaches',
                'abrazaderas' => 'Abrazaderas'
            ]
        ]
    ];

    /**
     * Plantillas de productos por categoría
     */
    private static $product_templates = [
        'taladros' => [
            'names' => [
                'Taladro Percutor %potencia%',
                'Taladro Inalámbrico %voltaje% %capacidad%',
                'Taladro de Banco Industrial',
                'Taladro Angular %potencia%',
                'Mini Taladro de Precisión %voltaje%'
            ],
            'attrs' => ['voltaje', 'potencia', 'torque', 'capacidad'],
            'price_range' => [45, 350]
        ],
        'sierras' => [
            'names' => [
                'Sierra Circular %potencia% %diametro%',
                'Sierra Caladora %potencia%',
                'Sierra de Cinta Industrial',
                'Sierra Ingletadora %potencia%',
                'Sierra Sable %voltaje%'
            ],
            'attrs' => ['voltaje', 'potencia', 'diametro', 'amperaje'],
            'price_range' => [55, 450]
        ],
        'amoladoras' => [
            'names' => [
                'Amoladora Angular %potencia% %diametro%',
                'Esmeril de Banco %potencia%',
                'Mini Amoladora %voltaje%',
                'Amoladora Recta Industrial'
            ],
            'attrs' => ['voltaje', 'potencia', 'diametro', 'amperaje'],
            'price_range' => [35, 280]
        ],
        'lijadoras' => [
            'names' => [
                'Lijadora Orbital %potencia%',
                'Lijadora de Banda %potencia%',
                'Lijadora Roto Orbital %voltaje%',
                'Lijadora de Detalle'
            ],
            'attrs' => ['voltaje', 'potencia', 'amperaje'],
            'price_range' => [40, 220]
        ],
        'atornilladores' => [
            'names' => [
                'Atornillador de Impacto %voltaje% %torque%',
                'Atornillador Inalámbrico %voltaje%',
                'Atornillador para Drywall %amperaje%',
                'Llave de Impacto %torque%'
            ],
            'attrs' => ['voltaje', 'torque', 'capacidad', 'amperaje'],
            'price_range' => [35, 320]
        ],
        'tornillos' => [
            'names' => [
                'Tornillo Cabeza Hexagonal %material% %tipo-rosca% x%longitud%',
                'Tornillo Phillips %material% %diametro%x%longitud%',
                'Tornillo Autorroscante %material% %diametro%',
                'Tornillo de Máquina %grado-resistencia% %tipo-rosca%',
                'Tornillo para Madera %diametro%x%longitud%'
            ],
            'attrs' => ['material', 'tipo-rosca', 'diametro', 'longitud', 'grado-resistencia'],
            'price_range' => [2, 45],
            'is_pack' => true
        ],
        'tuercas' => [
            'names' => [
                'Tuerca Hexagonal %material% %tipo-rosca%',
                'Tuerca de Seguridad %grado-resistencia% %tipo-rosca%',
                'Tuerca Autoblocante %material%',
                'Tuerca Ciega %material% %tipo-rosca%'
            ],
            'attrs' => ['material', 'tipo-rosca', 'grado-resistencia'],
            'price_range' => [1, 25],
            'is_pack' => true
        ],
        'arandelas' => [
            'names' => [
                'Arandela Plana %material% %diametro%',
                'Arandela de Presión %material% %diametro%',
                'Arandela Grower %grado-resistencia%',
                'Arandela Dentada %material%'
            ],
            'attrs' => ['material', 'diametro', 'grado-resistencia'],
            'price_range' => [1, 15],
            'is_pack' => true
        ],
        'pernos' => [
            'names' => [
                'Perno Estructural %grado-resistencia% %tipo-rosca%x%longitud%',
                'Perno de Anclaje %material% %diametro%',
                'Perno Pasante %material% %longitud%',
                'Perno Hexagonal %grado-resistencia% %diametro%'
            ],
            'attrs' => ['material', 'tipo-rosca', 'diametro', 'longitud', 'grado-resistencia'],
            'price_range' => [3, 55],
            'is_pack' => true
        ],
        'anclajes' => [
            'names' => [
                'Anclaje Expansivo %material% %diametro%',
                'Taquete Plástico %diametro% (100pz)',
                'Anclaje Químico %capacidad%',
                'Anclaje para Concreto %diametro%x%longitud%'
            ],
            'attrs' => ['material', 'diametro', 'longitud', 'capacidad'],
            'price_range' => [5, 85],
            'is_pack' => true
        ],
        'martillos' => [
            'names' => [
                'Martillo de Carpintero %material%',
                'Martillo de Bola %material%',
                'Marro %material%',
                'Martillo de Goma'
            ],
            'attrs' => ['material'],
            'price_range' => [12, 75]
        ],
        'destornilladores' => [
            'names' => [
                'Destornillador Phillips %material%',
                'Destornillador Plano %material%',
                'Set Destornilladores de Precisión',
                'Destornillador Torx %material%'
            ],
            'attrs' => ['material', 'longitud'],
            'price_range' => [5, 45]
        ],
        'llaves' => [
            'names' => [
                'Llave Combinada %material%',
                'Llave Allen Set %material%',
                'Llave Ajustable %material% %longitud%',
                'Llave de Tubo %material%'
            ],
            'attrs' => ['material', 'longitud'],
            'price_range' => [8, 120]
        ],
        'alicates' => [
            'names' => [
                'Alicate Universal %material%',
                'Pinza de Presión %material%',
                'Alicate de Corte Diagonal',
                'Pinza Pico de Loro %longitud%'
            ],
            'attrs' => ['material', 'longitud'],
            'price_range' => [10, 65]
        ],
        'cinceles' => [
            'names' => [
                'Cincel Plano %material% %longitud%',
                'Cincel Punta %material%',
                'Set Cinceles para Madera',
                'Formón %material% %diametro%'
            ],
            'attrs' => ['material', 'longitud', 'diametro'],
            'price_range' => [8, 55]
        ],
        'clavos' => [
            'names' => [
                'Clavo Común %material% %longitud%',
                'Clavo para Concreto %longitud%',
                'Clavo sin Cabeza %material%',
                'Clavo Helicoidal %longitud%'
            ],
            'attrs' => ['material', 'longitud'],
            'price_range' => [3, 25],
            'is_pack' => true
        ],
        'grapas' => [
            'names' => [
                'Grapa Industrial %material%',
                'Grapa para Cable %diametro%',
                'Grapa de Cerca %material%'
            ],
            'attrs' => ['material', 'diametro'],
            'price_range' => [4, 35],
            'is_pack' => true
        ],
        'remaches' => [
            'names' => [
                'Remache Pop %material% %diametro%',
                'Remache Ciego %material%',
                'Remache Estructural %diametro%x%longitud%'
            ],
            'attrs' => ['material', 'diametro', 'longitud'],
            'price_range' => [5, 40],
            'is_pack' => true
        ],
        'abrazaderas' => [
            'names' => [
                'Abrazadera de Manguera %material% %diametro%',
                'Abrazadera U-Bolt %material%',
                'Abrazadera Sin Fin %diametro%',
                'Cinchos de Plástico %longitud%'
            ],
            'attrs' => ['material', 'diametro', 'longitud'],
            'price_range' => [2, 30],
            'is_pack' => true
        ]
    ];

    /**
     * Valores de atributos disponibles
     */
    private static $attribute_values = [
        'voltaje' => ['12V', '18V', '20V', '110V', '220V'],
        'amperaje' => ['2A', '3A', '5A', '10A', '15A'],
        'potencia' => ['500W', '750W', '1000W', '1200W', '1500W', '2000W'],
        'torque' => ['20Nm', '30Nm', '40Nm', '50Nm', '60Nm', '80Nm'],
        'material' => ['Acero Inoxidable', 'Acero al Carbono', 'Aluminio', 'Zinc', 'Hierro'],
        'tipo-rosca' => ['Métrica M4', 'Métrica M5', 'Métrica M6', 'Métrica M8', 'Métrica M10', 'Métrica M12'],
        'diametro' => ['4mm', '5mm', '6mm', '8mm', '10mm', '12mm', '115mm', '125mm', '180mm', '230mm'],
        'longitud' => ['20mm', '25mm', '30mm', '40mm', '50mm', '60mm', '80mm', '100mm'],
        'capacidad' => ['2Ah', '4Ah', '5Ah', '6Ah'],
        'grado-resistencia' => ['Grado 5', 'Grado 8', 'Grado 10.9', 'Grado 12.9', 'A2-70']
    ];

    /**
     * Genera productos mock
     */
    public static function generate($count = 100) {
        if (!function_exists('wc_get_product')) {
            return new WP_Error('woocommerce_not_active', 'WooCommerce no está activo');
        }

        // Crear categorías primero
        $category_ids = self::create_categories();

        $created_products = [];
        $products_per_category = ceil($count / count(self::$product_templates));
        $total_created = 0;

        foreach (self::$product_templates as $category_slug => $template) {
            if ($total_created >= $count) break;

            $products_to_create = min($products_per_category, $count - $total_created);
            
            for ($i = 0; $i < $products_to_create; $i++) {
                $product_data = self::generate_product_data($category_slug, $template, $i);
                $product_id = self::create_product($product_data, $category_ids);
                
                if ($product_id && !is_wp_error($product_id)) {
                    $created_products[] = $product_id;
                    $total_created++;
                }
            }
        }

        // Limpiar caché de WooCommerce
        wc_delete_product_transients();
        
        return [
            'success' => true,
            'created' => count($created_products),
            'product_ids' => $created_products
        ];
    }

    /**
     * Crea las categorías de productos
     */
    private static function create_categories() {
        $category_ids = [];

        foreach (self::$categories as $parent_slug => $parent_data) {
            // Crear categoría padre
            $parent_term = term_exists($parent_slug, 'product_cat');
            if (!$parent_term) {
                $parent_term = wp_insert_term($parent_data['name'], 'product_cat', [
                    'slug' => $parent_slug
                ]);
            }
            
            $parent_id = is_array($parent_term) ? $parent_term['term_id'] : $parent_term;
            $category_ids[$parent_slug] = $parent_id;

            // Crear subcategorías
            foreach ($parent_data['children'] as $child_slug => $child_name) {
                $child_term = term_exists($child_slug, 'product_cat');
                if (!$child_term) {
                    $child_term = wp_insert_term($child_name, 'product_cat', [
                        'slug' => $child_slug,
                        'parent' => $parent_id
                    ]);
                }
                $category_ids[$child_slug] = is_array($child_term) ? $child_term['term_id'] : $child_term;
            }
        }

        return $category_ids;
    }

    /**
     * Genera datos para un producto
     */
    private static function generate_product_data($category_slug, $template, $index) {
        // Seleccionar nombre base
        $name_template = $template['names'][array_rand($template['names'])];
        
        // Generar atributos y reemplazar en nombre
        $attributes = [];
        $name = $name_template;
        
        foreach ($template['attrs'] as $attr_slug) {
            $values = self::$attribute_values[$attr_slug];
            $value = $values[array_rand($values)];
            $attributes[$attr_slug] = $value;
            $name = str_replace('%' . $attr_slug . '%', $value, $name);
        }

        // Limpiar placeholders no usados
        $name = preg_replace('/%[a-z-]+%/', '', $name);
        $name = preg_replace('/\s+/', ' ', trim($name));
        
        // Hacer nombre único
        $name .= ' #' . ($index + 1);

        // Generar precio
        $price = rand($template['price_range'][0], $template['price_range'][1]);
        $sale_price = rand(0, 100) < 30 ? round($price * (rand(80, 95) / 100), 2) : null;

        // Generar SKU
        $sku = strtoupper(substr($category_slug, 0, 3)) . '-' . str_pad($index + 1, 4, '0', STR_PAD_LEFT);

        // Determinar stock
        $stock_qty = rand(0, 500);
        $stock_status = $stock_qty > 0 ? 'instock' : 'outofstock';

        return [
            'name' => $name,
            'category' => $category_slug,
            'sku' => $sku,
            'price' => $price,
            'sale_price' => $sale_price,
            'stock_qty' => $stock_qty,
            'stock_status' => $stock_status,
            'attributes' => $attributes,
            'is_pack' => isset($template['is_pack']) && $template['is_pack'],
            'description' => self::generate_description($name, $attributes, $category_slug)
        ];
    }

    /**
     * Genera descripción del producto
     */
    private static function generate_description($name, $attributes, $category) {
        $desc = "<p>$name de alta calidad para uso profesional e industrial.</p>\n\n";
        $desc .= "<h3>Especificaciones Técnicas</h3>\n<ul>\n";
        
        foreach ($attributes as $attr => $value) {
            $attr_name = ucfirst(str_replace('-', ' ', $attr));
            $desc .= "<li><strong>$attr_name:</strong> $value</li>\n";
        }
        
        $desc .= "</ul>\n\n";
        $desc .= "<p>Producto garantizado. Ideal para proyectos de construcción, mantenimiento industrial y uso doméstico profesional.</p>";
        
        return $desc;
    }

    /**
     * Crea un producto en WooCommerce
     */
    private static function create_product($data, $category_ids) {
        $product = new WC_Product_Simple();

        $product->set_name($data['name']);
        $product->set_status('publish');
        $product->set_catalog_visibility('visible');
        $product->set_description($data['description']);
        $product->set_short_description(wp_trim_words($data['description'], 20));
        $product->set_sku($data['sku']);
        $product->set_regular_price($data['price']);
        
        if ($data['sale_price']) {
            $product->set_sale_price($data['sale_price']);
        }

        $product->set_manage_stock(true);
        $product->set_stock_quantity($data['stock_qty']);
        $product->set_stock_status($data['stock_status']);
        $product->set_backorders('no');

        // Asignar categoría
        if (isset($category_ids[$data['category']])) {
            $product->set_category_ids([$category_ids[$data['category']]]);
        }

        // Guardar producto para obtener ID
        $product_id = $product->save();

        if (!$product_id) {
            return false;
        }

        // Asignar atributos técnicos como términos de taxonomía
        foreach ($data['attributes'] as $attr_slug => $attr_value) {
            $taxonomy = 'pa_' . str_replace('-', '-', $attr_slug);
            
            // Verificar que la taxonomía existe
            if (!taxonomy_exists($taxonomy)) {
                continue;
            }

            // Buscar o crear el término
            $term = get_term_by('name', $attr_value, $taxonomy);
            if (!$term) {
                $term_result = wp_insert_term($attr_value, $taxonomy);
                if (!is_wp_error($term_result)) {
                    $term_id = $term_result['term_id'];
                } else {
                    continue;
                }
            } else {
                $term_id = $term->term_id;
            }

            // Asignar término al producto
            wp_set_object_terms($product_id, $term_id, $taxonomy, true);
        }

        // Configurar atributos visibles en el producto
        $product_attributes = [];
        foreach ($data['attributes'] as $attr_slug => $attr_value) {
            $taxonomy = 'pa_' . str_replace('-', '-', $attr_slug);
            
            if (!taxonomy_exists($taxonomy)) {
                continue;
            }

            $product_attributes[$taxonomy] = [
                'name' => $taxonomy,
                'value' => '',
                'position' => 0,
                'is_visible' => 1,
                'is_variation' => 0,
                'is_taxonomy' => 1
            ];
        }

        update_post_meta($product_id, '_product_attributes', $product_attributes);

        return $product_id;
    }

    /**
     * Elimina todos los productos mock
     */
    public static function delete_all_mock_products() {
        $args = [
            'post_type' => 'product',
            'posts_per_page' => -1,
            'post_status' => 'any',
            'meta_query' => [
                [
                    'key' => '_sku',
                    'value' => '^[A-Z]{3}-[0-9]{4}$',
                    'compare' => 'REGEXP'
                ]
            ]
        ];

        $products = get_posts($args);
        $deleted = 0;

        foreach ($products as $product) {
            wp_delete_post($product->ID, true);
            $deleted++;
        }

        wc_delete_product_transients();

        return [
            'success' => true,
            'deleted' => $deleted
        ];
    }
}

// CLI commands
if (defined('WP_CLI') && WP_CLI) {
    WP_CLI::add_command('ferretero generate-products', function($args, $assoc_args) {
        $count = isset($assoc_args['count']) ? intval($assoc_args['count']) : 100;
        
        WP_CLI::log("Generando $count productos de prueba...");
        
        $result = Ferretero_Mock_Data_Generator::generate($count);
        
        if (is_wp_error($result)) {
            WP_CLI::error($result->get_error_message());
        } else {
            WP_CLI::success("Se crearon {$result['created']} productos.");
        }
    });

    WP_CLI::add_command('ferretero delete-mock-products', function() {
        WP_CLI::confirm('¿Estás seguro de eliminar todos los productos mock?');
        
        $result = Ferretero_Mock_Data_Generator::delete_all_mock_products();
        
        WP_CLI::success("Se eliminaron {$result['deleted']} productos.");
    });
}
