/**
 * Sync Scheduler
 * Ejecuta sincronización de stock y precios de forma programada
 */

import 'dotenv/config';
import { CronJob } from 'cron';
import StockSyncService from './sync-stock.js';

const SYNC_INTERVAL = parseInt(process.env.SYNC_INTERVAL_MINUTES) || 5;

console.log('\n========================================');
console.log('⏰ ERP Sync Scheduler Started');
console.log('========================================');
console.log(`Sync interval: Every ${SYNC_INTERVAL} minutes`);
console.log('========================================\n');

// Crear job de sincronización
const syncJob = new CronJob(
  `*/${SYNC_INTERVAL} * * * *`, // Cada X minutos
  async function() {
    console.log(`\n[${new Date().toISOString()}] Running scheduled sync...`);
    
    const service = new StockSyncService();
    try {
      await service.syncPendingProducts();
    } catch (error) {
      console.error('Scheduled sync error:', error);
    } finally {
      service.close();
    }
  },
  null,
  true, // Start immediately
  'America/Mexico_City'
);

console.log('✓ Scheduler running. Press Ctrl+C to stop.\n');

// También ejecutar una vez al iniciar
(async () => {
  console.log('Running initial sync...');
  const service = new StockSyncService();
  try {
    await service.syncPendingProducts();
  } catch (error) {
    console.error('Initial sync error:', error);
  } finally {
    service.close();
  }
})();

// Cleanup
process.on('SIGINT', () => {
  console.log('\nStopping scheduler...');
  syncJob.stop();
  process.exit(0);
});
