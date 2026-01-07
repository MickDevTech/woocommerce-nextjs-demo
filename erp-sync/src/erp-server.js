/**
 * ERP Webhook Server
 * Recibe webhooks de WooCommerce y procesa pedidos
 * Simula el comportamiento de un servidor ERP (Softland/SAP B1)
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import ERPDatabase from './erp-database.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Cargar variables de entorno (soporta .env y .env.local)
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '../.env.local') });

const app = express();
app.use(express.json());

const erp = new ERPDatabase();

// WooCommerce client (lazy load, opcional)
let wc = null;
async function getWcClient() {
  if (!wc && process.env.WC_CONSUMER_KEY) {
    const { default: WooCommerceClient } = await import('./woocommerce-client.js');
    wc = new WooCommerceClient();
  }
  return wc;
}

const PORT = process.env.ERP_SERVER_PORT || 3001;

// ==================== HEALTH CHECK ====================

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'ERP Sync Server',
    timestamp: new Date().toISOString()
  });
});

// ==================== WEBHOOK: NUEVO PEDIDO ====================

app.post('/webhook/order-created', async (req, res) => {
  console.log('\n📦 New Order Webhook Received');
  console.log('========================================');

  try {
    const order = req.body;
    
    if (!order.id) {
      return res.status(400).json({ error: 'Invalid order data' });
    }

    console.log(`Order #${order.id} from ${order.billing?.email || 'Unknown'}`);

    // Extraer información del cliente
    const customer = {
      name: `${order.billing?.first_name || ''} ${order.billing?.last_name || ''}`.trim(),
      email: order.billing?.email || '',
      role: order.meta_data?.find(m => m.key === '_customer_role')?.value || 'customer'
    };

    // Extraer items del pedido
    const items = (order.line_items || []).map(item => ({
      sku: item.sku || `PRODUCT-${item.product_id}`,
      quantity: item.quantity,
      price: parseFloat(item.price) || 0,
      name: item.name
    }));

    console.log(`Customer: ${customer.name} (${customer.role})`);
    console.log(`Items: ${items.length}`);
    items.forEach(item => {
      console.log(`  - ${item.sku}: ${item.quantity} x $${item.price}`);
    });

    // Crear pedido en ERP
    const erpOrderId = erp.createOrder(
      order.id,
      customer,
      items,
      parseFloat(order.total) || 0
    );

    console.log(`✓ Order created in ERP: #${erpOrderId}`);

    // Reservar inventario
    console.log('\n🔒 Reserving inventory...');
    const reservationResult = erp.reserveInventory(erpOrderId);

    reservationResult.results.forEach(r => {
      if (r.success) {
        console.log(`  ✓ ${r.sku}: Reserved ${r.reserved} units`);
      } else {
        console.log(`  ✗ ${r.sku}: ${r.error}`);
      }
    });

    // Agregar nota al pedido en WooCommerce (si está configurado)
    const wcClient = await getWcClient();
    if (wcClient) {
      if (reservationResult.allReserved) {
        await wcClient.updateOrderNote(order.id, '✓ ERP: Inventario reservado correctamente');
      } else {
        const failedItems = reservationResult.results
          .filter(r => !r.success)
          .map(r => `${r.sku}: ${r.error}`)
          .join(', ');
        await wcClient.updateOrderNote(order.id, `⚠ ERP: Reserva parcial - ${failedItems}`);
      }

      // Sincronizar stock actualizado a WooCommerce
      console.log('\n🔄 Syncing stock changes to WooCommerce...');
      const pendingProducts = erp.getPendingSyncProducts();
      
      for (const product of pendingProducts) {
        const wcProduct = await wcClient.getProductBySku(product.sku);
        if (wcProduct) {
          await wcClient.updateStock(wcProduct.id, product.stock_quantity);
          erp.updateProductSyncStatus(product.sku, 'synced');
        }
      }

      // Revalidar caché de Next.js
      await wcClient.revalidateCatalog();
    } else {
      console.log('⚠ WooCommerce not configured, skipping sync');
    }

    console.log('\n========================================');
    console.log(`✓ Order #${order.id} processed successfully`);
    console.log('========================================\n');

    res.json({
      success: true,
      erp_order_id: erpOrderId,
      inventory_reserved: reservationResult.allReserved,
      reservation_details: reservationResult.results
    });

  } catch (error) {
    console.error('✗ Error processing order:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==================== WEBHOOK: PEDIDO ACTUALIZADO ====================

app.post('/webhook/order-updated', async (req, res) => {
  const order = req.body;
  console.log(`📝 Order Updated: #${order.id} - Status: ${order.status}`);

  try {
    const erpOrder = erp.getOrder(order.id);
    
    if (!erpOrder) {
      return res.json({ success: true, message: 'Order not in ERP' });
    }

    // Si el pedido se cancela, liberar inventario
    if (order.status === 'cancelled' || order.status === 'refunded') {
      console.log('🔓 Releasing reserved inventory...');
      
      // Aquí se implementaría la lógica para liberar el inventario
      // Por ahora solo registramos el evento
      
      res.json({ success: true, message: 'Inventory release triggered' });
    } else {
      res.json({ success: true });
    }

  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==================== API: CONSULTAS ERP ====================

app.get('/api/products', (req, res) => {
  const products = erp.getAllProducts();
  res.json({ total: products.length, products });
});

app.get('/api/products/:sku', (req, res) => {
  const product = erp.getProduct(req.params.sku);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

app.get('/api/products/:sku/price/:priceList', (req, res) => {
  const price = erp.getPriceForCustomer(req.params.sku, req.params.priceList);
  if (price === null) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json({ sku: req.params.sku, price_list: req.params.priceList, price });
});

app.get('/api/price-lists', (req, res) => {
  const priceLists = erp.getPriceLists();
  res.json(priceLists);
});

app.get('/api/low-stock', (req, res) => {
  const products = erp.getLowStockProducts();
  res.json({ total: products.length, products });
});

app.get('/api/sync-log', (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  const logs = erp.getRecentSyncLogs(limit);
  res.json(logs);
});

// ==================== API: SIMULACIÓN DE CAMBIOS ====================

app.post('/api/simulate/stock-change', (req, res) => {
  const { sku, quantity, type = 'set' } = req.body;
  
  if (!sku) {
    return res.status(400).json({ error: 'SKU required' });
  }

  try {
    if (type === 'set') {
      erp.setStock(sku, quantity);
    } else {
      erp.updateStock(sku, quantity, type);
    }
    
    const product = erp.getProduct(sku);
    console.log(`📊 Stock changed: ${sku} -> ${product.stock_quantity}`);
    
    res.json({ success: true, product });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/simulate/price-change', (req, res) => {
  const { sku, price } = req.body;
  
  if (!sku || price === undefined) {
    return res.status(400).json({ error: 'SKU and price required' });
  }

  try {
    erp.upsertProduct({ sku, base_price: price });
    const product = erp.getProduct(sku);
    console.log(`💰 Price changed: ${sku} -> $${price}`);
    
    res.json({ success: true, product });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/simulate/bulk-stock', (req, res) => {
  const { updates } = req.body;
  
  if (!Array.isArray(updates)) {
    return res.status(400).json({ error: 'Updates array required' });
  }

  const result = erp.bulkUpdateStock(updates);
  console.log(`📊 Bulk stock update: ${result.success} success, ${result.failed} failed`);
  
  res.json(result);
});

app.post('/api/simulate/bulk-prices', (req, res) => {
  const { updates } = req.body;
  
  if (!Array.isArray(updates)) {
    return res.status(400).json({ error: 'Updates array required' });
  }

  const result = erp.bulkUpdatePrices(updates);
  console.log(`💰 Bulk price update: ${result.success} success, ${result.failed} failed`);
  
  res.json(result);
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log('\n========================================');
  console.log('🏭 ERP Sync Server Started');
  console.log('========================================');
  console.log(`Port: ${PORT}`);
  console.log(`Health: http://localhost:${PORT}/health`);
  console.log(`Webhook: http://localhost:${PORT}/webhook/order-created`);
  console.log('========================================\n');
});

// Cleanup on exit
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  erp.close();
  process.exit(0);
});

export default app;
