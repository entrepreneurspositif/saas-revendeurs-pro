import { ISupplierDriver, PurchaseParams, PurchaseResult, StandardSupplierProduct } from './types';
import dns from 'dns';

export class DigitaStoreDriver implements ISupplierDriver {
  private apiUrl: string;
  private apiKey: string;

  constructor(apiUrl: string, apiKey: string) {
    let cleanUrl = (apiUrl || '').trim().replace(/\/+$/, '');
    cleanUrl = cleanUrl.replace(/\/index\.php$/i, '');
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
      'X-API-Key': this.apiKey,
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
        throw new Error(`Erreur API DigitaStore HTTP ${res.status}: ${await res.text()}`);
      }

      const data = await res.json();
      const rawProducts: any[] = Array.isArray(data) ? data : data.products || data.data || [];

      return rawProducts.map((item) => {
        const rawStock = Math.max(0, Math.floor(Number(item.stock ?? 0) || 0));
        const isExplicitlyUnavailable =
          item.available === false ||
          item.in_stock === false ||
          item.out_of_stock === true ||
          item.active === false;
        const stock = isExplicitlyUnavailable ? 0 : rawStock;
        const price = Number(item.price ?? 0);

        return {
          externalId: String(item.id),
          name: item.name || 'Produit DigitaStore',
          description: item.description || '',
          productType: item.kind || 'auto',
          costPrice: isNaN(price) ? 0 : price,
          currency: 'USD',
          stock,
          sold: Number(item.sold ?? 0),
          image: item.image || null,
          emoji: item.emoji || null,
          isAvailable: !isExplicitlyUnavailable && stock > 0,
          rawPayload: item,
        };
      });
    } catch (error: any) {
      console.error('DigitaStore fetchProducts failed:', error);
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
        const rawBalance = data?.balance ?? data?.wallet ?? data?.data?.balance;
        if (rawBalance !== undefined && !isNaN(Number(rawBalance))) {
          return Number(rawBalance);
        }
      }
      return 0;
    } catch (error) {
      console.error('DigitaStore fetchBalance failed:', error);
      return 0;
    }
  }

  async purchase(params: PurchaseParams): Promise<PurchaseResult> {
    try {
      const idemKey =
        params.idempotencyKey || `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const payload: Record<string, any> = {
        product_id: isNaN(Number(params.productId)) ? params.productId : Number(params.productId),
        quantity: params.quantity || 1,
        customer_ref: params.customerAccounts || idemKey,
      };

      const res = await fetch(`${this.apiUrl}/orders`, {
        method: 'POST',
        headers: this.getHeaders({
          'Idempotency-Key': idemKey,
        }),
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
        const errMsg = String(
          resJson.error || resJson.message || `Échec d'achat DigitaStore (HTTP ${res.status})`
        );
        const errLower = errMsg.toLowerCase();
        const isOutOfStock =
          errLower.includes('stock') ||
          errLower.includes('épuisé') ||
          errLower.includes('rupture') ||
          errLower.includes('insufficient_stock');

        return {
          success: false,
          message: errMsg,
          errorCode: isOutOfStock ? 'OUT_OF_STOCK' : resJson.error || 'SUPPLIER_ERROR',
        };
      }

      const order = resJson.order || resJson;
      const items = order.items || resJson.items || order.delivered_codes || [];

      return {
        success: true,
        orderRef: String(order.id || resJson.order_id || Date.now()),
        deliveredCredentials: Array.isArray(items) && items.length === 1 ? items[0] : items,
        message: 'Produit acheté avec succès auprès du fournisseur DigitaStore',
      };
    } catch (error: any) {
      console.error('DigitaStore purchase failed:', error);
      return {
        success: false,
        message: error.message || 'Erreur réseau lors de la communication avec DigitaStore',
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
        message: `Connexion réussie à DigitaStore (${products.length} produits récupérés, solde direct $${balance.toFixed(2)})`,
        balance,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Échec de connexion à DigitaStore: ${error.message}`,
      };
    }
  }
}
