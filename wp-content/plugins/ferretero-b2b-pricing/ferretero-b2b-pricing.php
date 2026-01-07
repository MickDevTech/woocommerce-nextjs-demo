<?php
/**
 * Plugin Name: Ferretero B2B Pricing
 * Description: Roles B2B y API de precios para integración con ERP
 * Version: 1.2.0
 * Author: Ferretero MVP
 * Text Domain: ferretero-b2b
 */

if (!defined('ABSPATH')) {
    exit;
}

// Descuentos por lista de precios
define('FERRETERO_B2B_DISCOUNTS', [
    'GENERAL' => 0,
    'CONTRATISTA' => 15,
    'MAYORISTA' => 25,
    'DISTRIBUIDOR' => 35,
    'VIP' => 10,
]);

// Registrar roles B2B en activación
register_activation_hook(__FILE__, 'ferretero_b2b_activate');
function ferretero_b2b_activate() {
    add_role('contratista', 'Contratista', ['read' => true]);
    add_role('mayorista', 'Mayorista', ['read' => true]);
    add_role('distribuidor', 'Distribuidor', ['read' => true]);
    add_role('vip', 'Cliente VIP', ['read' => true]);
}

// Registrar REST API
add_action('rest_api_init', 'ferretero_b2b_register_routes');
function ferretero_b2b_register_routes() {
    register_rest_route('ferretero/v1', '/b2b-prices/(?P<id>\d+)', [
        'methods' => 'GET',
        'callback' => 'ferretero_b2b_get_prices',
        'permission_callback' => '__return_true',
    ]);
    
    register_rest_route('ferretero/v1', '/price-lists', [
        'methods' => 'GET',
        'callback' => function() {
            return FERRETERO_B2B_DISCOUNTS;
        },
        'permission_callback' => '__return_true',
    ]);
}

function ferretero_b2b_get_prices($request) {
    $product_id = (int) $request['id'];
    $product = wc_get_product($product_id);
    
    if (!$product) {
        return new WP_Error('not_found', 'Product not found', ['status' => 404]);
    }
    
    $base_price = (float) get_post_meta($product_id, '_regular_price', true);
    if (!$base_price) {
        $base_price = (float) get_post_meta($product_id, '_price', true);
    }
    
    $prices = [];
    foreach (FERRETERO_B2B_DISCOUNTS as $list => $discount) {
        $specific = get_post_meta($product_id, '_price_' . strtolower($list), true);
        if ($specific && is_numeric($specific)) {
            $prices[$list] = (float) $specific;
        } else {
            $prices[$list] = $base_price * (1 - $discount / 100);
        }
    }
    
    return [
        'product_id' => $product_id,
        'sku' => $product->get_sku(),
        'name' => $product->get_name(),
        'base_price' => $base_price,
        'prices' => $prices,
    ];
}
