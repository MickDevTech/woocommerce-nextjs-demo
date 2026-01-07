/**
 * ERP Sync Main Entry Point
 * Ferretero MVP - Simulación de sincronización con ERP (Softland/SAP B1)
 */

import 'dotenv/config';

console.log(`
╔═══════════════════════════════════════════════════════════╗
║           FERRETERO ERP SYNC SYSTEM                       ║
║       Simulación de integración Softland/SAP B1           ║
╚═══════════════════════════════════════════════════════════╝

Comandos disponibles:

  npm run erp:server     - Inicia servidor ERP (webhooks + API)
  npm run sync:stock     - Sincroniza stock ERP → WooCommerce
  npm run sync:prices    - Sincroniza precios B2B

Scripts adicionales:

  node src/seed-data.js         - Carga productos desde WooCommerce
  node src/seed-data.js mock    - Carga datos de prueba
  node src/b2b-pricing.js       - Genera reporte de precios B2B
  node src/b2b-pricing.js sync  - Sincroniza precios B2B a WooCommerce
  node src/sync-scheduler.js    - Inicia sincronización programada

Configuración requerida (.env):

  WC_URL              - URL de WooCommerce
  WC_CONSUMER_KEY     - API Key de WooCommerce
  WC_CONSUMER_SECRET  - API Secret de WooCommerce
  NEXTJS_URL          - URL del frontend Next.js
  NEXTJS_REVALIDATE_SECRET - Secret para revalidación ISR

`);

// Mostrar estado actual
import ERPDatabase from './erp-database.js';

const erp = new ERPDatabase();

const products = erp.getAllProducts();
const pendingSync = erp.getPendingSyncProducts();
const lowStock = erp.getLowStockProducts();
const priceLists = erp.getPriceLists();
const recentLogs = erp.getRecentSyncLogs(5);

console.log('Estado actual del ERP:');
console.log('─'.repeat(40));
console.log(`  Productos totales:     ${products.length}`);
console.log(`  Pendientes de sync:    ${pendingSync.length}`);
console.log(`  Bajo stock:            ${lowStock.length}`);
console.log(`  Listas de precios:     ${priceLists.length}`);
console.log('─'.repeat(40));

if (recentLogs.length > 0) {
  console.log('\nÚltimas sincronizaciones:');
  recentLogs.forEach(log => {
    const date = new Date(log.created_at).toLocaleString();
    console.log(`  [${date}] ${log.sync_type} (${log.direction}): ${log.records_processed} OK, ${log.records_failed} failed`);
  });
}

console.log('\n');

erp.close();
