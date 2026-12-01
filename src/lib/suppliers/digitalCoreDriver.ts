import { ISupplierDriver, PurchaseParams, PurchaseResult, StandardSupplierProduct } from './types';
import dns from 'dns';

export class DigitalCoreDriver implements ISupplierDriver {
  private baseUrl: string;
  private apiKey: string;

  constructor(apiUrl: string, apiKey: string) {
    let cleanUrl = (apiUrl || '').trim().replace(/\/+$/, '');
    cleanUrl = cleanUrl.replace(/\/(docs|api\/user|api)$/i, '');
    this.baseUrl = cleanUrl || 'https://digitalcore.top';
    this.apiKey = (apiKey || '').trim();
    try {
      dns.setDefaultResultOrder('ipv4first');
    } catch (e) {}
  }

  private getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
    return {
      'Api-Key': this.apiKey,
      'X-Api-Key': this.apiKey,
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      ...extraHeaders,
    };
  }

  async fetchProducts(): Promise<StandardSupplierProduct[]> {
    try {
      const res = await fetch(`${this.baseUrl}/api/user/products`, {
        headers: this.getHeaders(),
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Erreur API DigitalCore HTTP ${res.status}: ${await res.text()}`);
      }

      const data = await res.json();
      const rawProducts: any[] = Array.isArray(data) ? data : data.products || data.data || [];

      return rawProducts.map((item) => {
        const stock = Math.max(0, Math.floor(Number(item.stock ?? 0) || 0));
        const price = Number(item.price ?? item.priceFrom ?? 0);

        return {
          externalId: String(item.id),
          name: item.name || 'Produit DigitalCore',
          description: item.description || '',
          productType: 'account',
          costPrice: isNaN(price) ? 0 : price,
          currency: 'USD',
          stock,
          sold: Number(item.sold ?? 0),
          image: item.image || null,
          emoji: item.emoji || null,
          isAvailable: stock > 0,
          rawPayload: item,
        };
      });
    } catch (error: any) {
      console.error('DigitalCore fetchProducts failed:', error);
      throw error;
    }
  }

  async fetchBalance(): Promise<number> {
    try {
      const res = await fetch(`${this.baseUrl}/api/user/me`, {
        headers: this.getHeaders(),
        cache: 'no-store',
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.balance !== undefined && !isNaN(Number(data.balance))) {
          return Number(data.balance);
        }
      }
      return 0;
    } catch (error) {
      console.error('DigitalCore fetchBalance failed:', error);
      return 0;
    }
  }

  async purchase(params: PurchaseParams): Promise<PurchaseResult> {
    try {
      const res = await fetch(`${this.baseUrl}/api/user/buy`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          id: params.productId,
          count: params.quantity || 1,
        }),
      });

      const resText = await res.text();
      let resJson: any = {};
      try {
        resJson = JSON.parse(resText);
      } catch (e) {
        resJson = { raw: resText };
      }

      if (!res.ok || resJson.success === false || resJson.error) {
        const errMsg = String(
          resJson.msg || resJson.error || resJson.message || `Échec d'achat DigitalCore (HTTP ${res.status})`
        );
        const errLower = errMsg.toLowerCase();
        const isOutOfStock =
          errLower.includes('out_of_stock') ||
          errLower.includes('stock') ||
          errLower.includes('épuisé') ||
          errLower.includes('rupture');

        return {
          success: false,
          message: errMsg,
          errorCode: isOutOfStock ? 'OUT_OF_STOCK' : resJson.msg || resJson.code || 'SUPPLIER_ERROR',
        };
      }

      const items = resJson.items || resJson.delivered_codes || resJson.codes || [];
      return {
        success: true,
        orderRef: String(resJson.order_id || resJson.id || Date.now()),
        deliveredCredentials: Array.isArray(items) && items.length === 1 ? items[0] : items,
        message: 'Produit acheté avec succès auprès du fournisseur DigitalCore',
      };
    } catch (error: any) {
      console.error('DigitalCore purchase failed:', error);
      return {
        success: false,
        message: error.message || 'Erreur réseau lors de la communication avec DigitalCore',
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
        message: `Connexion réussie à DigitalCore (${products.length} produits récupérés, solde direct $${balance.toFixed(2)})`,
        balance,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Échec de connexion à DigitalCore: ${error.message}`,
      };
    }
  }
}
