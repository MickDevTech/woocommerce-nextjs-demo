/**
 * Stock Synchronization Service
 * Detecta cambios en el ERP y actualiza WooCommerce
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import ERPDatabase from './erp-database.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Cargar variables de entorno
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '../.env.local') });

class StockSyncService {
  constructor() {
    this.erp = new ERPDatabase();
    this.wc = null;
  }

  async initWcClient() {
    if (!this.wc && process.env.WC_CONSUMER_KEY) {
      const { default: WooCommerceClient } = await import('./woocommerce-client.js');
      this.wc = new WooCommerceClient();
    }
    return this.wc;
  }

  async syncPendingProducts() {
    console.log('\n========================================');
    console.log('🔄 Starting Stock Synchronization');
    console.log('========================================\n');

    const pendingProducts = this.erp.getPendingSyncProducts();
    
    if (pendingProducts.length === 0) {
      console.log('✓ No products pending sync');
      return { synced: 0, failed: 0 };
    }

    console.log(`Found ${pendingProducts.length} products to sync\n`);

    // Inicializar cliente WooCommerce
    await this.initWcClient();
    
    if (!this.wc) {
      console.log('⚠ WooCommerce not configured (missing WC_CONSUMER_KEY in .env.local)');
      console.log('  Products marked as pending will sync when WooCommerce is configured.\n');
      return { synced: 0, failed: 0, pending: pendingProducts.length };
    }

    let synced = 0;
    let failed = 0;
    const productsToRevalidate = [];

    for (const erpProduct of pendingProducts) {
      try {
        // Buscar producto en WooCommerce por SKU
        const wcProduct = await this.wc.getProductBySku(erpProduct.sku);
        
        if (!wcProduct) {
          console.log(`⚠ Product not found in WooCommerce: ${erpProduct.sku}`);
          this.erp.updateProductSyncStatus(erpProduct.sku, 'not_found');
          failed++;
          continue;
        }

        // Actualizar stock en WooCommerce
        const stockResult = await this.wc.updateStock(wcProduct.id, erpProduct.stock_quantity);
        
        if (stockResult.success) {
          // Actualizar precio si cambió
          const priceResult = await this.wc.updatePrice(wcProduct.id, erpProduct.base_price);
          
          if (priceResult.success) {
            this.erp.updateProductSyncStatus(erpProduct.sku, 'synced');
            productsToRevalidate.push(wcProduct.slug);
            synced++;
            console.log(`✓ Synced: ${erpProduct.sku} | Stock: ${erpProduct.stock_quantity} | Price: $${erpProduct.base_price}`);
          } else {
            this.erp.updateProductSyncStatus(erpProduct.sku, 'error');
            failed++;
          }
        } else {
          this.erp.updateProductSyncStatus(erpProduct.sku, 'error');
          failed++;
        }

        // Pequeña pausa para no saturar la API
        await this.sleep(100);
        
      } catch (error) {
        console.error(`✗ Error syncing ${erpProduct.sku}:`, error.message);
        this.erp.updateProductSyncStatus(erpProduct.sku, 'error');
        failed++;
      }
    }

    // Revalidar caché de Next.js
    if (productsToRevalidate.length > 0) {
      console.log('\n🔄 Revalidating Next.js cache...');
      await this.wc.revalidateCatalog();
      
      // Revalidar productos individuales (máximo 10 para no saturar)
      for (const slug of productsToRevalidate.slice(0, 10)) {
        await this.wc.revalidateProduct(slug);
      }
    }

    // Registrar en log
    this.erp.logSync('stock', 'erp_to_wc', synced, failed);

    console.log('\n========================================');
    console.log(`✓ Sync Complete: ${synced} synced, ${failed} failed`);
    console.log('========================================\n');

    return { synced, failed };
  }

  async syncFromWooCommerce() {
    console.log('\n🔄 Syncing products FROM WooCommerce to ERP...\n');

    await this.initWcClient();
    
    if (!this.wc) {
      console.log('⚠ WooCommerce not configured (missing WC_CONSUMER_KEY in .env.local)');
      return { synced: 0 };
    }

    let page = 1;
    let totalSynced = 0;
    let hasMore = true;

    while (hasMore) {
      const { products, totalPages } = await this.wc.getAllProducts(page, 50);
      
      for (const wcProduct of products) {
        if (!wcProduct.sku) continue;

        this.erp.upsertProduct({
          sku: wcProduct.sku,
          name: wcProduct.name,
          description: wcProduct.short_description || wcProduct.description,
          base_price: parseFloat(wcProduct.regular_price) || 0,
          cost: parseFloat(wcProduct.regular_price) * 0.6, // Simular costo al 60%
          stock_quantity: wcProduct.stock_quantity || 0,
          min_stock: 5
        });

        // Marcar como sincronizado
        this.erp.updateProductSyncStatus(wcProduct.sku, 'synced');
        totalSynced++;
      }

      console.log(`✓ Page ${page}/${totalPages}: Synced ${products.length} products`);
      
      hasMore = page < totalPages;
      page++;
    }

    this.erp.logSync('products', 'wc_to_erp', totalSynced, 0);
    console.log(`\n✓ Total synced to ERP: ${totalSynced} products\n`);

    return { synced: totalSynced };
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  close() {
    this.erp.close();
  }
}

// Ejecutar si se llama directamente
const args = process.argv.slice(2);
const direction = args[0] || 'to-wc';

const service = new StockSyncService();

if (direction === 'from-wc') {
  service.syncFromWooCommerce()
    .then(() => service.close())
    .catch(err => {
      console.error('Sync error:', err);
      service.close();
      process.exit(1);
    });
} else {
  service.syncPendingProducts()
    .then(() => service.close())
    .catch(err => {
      console.error('Sync error:', err);
      service.close();
      process.exit(1);
    });
}

export default StockSyncService;
