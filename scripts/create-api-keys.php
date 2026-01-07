<?php
/**
 * Script to create WooCommerce API Keys via WP-CLI
 * Usage: wp eval-file /scripts/create-api-keys.php
 */

if (!defined('ABSPATH')) {
    exit;
}

// Ensure WooCommerce is loaded
if (!class_exists('WooCommerce')) {
    WP_CLI::error('WooCommerce is not active.');
}

// Use WooCommerce's built-in API key creation
$user_id = 1;
$description = 'Frontend Next.js';
$permissions = 'read_write';

// Include WooCommerce REST API authentication class
if (!class_exists('WC_Auth')) {
    include_once WC_ABSPATH . 'includes/class-wc-auth.php';
}

// Generate keys using WooCommerce's method
$consumer_key = 'ck_' . wc_rand_hash();
$consumer_secret = 'cs_' . wc_rand_hash();

global $wpdb;

// Delete existing keys with same description
$wpdb->delete($wpdb->prefix . 'woocommerce_api_keys', array('description' => $description));

// Insert using WooCommerce's expected format
$wpdb->insert(
    $wpdb->prefix . 'woocommerce_api_keys',
    array(
        'user_id'         => $user_id,
        'description'     => $description,
        'permissions'     => $permissions,
        'consumer_key'    => wc_api_hash($consumer_key),
        'consumer_secret' => $consumer_secret,
        'truncated_key'   => substr($consumer_key, -7),
    ),
    array('%d', '%s', '%s', '%s', '%s', '%s')
);

if ($wpdb->insert_id) {
    WP_CLI::success('API Keys created successfully!');
    WP_CLI::log('');
    WP_CLI::log('=== COPY THESE KEYS TO frontend/.env.local ===');
    WP_CLI::log('WC_CONSUMER_KEY=' . $consumer_key);
    WP_CLI::log('WC_CONSUMER_SECRET=' . $consumer_secret);
    WP_CLI::log('===============================================');
} else {
    WP_CLI::error('Failed to create API keys: ' . $wpdb->last_error);
}
