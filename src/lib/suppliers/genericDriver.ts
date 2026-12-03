import { ISupplierDriver, PurchaseParams, PurchaseResult, StandardSupplierProduct } from './types';

export class GenericSupplierDriver implements ISupplierDriver {
  private apiUrl: string;
  private apiKey: string;
  private supplierName: string;

  constructor(apiUrl: string, apiKey: string, supplierName: string = 'Fournisseur Générique') {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
    this.supplierName = supplierName;
  }

  async fetchProducts(): Promise<StandardSupplierProduct[]> {
    return [];
  }

  async purchase(_params: PurchaseParams): Promise<PurchaseResult> {
    return {
      success: false,
      message: `Fournisseur ${this.supplierName} non configuré (driver API générique inactif)`,
      errorCode: 'UNSUPPORTED_SUPPLIER',
    };
  }

  async testConnection(): Promise<{ success: boolean; message: string; balance?: number }> {
    return {
      success: false,
      message: `Fournisseur "${this.supplierName}" non reconnu : aucune API réelle configurée pour cette URL.`,
      balance: 0,
    };
  }
}
