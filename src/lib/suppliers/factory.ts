import { ISupplierDriver } from './types';
import { CanbosoDriver } from './canbosoDriver';
import { InsightXProDriver } from './insightxproDriver';
import { HubxStoreDriver } from './hubxStoreDriver';
import { EvoEraDriver } from './evoeraDriver';
import { DigitalCoreDriver } from './digitalCoreDriver';
import { DigitaStoreDriver } from './digitaStoreDriver';
import { GenericSupplierDriver } from './genericDriver';

export function createSupplierDriver(supplier: {
  type: string;
  apiUrl: string;
  apiKey: string;
  name?: string;
}): ISupplierDriver {
  const typeLower = (supplier.type || '').toLowerCase();
  const urlLower = (supplier.apiUrl || '').toLowerCase();
  const nameLower = (supplier.name || '').toLowerCase();
  const keyLower = (supplier.apiKey || '').toLowerCase();

  if (
    typeLower === 'hubxstore' ||
    typeLower === 'railway' ||
    urlLower.includes('railway.app') ||
    urlLower.includes('hubx') ||
    nameLower.includes('hubx') ||
    keyLower.startsWith('rsk_')
  ) {
    return new HubxStoreDriver(supplier.apiUrl, supplier.apiKey);
  }

  if (
    typeLower === 'insightxpro' ||
    typeLower === 'insight' ||
    urlLower.includes('insightxpro') ||
    urlLower.includes('insight.store') ||
    nameLower.includes('insight') ||
    keyLower.startsWith('isk_')
  ) {
    return new InsightXProDriver(supplier.apiUrl, supplier.apiKey);
  }

  if (
    typeLower === 'evoera' ||
    typeLower === 'evolutionera' ||
    urlLower.includes('evoera') ||
    nameLower.includes('evoera') ||
    nameLower.includes('evolution')
  ) {
    return new EvoEraDriver(supplier.apiUrl, supplier.apiKey);
  }

  if (
    typeLower === 'digitalcore' ||
    urlLower.includes('digitalcore') ||
    nameLower.includes('digitalcore')
  ) {
    return new DigitalCoreDriver(supplier.apiUrl, supplier.apiKey);
  }

  if (
    typeLower === 'digitastore' ||
    urlLower.includes('digitastore') ||
    nameLower.includes('digitastore') ||
    nameLower.includes('digitalstore') ||
    keyLower.startsWith('rs_live_')
  ) {
    return new DigitaStoreDriver(supplier.apiUrl, supplier.apiKey);
  }

  if (typeLower === 'canboso' || urlLower.includes('canboso') || nameLower.includes('canboso')) {
    return new CanbosoDriver(supplier.apiUrl, supplier.apiKey);
  }

  return new GenericSupplierDriver(supplier.apiUrl, supplier.apiKey, supplier.name || 'Fournisseur');
}
