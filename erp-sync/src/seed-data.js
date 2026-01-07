/**
 * Seed Data Script
 * Carga datos de prueba en el ERP simulado desde WooCommerce
 */

import 'dotenv/config';
import ERPDatabase from './erp-database.js';
import WooCommerceClient from './woocommerce-client.js';

async function seedFromWooCommerce() {
  console.log('\n========================================');
  console.log('🌱 Seeding ERP Database from WooCommerce');
  console.log('========================================\n');

  const erp = new ERPDatabase();
  const wc = new WooCommerceClient();

  let page = 1;
  let totalProducts = 0;
  let hasMore = true;

  while (hasMore) {
    console.log(`Fetching page ${page}...`);
    const { products, totalPages } = await wc.getAllProducts(page, 100);

    for (const product of products) {
      // Generar SKU si no existe
      const sku = product.sku || `WC-${product.id}`;
      
      erp.upsertProduct({
        sku: sku,
        name: product.name,
        description: product.short_description || '',
        base_price: parseFloat(product.regular_price) || parseFloat(product.price) || 0,
        cost: (parseFloat(product.regular_price) || 0) * 0.6, // Simular costo al 60%
        stock_quantity: product.stock_quantity || Math.floor(Math.random() * 100) + 10,
        min_stock: 5,
        warehouse_location: `A-${Math.floor(Math.random() * 10) + 1}-${Math.floor(Math.random() * 50) + 1}`,
        supplier_code: `SUP-${Math.floor(Math.random() * 5) + 1}`
      });

      // Marcar como sincronizado
      erp.updateProductSyncStatus(sku, 'synced');
      totalProducts++;
    }

    console.log(`  ✓ Processed ${products.length} products`);
    
    hasMore = page < totalPages;
    page++;
  }

  // Agregar algunos precios especiales B2B
  console.log('\n📊 Adding special B2B prices...');
  const allProducts = erp.getAllProducts();
  
  for (const product of allProducts.slice(0, 20)) {
    // Precios especiales para contratistas (10% adicional sobre descuento de lista)
    erp.setSpecialPrice(product.sku, 'CONTRATISTA', product.base_price * 0.80);
    // Precios especiales para mayoristas
    erp.setSpecialPrice(product.sku, 'MAYORISTA', product.base_price * 0.70);
  }

  console.log('\n========================================');
  console.log(`✓ Seed Complete: ${totalProducts} products imported`);
  console.log('========================================\n');

  erp.close();
}

async function seedMockData() {
  console.log('\n========================================');
  console.log('🌱 Seeding ERP with Mock Data');
  console.log('========================================\n');

  const erp = new ERPDatabase();

  // Datos de productos mock típicos de ferretería
  const mockProducts = [
    { sku: 'TAL-001', name: 'Taladro Inalámbrico 18V', base_price: 1299.00, stock: 25 },
    { sku: 'TAL-002', name: 'Taladro de Banco Industrial', base_price: 4500.00, stock: 8 },
    { sku: 'SIE-001', name: 'Sierra Circular 1200W', base_price: 1850.00, stock: 15 },
    { sku: 'SIE-002', name: 'Sierra Caladora 750W', base_price: 980.00, stock: 20 },
    { sku: 'AMO-001', name: 'Amoladora Angular 4.5"', base_price: 750.00, stock: 30 },
    { sku: 'TOR-001', name: 'Tornillo Cabeza Hexagonal M8x50', base_price: 2.50, stock: 500 },
    { sku: 'TOR-002', name: 'Tornillo Autorroscante 1"', base_price: 0.80, stock: 1000 },
    { sku: 'TUE-001', name: 'Tuerca Hexagonal M10', base_price: 1.20, stock: 800 },
    { sku: 'ARA-001', name: 'Arandela Plana 10mm', base_price: 0.50, stock: 1500 },
    { sku: 'BRO-001', name: 'Broca HSS 6mm', base_price: 45.00, stock: 100 },
    { sku: 'BRO-002', name: 'Broca para Concreto 8mm', base_price: 38.00, stock: 120 },
    { sku: 'LLA-001', name: 'Llave Combinada 13mm', base_price: 85.00, stock: 50 },
    { sku: 'LLA-002', name: 'Juego Llaves Allen 9pz', base_price: 125.00, stock: 40 },
    { sku: 'MAR-001', name: 'Martillo Carpintero 16oz', base_price: 180.00, stock: 35 },
    { sku: 'DES-001', name: 'Destornillador Phillips #2', base_price: 65.00, stock: 60 },
    { sku: 'PIN-001', name: 'Pintura Esmalte Blanco 4L', base_price: 450.00, stock: 25 },
    { sku: 'CEM-001', name: 'Cemento Gris 50kg', base_price: 185.00, stock: 100 },
    { sku: 'VAR-001', name: 'Varilla Corrugada 3/8"', base_price: 95.00, stock: 200 },
    { sku: 'TUB-001', name: 'Tubo PVC 4" x 6m', base_price: 320.00, stock: 50 },
    { sku: 'CAB-001', name: 'Cable THW 12 AWG 100m', base_price: 1250.00, stock: 30 },
  ];

  for (const product of mockProducts) {
    erp.upsertProduct({
      sku: product.sku,
      name: product.name,
      base_price: product.base_price,
      cost: product.base_price * 0.6,
      stock_quantity: product.stock,
      min_stock: 5,
      warehouse_location: `A-${Math.floor(Math.random() * 10) + 1}-${Math.floor(Math.random() * 50) + 1}`,
      supplier_code: `SUP-${Math.floor(Math.random() * 3) + 1}`
    });
    erp.updateProductSyncStatus(product.sku, 'synced');
  }

  console.log(`✓ Created ${mockProducts.length} mock products`);

  // Agregar precios especiales
  console.log('📊 Adding B2B special prices...');
  for (const product of mockProducts.slice(0, 10)) {
    erp.setSpecialPrice(product.sku, 'CONTRATISTA', product.base_price * 0.82);
    erp.setSpecialPrice(product.sku, 'MAYORISTA', product.base_price * 0.72);
    erp.setSpecialPrice(product.sku, 'DISTRIBUIDOR', product.base_price * 0.62);
  }

  console.log('\n========================================');
  console.log('✓ Mock data seeded successfully');
  console.log('========================================\n');

  erp.close();
}

// Ejecutar según argumento
const args = process.argv.slice(2);
const source = args[0] || 'wc';

if (source === 'mock') {
  seedMockData();
} else {
  seedFromWooCommerce().catch(err => {
    console.error('Seed error:', err);
    process.exit(1);
  });
}
