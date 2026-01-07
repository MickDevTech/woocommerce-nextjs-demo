/**
 * Setup WooCommerce Webhooks
 * Configura los webhooks necesarios para la integración ERP
 */

import 'dotenv/config';
import WooCommerceClient from './woocommerce-client.js';

const ERP_SERVER_URL = process.env.ERP_SERVER_URL || 'http://localhost:3001';

async function setupWebhooks() {
  console.log('\n========================================');
  console.log('🔗 Setting up WooCommerce Webhooks');
  console.log('========================================\n');

  const wc = new WooCommerceClient();

  // Listar webhooks existentes
  const existingWebhooks = await wc.listWebhooks();
  console.log(`Found ${existingWebhooks.length} existing webhooks\n`);

  // Webhooks a configurar
  const webhooksToCreate = [
    {
      name: 'ERP - Order Created',
      topic: 'order.created',
      delivery_url: `${ERP_SERVER_URL}/webhook/order-created`
    },
    {
      name: 'ERP - Order Updated',
      topic: 'order.updated',
      delivery_url: `${ERP_SERVER_URL}/webhook/order-updated`
    }
  ];

  for (const webhook of webhooksToCreate) {
    // Verificar si ya existe
    const existing = existingWebhooks.find(
      w => w.topic === webhook.topic && w.delivery_url === webhook.delivery_url
    );

    if (existing) {
      console.log(`⏭ Webhook already exists: ${webhook.name}`);
      continue;
    }

    // Crear webhook
    const result = await wc.createWebhook(
      webhook.name,
      webhook.topic,
      webhook.delivery_url
    );

    if (result.success) {
      console.log(`✓ Created: ${webhook.name}`);
      console.log(`  Topic: ${webhook.topic}`);
      console.log(`  URL: ${webhook.delivery_url}`);
    } else {
      console.log(`✗ Failed: ${webhook.name} - ${result.error}`);
    }
  }

  console.log('\n========================================');
  console.log('✓ Webhook setup complete');
  console.log('========================================\n');
}

async function listWebhooks() {
  const wc = new WooCommerceClient();
  const webhooks = await wc.listWebhooks();

  console.log('\n========================================');
  console.log('📋 Current WooCommerce Webhooks');
  console.log('========================================\n');

  if (webhooks.length === 0) {
    console.log('No webhooks configured\n');
    return;
  }

  webhooks.forEach(webhook => {
    console.log(`[${webhook.id}] ${webhook.name}`);
    console.log(`    Status: ${webhook.status}`);
    console.log(`    Topic: ${webhook.topic}`);
    console.log(`    URL: ${webhook.delivery_url}`);
    console.log('');
  });
}

async function deleteAllWebhooks() {
  const wc = new WooCommerceClient();
  const webhooks = await wc.listWebhooks();

  console.log('\n🗑 Deleting all webhooks...\n');

  for (const webhook of webhooks) {
    const result = await wc.deleteWebhook(webhook.id);
    if (result.success) {
      console.log(`✓ Deleted: ${webhook.name}`);
    } else {
      console.log(`✗ Failed to delete: ${webhook.name}`);
    }
  }

  console.log('\n✓ Done\n');
}

// Ejecutar según argumento
const args = process.argv.slice(2);
const command = args[0] || 'setup';

switch (command) {
  case 'list':
    listWebhooks();
    break;
  case 'delete':
    deleteAllWebhooks();
    break;
  default:
    setupWebhooks();
}
