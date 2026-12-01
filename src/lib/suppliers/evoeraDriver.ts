import { ISupplierDriver, PurchaseParams, PurchaseResult, StandardSupplierProduct } from './types';
import dns from 'dns';

export class EvoEraDriver implements ISupplierDriver {
  private apiUrl: string;
  private apiKey: string;

  constructor(apiUrl: string, apiKey: string) {
    let cleanUrl = (apiUrl || '').trim().replace(/\/+$/, '');
    if (!cleanUrl.endsWith('/api/v1')) {
      cleanUrl = `${cleanUrl}/api/v1`;
    }
    this.apiUrl = cleanUrl;
    this.apiKey = (apiKey || '').trim();
    try {
      dns.setDefaultResultOrder('ipv4first');
    } catch (e) {}
  }

  private getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      ...extraHeaders,
    };
  }

  async fetchProducts(): Promise<StandardSupplierProduct[]> {
    try {
      const res = await fetch(`${this.apiUrl}/products`, {
        headers: this.getHeaders(),
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Erreur API Evolution Era HTTP ${res.status}: ${await res.text()}`);
      }

      const data = await res.json();
      const rawProducts: any[] = Array.isArray(data)
        ? data
        : data.products || data.data || data.items || [];

      return rawProducts.map((item) => {
        const rawStock = item.stock ?? item.available ?? item.quantity ?? item.in_stock ?? 0;
        const stock = typeof rawStock === 'number' && !isNaN(rawStock)
          ? Math.max(0, Math.floor(rawStock))
          : Math.max(0, Math.floor(Number(rawStock) || 0));

        const price = Number(
          item.price ?? item.price_usd ?? item.price_usdt ?? item.cost ?? item.amount ?? 0
        );

        return {
          externalId: String(item.id ?? item.product_id ?? item.slug),
          name: item.name || item.title || 'Produit Evolution Era',
          description: item.description || '',
          productType: item.product_type || item.type || 'account',
          costPrice: isNaN(price) ? 0 : price,
          currency: String(item.currency || 'USD').toUpperCase(),
          stock,
          sold: Number(item.sold ?? 0),
          image: item.image || null,
          emoji: item.emoji || null,
          isAvailable: item.active !== false && item.is_active !== false && stock > 0,
          rawPayload: item,
        };
      });
    } catch (error: any) {
      console.error('EvoEra fetchProducts failed:', error);
      throw error;
    }
  }

  async fetchBalance(): Promise<number> {
    try {
      const res = await fetch(`${this.apiUrl}/balance`, {
        headers: this.getHeaders(),
        cache: 'no-store',
      });

      if (res.ok) {
        const data = await res.json();
        const rawBalance =
          data?.balance ??
          data?.balance_usd ??
          data?.balance_usdt ??
          data?.balanceUsd ??
          data?.wallet ??
          data?.data?.balance;
        if (rawBalance !== undefined && !isNaN(Number(rawBalance))) {
          return Number(rawBalance);
        }
      }
      return 0;
    } catch (error) {
      console.error('EvoEra fetchBalance failed:', error);
      return 0;
    }
  }

  async purchase(params: PurchaseParams): Promise<PurchaseResult> {
    try {
      const payload: Record<string, any> = {
        product_id: isNaN(Number(params.productId)) ? params.productId : Number(params.productId),
        quantity: params.quantity || 1,
      };

      if (params.customerAccounts) {
        payload.customer_accounts = params.customerAccounts;
        payload.email = params.customerAccounts;
      }

      const res = await fetch(`${this.apiUrl}/buy`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });

      const resText = await res.text();
      let resJson: any = {};
      try {
        resJson = JSON.parse(resText);
      } catch (e) {
        resJson = { raw: resText };
      }

      if (!res.ok || resJson.ok === false || resJson.error) {
        const errMsg = String(resJson.error || resJson.message || `Échec d'achat Evolution Era (HTTP ${res.status})`);
        const errLower = errMsg.toLowerCase();
        const isOutOfStock =
          errLower.includes('stock') ||
          errLower.includes('épuisé') ||
          errLower.includes('rupture') ||
          errLower.includes('available');

        return {
          success: false,
          message: errMsg,
          errorCode: isOutOfStock ? 'OUT_OF_STOCK' : resJson.code || 'SUPPLIER_ERROR',
        };
      }

      const order = resJson.order || resJson;
      const delivered =
        resJson.delivered_codes ||
        resJson.codes ||
        resJson.credentials ||
        resJson.items ||
        resJson.account ||
        order.delivered_codes ||
        order.codes ||
        order.credentials ||
        resJson.data ||
        [];

      return {
        success: true,
        orderRef: String(order.order_id || order.id || resJson.order_id || Date.now()),
        deliveredCredentials: Array.isArray(delivered) && delivered.length === 1 ? delivered[0] : delivered,
        message: 'Produit acheté avec succès auprès du fournisseur Evolution Era',
      };
    } catch (error: any) {
      console.error('EvoEra purchase failed:', error);
      return {
        success: false,
        message: error.message || 'Erreur réseau lors de la communication avec Evolution Era',
        errorCode: 'NETWORK_ERROR',
      };
    }
  }

  async testConnection(): Promise<{ success: boolean; message: string; balance?: number }> {
    try {
      const balance = await this.fetchBalance();
      const products = await this.fetchProducts();
      return {
        success: true,
        message: `Connexion réussie à Evolution Era (${products.length} produits récupérés, solde direct $${balance.toFixed(2)})`,
        balance,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Échec de connexion à Evolution Era: ${error.message}`,
      };
    }
  }
}
