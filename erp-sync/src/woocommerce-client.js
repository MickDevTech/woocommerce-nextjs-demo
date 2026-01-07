/**
 * WooCommerce REST API Client
 * Gestiona la comunicación con WooCommerce para sincronización de stock y precios
 */

import WooCommerceRestApi from '@woocommerce/woocommerce-rest-api';
import 'dotenv/config';

const WooCommerce = WooCommerceRestApi.default || WooCommerceRestApi;

class WooCommerceClient {
  constructor() {
    this.api = new WooCommerce({
      url: process.env.WC_URL || 'http://localhost:8000',
      consumerKey: process.env.WC_CONSUMER_KEY,
      consumerSecret: process.env.WC_CONSUMER_SECRET,
      version: 'wc/v3'
    });
    
    this.nextjsUrl = process.env.NEXTJS_URL || 'http://localhost:3000';
    this.revalidateSecret = process.env.NEXTJS_REVALIDATE_SECRET;
  }

  // ==================== PRODUCTOS ====================

  async getProductBySku(sku) {
    try {
      const response = await this.api.get('products', { sku, per_page: 1 });
      return response.data[0] || null;
    } catch (error) {
      console.error(`Error fetching product ${sku}:`, error.message);
      return null;
    }
  }

  async getProductById(id) {
    try {
      const response = await this.api.get(`products/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching product ${id}:`, error.message);
      return null;
    }
  }

  async getAllProducts(page = 1, perPage = 100) {
    try {
      const response = await this.api.get('products', { page, per_page: perPage });
      return {
        products: response.data,
        total: parseInt(response.headers['x-wp-total'] || '0'),
        totalPages: parseInt(response.headers['x-wp-totalpages'] || '1')
      };
    } catch (error) {
      console.error('Error fetching products:', error.message);
      return { products: [], total: 0, totalPages: 0 };
    }
  }

  // ==================== STOCK ====================

  async updateStock(productId, stockQuantity, manageStock = true) {
    try {
      const response = await this.api.put(`products/${productId}`, {
        manage_stock: manageStock,
        stock_quantity: stockQuantity,
        stock_status: stockQuantity > 0 ? 'instock' : 'outofstock'
      });
      
      console.log(`✓ Stock updated for product ${productId}: ${stockQuantity} units`);
      return { success: true, product: response.data };
    } catch (error) {
      console.error(`✗ Error updating stock for ${productId}:`, error.message);
      return { success: false, error: error.message };
    }
  }

  async bulkUpdateStock(updates) {
    // updates: [{ id: number, stock_quantity: number }]
    const batchSize = parseInt(process.env.BATCH_SIZE) || 50;
    const results = { success: 0, failed: 0, errors: [] };

    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize);
      
      try {
        const response = await this.api.post('products/batch', {
          update: batch.map(item => ({
            id: item.id,
            manage_stock: true,
            stock_quantity: item.stock_quantity,
            stock_status: item.stock_quantity > 0 ? 'instock' : 'outofstock'
          }))
        });

        results.success += response.data.update?.length || 0;
        console.log(`✓ Batch ${Math.floor(i / batchSize) + 1}: Updated ${batch.length} products`);
      } catch (error) {
        results.failed += batch.length;
        results.errors.push(error.message);
        console.error(`✗ Batch error:`, error.message);
      }
    }

    return results;
  }

  // ==================== PRECIOS ====================

  async updatePrice(productId, regularPrice, salePrice = null) {
    try {
      const data = {
        regular_price: regularPrice.toString()
      };
      
      if (salePrice !== null && salePrice < regularPrice) {
        data.sale_price = salePrice.toString();
      } else {
        data.sale_price = '';
      }

      const response = await this.api.put(`products/${productId}`, data);
      console.log(`✓ Price updated for product ${productId}: $${regularPrice}`);
      return { success: true, product: response.data };
    } catch (error) {
      console.error(`✗ Error updating price for ${productId}:`, error.message);
      return { success: false, error: error.message };
    }
  }

  async bulkUpdatePrices(updates) {
    // updates: [{ id: number, regular_price: string, sale_price?: string }]
    const batchSize = parseInt(process.env.BATCH_SIZE) || 50;
    const results = { success: 0, failed: 0, errors: [] };

    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize);
      
      try {
        const response = await this.api.post('products/batch', {
          update: batch.map(item => ({
            id: item.id,
            regular_price: item.regular_price.toString(),
            sale_price: item.sale_price ? item.sale_price.toString() : ''
          }))
        });

        results.success += response.data.update?.length || 0;
        console.log(`✓ Batch ${Math.floor(i / batchSize) + 1}: Updated prices for ${batch.length} products`);
      } catch (error) {
        results.failed += batch.length;
        results.errors.push(error.message);
        console.error(`✗ Batch error:`, error.message);
      }
    }

    return results;
  }

  // ==================== META DATOS (Precios B2B) ====================

  async updateProductMeta(productId, metaData) {
    try {
      const response = await this.api.put(`products/${productId}`, {
        meta_data: metaData
      });
      return { success: true, product: response.data };
    } catch (error) {
      console.error(`Error updating meta for ${productId}:`, error.message);
      return { success: false, error: error.message };
    }
  }

  async setB2BPrices(productId, prices) {
    // prices: { contratista: number, mayorista: number, distribuidor: number }
    const metaData = Object.entries(prices).map(([role, price]) => ({
      key: `_price_${role}`,
      value: price.toString()
    }));

    return this.updateProductMeta(productId, metaData);
  }

  // ==================== WEBHOOKS ====================

  async listWebhooks() {
    try {
      const response = await this.api.get('webhooks');
      return response.data;
    } catch (error) {
      console.error('Error listing webhooks:', error.message);
      return [];
    }
  }

  async createWebhook(name, topic, deliveryUrl) {
    try {
      const response = await this.api.post('webhooks', {
        name,
        topic,
        delivery_url: deliveryUrl,
        status: 'active'
      });
      console.log(`✓ Webhook created: ${name} -> ${deliveryUrl}`);
      return { success: true, webhook: response.data };
    } catch (error) {
      console.error(`✗ Error creating webhook:`, error.message);
      return { success: false, error: error.message };
    }
  }

  async deleteWebhook(webhookId) {
    try {
      await this.api.delete(`webhooks/${webhookId}`, { force: true });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ==================== NEXT.JS REVALIDATION ====================

  async revalidateProduct(productSlug) {
    if (!this.revalidateSecret) {
      console.warn('NEXTJS_REVALIDATE_SECRET not set, skipping revalidation');
      return { success: false, error: 'No secret configured' };
    }

    try {
      const response = await fetch(
        `${this.nextjsUrl}/api/revalidate?secret=${this.revalidateSecret}&path=/producto/${productSlug}`,
        { method: 'POST' }
      );
      
      if (response.ok) {
        console.log(`✓ Revalidated: /producto/${productSlug}`);
        return { success: true };
      } else {
        return { success: false, error: await response.text() };
      }
    } catch (error) {
      console.error('Revalidation error:', error.message);
      return { success: false, error: error.message };
    }
  }

  async revalidateCatalog() {
    if (!this.revalidateSecret) {
      console.warn('NEXTJS_REVALIDATE_SECRET not set, skipping revalidation');
      return { success: false, error: 'No secret configured' };
    }

    try {
      const paths = ['/catalogo', '/productos', '/'];
      const results = [];

      for (const path of paths) {
        const response = await fetch(
          `${this.nextjsUrl}/api/revalidate?secret=${this.revalidateSecret}&path=${path}`,
          { method: 'POST' }
        );
        results.push({ path, success: response.ok });
      }

      console.log('✓ Catalog revalidated');
      return { success: true, results };
    } catch (error) {
      console.error('Revalidation error:', error.message);
      return { success: false, error: error.message };
    }
  }

  // ==================== ORDENES ====================

  async getOrder(orderId) {
    try {
      const response = await this.api.get(`orders/${orderId}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching order ${orderId}:`, error.message);
      return null;
    }
  }

  async updateOrderNote(orderId, note) {
    try {
      await this.api.post(`orders/${orderId}/notes`, { note });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

export default WooCommerceClient;
