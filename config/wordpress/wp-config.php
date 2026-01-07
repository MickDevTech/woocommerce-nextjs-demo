<?php
/**
 * WordPress Configuration - Ferretero Headless MVP
 * Optimized for WooCommerce + Redis + Headless Architecture
 */

// Database Settings
define('DB_NAME', getenv('WORDPRESS_DB_NAME') ?: 'wordpress');
define('DB_USER', getenv('WORDPRESS_DB_USER') ?: 'wpuser');
define('DB_PASSWORD', getenv('WORDPRESS_DB_PASSWORD') ?: 'wppassword');
define('DB_HOST', getenv('WORDPRESS_DB_HOST') ?: 'mysql:3306');
define('DB_CHARSET', 'utf8mb4');
define('DB_COLLATE', 'utf8mb4_unicode_520_ci');

// Authentication Keys and Salts - CHANGE THESE IN PRODUCTION
define('AUTH_KEY',         'put-your-unique-phrase-here-auth-key');
define('SECURE_AUTH_KEY',  'put-your-unique-phrase-here-secure-auth');
define('LOGGED_IN_KEY',    'put-your-unique-phrase-here-logged-in');
define('NONCE_KEY',        'put-your-unique-phrase-here-nonce');
define('AUTH_SALT',        'put-your-unique-phrase-here-auth-salt');
define('SECURE_AUTH_SALT', 'put-your-unique-phrase-here-secure-auth-salt');
define('LOGGED_IN_SALT',   'put-your-unique-phrase-here-logged-in-salt');
define('NONCE_SALT',       'put-your-unique-phrase-here-nonce-salt');

// Table Prefix
$table_prefix = getenv('WORDPRESS_TABLE_PREFIX') ?: 'wp_';

// Memory Limits - Optimized for dense catalog indexing
define('WP_MEMORY_LIMIT', '512M');
define('WP_MAX_MEMORY_LIMIT', '512M');

// Redis Object Cache Configuration
define('WP_REDIS_HOST', getenv('REDIS_HOST') ?: 'redis');
define('WP_REDIS_PORT', getenv('REDIS_PORT') ?: 6379);
define('WP_REDIS_DATABASE', 0);
define('WP_REDIS_TIMEOUT', 1);
define('WP_REDIS_READ_TIMEOUT', 1);
define('WP_REDIS_PREFIX', 'ferretero_');

// Elasticsearch Configuration
define('EP_HOST', getenv('ELASTICSEARCH_HOST') ?: 'http://elasticsearch:9200');

// Performance Optimizations
define('WP_CACHE', true);
define('COMPRESS_CSS', true);
define('COMPRESS_SCRIPTS', true);
define('CONCATENATE_SCRIPTS', false);
define('ENFORCE_GZIP', true);

// Disable file editing in admin for security
define('DISALLOW_FILE_EDIT', true);

// Limit post revisions to reduce database bloat
define('WP_POST_REVISIONS', 5);

// Auto-save interval (seconds)
define('AUTOSAVE_INTERVAL', 120);

// Trash auto-empty (days)
define('EMPTY_TRASH_DAYS', 30);

// Cron Configuration - Use system cron instead of wp-cron for headless
define('DISABLE_WP_CRON', true);
define('ALTERNATE_WP_CRON', false);

// Debug Settings - Controlled by environment
$debug_mode = getenv('WORDPRESS_DEBUG') === 'true';
define('WP_DEBUG', $debug_mode);
define('WP_DEBUG_LOG', $debug_mode);
define('WP_DEBUG_DISPLAY', false);
define('SCRIPT_DEBUG', $debug_mode);
define('SAVEQUERIES', $debug_mode);

// Headless Configuration
define('HEADLESS_MODE_CLIENT_URL', getenv('FRONTEND_URL') ?: 'http://localhost:3000');

// WooCommerce Specific Optimizations
define('WC_LOG_DIR', '/var/www/html/wp-content/wc-logs/');

// GraphQL Configuration
define('GRAPHQL_DEBUG', $debug_mode);

// JWT Authentication
define('JWT_AUTH_SECRET_KEY', getenv('JWT_SECRET') ?: 'your-secret-key-change-in-production');
define('JWT_AUTH_CORS_ENABLE', true);

// Security Headers
define('FORCE_SSL_ADMIN', false); // Set to true in production with SSL

// Multisite - Disabled for MVP
define('WP_ALLOW_MULTISITE', false);

// Absolute path to the WordPress directory
if (!defined('ABSPATH')) {
    define('ABSPATH', '/var/www/html/');
}

// Sets up WordPress vars and included files
require_once ABSPATH . 'wp-settings.php';
