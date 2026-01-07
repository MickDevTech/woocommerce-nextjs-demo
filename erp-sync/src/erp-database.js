/**
 * ERP Database Simulator
 * Simula la base de datos de un ERP (Softland/SAP B1) usando SQLite
 * Contiene productos, stock, precios y listas de precios B2B
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class ERPDatabase {
  constructor(dbPath = null) {
    const defaultPath = path.join(__dirname, '../data/erp.db');
    this.db = new Database(dbPath || process.env.ERP_DATABASE_PATH || defaultPath);
    this.initSchema();
  }

  initSchema() {
    // Tabla de productos del ERP
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS erp_products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        base_price REAL NOT NULL DEFAULT 0,
        cost REAL NOT NULL DEFAULT 0,
        stock_quantity INTEGER NOT NULL DEFAULT 0,
        min_stock INTEGER NOT NULL DEFAULT 5,
        warehouse_location TEXT,
        supplier_code TEXT,
        last_sync DATETIME,
        sync_status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de listas de precios B2B (simula tablas de Softland)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS erp_price_lists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        discount_percentage REAL DEFAULT 0,
        markup_percentage REAL DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        min_order_amount REAL DEFAULT 0,
        valid_from DATE,
        valid_to DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Precios específicos por producto y lista
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS erp_product_prices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT NOT NULL,
        price_list_code TEXT NOT NULL,
        special_price REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(sku, price_list_code),
        FOREIGN KEY (price_list_code) REFERENCES erp_price_lists(code)
      )
    `);

    // Tabla de movimientos de inventario
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS erp_stock_movements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT NOT NULL,
        movement_type TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        reference TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de pedidos recibidos de WooCommerce
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS erp_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        wc_order_id INTEGER UNIQUE NOT NULL,
        customer_name TEXT,
        customer_email TEXT,
        customer_role TEXT,
        total REAL,
        status TEXT DEFAULT 'received',
        inventory_reserved INTEGER DEFAULT 0,
        processed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de items de pedidos
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS erp_order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        erp_order_id INTEGER NOT NULL,
        sku TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price REAL,
        reserved INTEGER DEFAULT 0,
        FOREIGN KEY (erp_order_id) REFERENCES erp_orders(id)
      )
    `);

    // Tabla de log de sincronización
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS erp_sync_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_type TEXT NOT NULL,
        direction TEXT NOT NULL,
        records_processed INTEGER DEFAULT 0,
        records_failed INTEGER DEFAULT 0,
        error_message TEXT,
        started_at DATETIME,
        completed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Inicializar listas de precios B2B por defecto
    this.initDefaultPriceLists();
  }

  initDefaultPriceLists() {
    const priceLists = [
      { code: 'GENERAL', name: 'Cliente General', discount: 0, markup: 0 },
      { code: 'CONTRATISTA', name: 'Contratista', discount: 15, markup: 0 },
      { code: 'MAYORISTA', name: 'Mayorista', discount: 25, markup: 0 },
      { code: 'DISTRIBUIDOR', name: 'Distribuidor', discount: 35, markup: 0 },
      { code: 'VIP', name: 'Cliente VIP', discount: 10, markup: 0 },
    ];

    const insert = this.db.prepare(`
      INSERT OR IGNORE INTO erp_price_lists (code, name, discount_percentage, markup_percentage)
      VALUES (?, ?, ?, ?)
    `);

    for (const pl of priceLists) {
      insert.run(pl.code, pl.name, pl.discount, pl.markup);
    }
  }

  // ==================== PRODUCTOS ====================
  
  getProduct(sku) {
    return this.db.prepare('SELECT * FROM erp_products WHERE sku = ?').get(sku);
  }

  getAllProducts() {
    return this.db.prepare('SELECT * FROM erp_products ORDER BY sku').all();
  }

  getPendingSyncProducts() {
    return this.db.prepare(`
      SELECT * FROM erp_products 
      WHERE sync_status = 'pending' OR sync_status = 'error'
      ORDER BY updated_at DESC
    `).all();
  }

  upsertProduct(product) {
    const stmt = this.db.prepare(`
      INSERT INTO erp_products (sku, name, description, base_price, cost, stock_quantity, min_stock, warehouse_location, supplier_code, sync_status, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', CURRENT_TIMESTAMP)
      ON CONFLICT(sku) DO UPDATE SET
        name = excluded.name,
        description = excluded.description,
        base_price = excluded.base_price,
        cost = excluded.cost,
        stock_quantity = excluded.stock_quantity,
        min_stock = excluded.min_stock,
        warehouse_location = excluded.warehouse_location,
        supplier_code = excluded.supplier_code,
        sync_status = 'pending',
        updated_at = CURRENT_TIMESTAMP
    `);
    
    return stmt.run(
      product.sku,
      product.name,
      product.description || '',
      product.base_price || 0,
      product.cost || 0,
      product.stock_quantity || 0,
      product.min_stock || 5,
      product.warehouse_location || '',
      product.supplier_code || ''
    );
  }

  updateProductSyncStatus(sku, status) {
    return this.db.prepare(`
      UPDATE erp_products 
      SET sync_status = ?, last_sync = CURRENT_TIMESTAMP 
      WHERE sku = ?
    `).run(status, sku);
  }

  // ==================== STOCK ====================

  updateStock(sku, quantity, movementType = 'adjustment', reference = null) {
    const product = this.getProduct(sku);
    if (!product) {
      throw new Error(`Product not found: ${sku}`);
    }

    // Registrar movimiento
    this.db.prepare(`
      INSERT INTO erp_stock_movements (sku, movement_type, quantity, reference)
      VALUES (?, ?, ?, ?)
    `).run(sku, movementType, quantity, reference);

    // Actualizar stock del producto
    const newStock = Math.max(0, product.stock_quantity + quantity);
    return this.db.prepare(`
      UPDATE erp_products 
      SET stock_quantity = ?, sync_status = 'pending', updated_at = CURRENT_TIMESTAMP 
      WHERE sku = ?
    `).run(newStock, sku);
  }

  setStock(sku, quantity) {
    return this.db.prepare(`
      UPDATE erp_products 
      SET stock_quantity = ?, sync_status = 'pending', updated_at = CURRENT_TIMESTAMP 
      WHERE sku = ?
    `).run(quantity, sku);
  }

  getLowStockProducts() {
    return this.db.prepare(`
      SELECT * FROM erp_products 
      WHERE stock_quantity <= min_stock
      ORDER BY stock_quantity ASC
    `).all();
  }

  // ==================== PRECIOS B2B ====================

  getPriceLists() {
    return this.db.prepare('SELECT * FROM erp_price_lists WHERE is_active = 1').all();
  }

  getPriceForCustomer(sku, priceListCode = 'GENERAL') {
    const product = this.getProduct(sku);
    if (!product) return null;

    // Buscar precio especial
    const specialPrice = this.db.prepare(`
      SELECT special_price FROM erp_product_prices 
      WHERE sku = ? AND price_list_code = ?
    `).get(sku, priceListCode);

    if (specialPrice?.special_price) {
      return specialPrice.special_price;
    }

    // Aplicar descuento de lista
    const priceList = this.db.prepare(`
      SELECT discount_percentage FROM erp_price_lists 
      WHERE code = ? AND is_active = 1
    `).get(priceListCode);

    if (priceList) {
      const discount = priceList.discount_percentage / 100;
      return product.base_price * (1 - discount);
    }

    return product.base_price;
  }

  setSpecialPrice(sku, priceListCode, price) {
    return this.db.prepare(`
      INSERT INTO erp_product_prices (sku, price_list_code, special_price)
      VALUES (?, ?, ?)
      ON CONFLICT(sku, price_list_code) DO UPDATE SET special_price = excluded.special_price
    `).run(sku, priceListCode, price);
  }

  // ==================== PEDIDOS ====================

  createOrder(wcOrderId, customer, items, total) {
    const insertOrder = this.db.prepare(`
      INSERT INTO erp_orders (wc_order_id, customer_name, customer_email, customer_role, total)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = insertOrder.run(
      wcOrderId,
      customer.name,
      customer.email,
      customer.role || 'customer',
      total
    );

    const orderId = result.lastInsertRowid;

    const insertItem = this.db.prepare(`
      INSERT INTO erp_order_items (erp_order_id, sku, quantity, unit_price)
      VALUES (?, ?, ?, ?)
    `);

    for (const item of items) {
      insertItem.run(orderId, item.sku, item.quantity, item.price);
    }

    return orderId;
  }

  reserveInventory(orderId) {
    const items = this.db.prepare(`
      SELECT * FROM erp_order_items WHERE erp_order_id = ? AND reserved = 0
    `).all(orderId);

    const reserveItem = this.db.prepare(`
      UPDATE erp_order_items SET reserved = 1 WHERE id = ?
    `);

    const results = [];

    for (const item of items) {
      const product = this.getProduct(item.sku);
      
      if (!product) {
        results.push({ sku: item.sku, success: false, error: 'Product not found' });
        continue;
      }

      if (product.stock_quantity < item.quantity) {
        results.push({ 
          sku: item.sku, 
          success: false, 
          error: `Insufficient stock. Available: ${product.stock_quantity}, Requested: ${item.quantity}` 
        });
        continue;
      }

      // Reservar stock
      this.updateStock(item.sku, -item.quantity, 'reservation', `Order #${orderId}`);
      reserveItem.run(item.id);
      results.push({ sku: item.sku, success: true, reserved: item.quantity });
    }

    // Actualizar estado del pedido
    const allReserved = results.every(r => r.success);
    this.db.prepare(`
      UPDATE erp_orders 
      SET inventory_reserved = ?, status = ?, processed_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(allReserved ? 1 : 0, allReserved ? 'reserved' : 'partial', orderId);

    return { orderId, results, allReserved };
  }

  getOrder(wcOrderId) {
    return this.db.prepare('SELECT * FROM erp_orders WHERE wc_order_id = ?').get(wcOrderId);
  }

  // ==================== SYNC LOG ====================

  logSync(type, direction, processed, failed, error = null) {
    return this.db.prepare(`
      INSERT INTO erp_sync_log (sync_type, direction, records_processed, records_failed, error_message, started_at, completed_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `).run(type, direction, processed, failed, error);
  }

  getRecentSyncLogs(limit = 10) {
    return this.db.prepare(`
      SELECT * FROM erp_sync_log ORDER BY created_at DESC LIMIT ?
    `).all(limit);
  }

  // ==================== BULK OPERATIONS ====================

  bulkUpdateStock(updates) {
    const updateStmt = this.db.prepare(`
      UPDATE erp_products 
      SET stock_quantity = ?, sync_status = 'pending', updated_at = CURRENT_TIMESTAMP 
      WHERE sku = ?
    `);

    const transaction = this.db.transaction((items) => {
      let success = 0;
      let failed = 0;
      
      for (const item of items) {
        try {
          const result = updateStmt.run(item.stock, item.sku);
          if (result.changes > 0) success++;
          else failed++;
        } catch (e) {
          failed++;
        }
      }
      
      return { success, failed };
    });

    return transaction(updates);
  }

  bulkUpdatePrices(updates) {
    const updateStmt = this.db.prepare(`
      UPDATE erp_products 
      SET base_price = ?, sync_status = 'pending', updated_at = CURRENT_TIMESTAMP 
      WHERE sku = ?
    `);

    const transaction = this.db.transaction((items) => {
      let success = 0;
      let failed = 0;
      
      for (const item of items) {
        try {
          const result = updateStmt.run(item.price, item.sku);
          if (result.changes > 0) success++;
          else failed++;
        } catch (e) {
          failed++;
        }
      }
      
      return { success, failed };
    });

    return transaction(updates);
  }

  close() {
    this.db.close();
  }
}

export default ERPDatabase;
