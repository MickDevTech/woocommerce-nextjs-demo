/**
 * B2B Pricing Service
 * Gestiona listas de precios dinámicas por rol de usuario
 * Simula las tablas de precios de Softland
 */

import 'dotenv/config';
import ERPDatabase from './erp-database.js';

class B2BPricingService {
  constructor(skipWc = false) {
    this.erp = new ERPDatabase();
    this.wc = null;
    this.skipWc = skipWc;
    
    // Mapeo de roles de WordPress a listas de precios del ERP
    this.roleToList = {
      'customer': 'GENERAL',
      'subscriber': 'GENERAL',
      'contratista': 'CONTRATISTA',
      'contractor': 'CONTRATISTA',
      'mayorista': 'MAYORISTA',
      'wholesaler': 'MAYORISTA',
      'distribuidor': 'DISTRIBUIDOR',
      'distributor': 'DISTRIBUIDOR',
      'vip': 'VIP',
      'administrator': 'VIP'
    };
  }

  getPriceListForRole(role) {
    return this.roleToList[role?.toLowerCase()] || 'GENERAL';
  }

  getPriceForCustomer(sku, role) {
    const priceListCode = this.getPriceListForRole(role);
    return this.erp.getPriceForCustomer(sku, priceListCode);
  }

  async initWcClient() {
    if (!this.wc && !this.skipWc) {
      const { default: WooCommerceClient } = await import('./woocommerce-client.js');
      this.wc = new WooCommerceClient();
    }
  }

  async syncB2BPricesToWooCommerce() {
    console.log('\n========================================');
    console.log('💰 Syncing B2B Prices to WooCommerce');
    console.log('========================================\n');

    await this.initWcClient();
    
    if (!this.wc) {
      console.log('⚠ WooCommerce client not available. Check .env configuration.');
      return { synced: 0, failed: 0 };
    }

    const products = this.erp.getAllProducts();
    const priceLists = this.erp.getPriceLists();
    
    console.log(`Products: ${products.length}`);
    console.log(`Price Lists: ${priceLists.map(p => p.code).join(', ')}\n`);

    let synced = 0;
    let failed = 0;

    for (const product of products) {
      try {
        const wcProduct = await this.wc.getProductBySku(product.sku);
        
        if (!wcProduct) {
          console.log(`⚠ Product not found in WC: ${product.sku}`);
          continue;
        }

        // Calcular precios para cada lista
        const prices = {};
        for (const list of priceLists) {
          prices[list.code.toLowerCase()] = this.erp.getPriceForCustomer(product.sku, list.code);
        }

        // Guardar precios como meta datos en WooCommerce
        const result = await this.wc.setB2BPrices(wcProduct.id, prices);
        
        if (result.success) {
          synced++;
          console.log(`✓ ${product.sku}: General=$${prices.general?.toFixed(2)}, Contratista=$${prices.contratista?.toFixed(2)}, Mayorista=$${prices.mayorista?.toFixed(2)}`);
        } else {
          failed++;
          console.log(`✗ ${product.sku}: ${result.error}`);
        }

        await this.sleep(100);
        
      } catch (error) {
        failed++;
        console.error(`✗ Error with ${product.sku}:`, error.message);
      }
    }

    this.erp.logSync('b2b_prices', 'erp_to_wc', synced, failed);

    console.log('\n========================================');
    console.log(`✓ B2B Sync Complete: ${synced} synced, ${failed} failed`);
    console.log('========================================\n');

    return { synced, failed };
  }

  generatePriceReport() {
    const products = this.erp.getAllProducts();
    const priceLists = this.erp.getPriceLists();
    
    console.log('\n========================================');
    console.log('📊 B2B Price Report');
    console.log('========================================\n');

    console.log('Price Lists:');
    priceLists.forEach(list => {
      console.log(`  ${list.code}: ${list.name} (${list.discount_percentage}% discount)`);
    });

    console.log('\n' + '─'.repeat(100));
    console.log(`${'SKU'.padEnd(30)} ${'Base'.padStart(10)} ${'General'.padStart(10)} ${'Contrat.'.padStart(10)} ${'Mayor.'.padStart(10)} ${'Distrib.'.padStart(10)} ${'VIP'.padStart(10)}`);
    console.log('─'.repeat(100));

    for (const product of products.slice(0, 20)) {
      const prices = priceLists.reduce((acc, list) => {
        acc[list.code] = this.erp.getPriceForCustomer(product.sku, list.code);
        return acc;
      }, {});

      console.log(
        `${product.sku.substring(0, 30).padEnd(30)} ` +
        `${('$' + product.base_price.toFixed(2)).padStart(10)} ` +
        `${('$' + (prices.GENERAL?.toFixed(2) || '0.00')).padStart(10)} ` +
        `${('$' + (prices.CONTRATISTA?.toFixed(2) || '0.00')).padStart(10)} ` +
        `${('$' + (prices.MAYORISTA?.toFixed(2) || '0.00')).padStart(10)} ` +
        `${('$' + (prices.DISTRIBUIDOR?.toFixed(2) || '0.00')).padStart(10)} ` +
        `${('$' + (prices.VIP?.toFixed(2) || '0.00')).padStart(10)}`
      );
    }

    if (products.length > 20) {
      console.log(`\n... and ${products.length - 20} more products`);
    }

    console.log('─'.repeat(100) + '\n');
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
const command = args[0] || 'report';

if (command === 'sync') {
  const service = new B2BPricingService(false);
  service.syncB2BPricesToWooCommerce()
    .then(() => service.close())
    .catch(err => {
      console.error('Error:', err);
      service.close();
      process.exit(1);
    });
} else {
  // Modo reporte: no necesita WooCommerce
  const service = new B2BPricingService(true);
  service.generatePriceReport();
  service.close();
}

export default B2BPricingService;
