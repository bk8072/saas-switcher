import { mockSalesforce, mockHubspot } from './mocks';

export interface ProviderClient {
  listObjects(): Promise<string[]>;
  describeObject(objectName: string): Promise<{ name: string; label?: string; fields: { name: string; type: string; label?: string; required?: boolean }[] }>;
  fetchRecords(objectName: string, limit?: number): Promise<any[]>;
  upsertRecords(objectName: string, records: any[], key?: string): Promise<{ inserted: number; updated: number; errors: string[] }>;
  deleteRecords?(objectName: string, ids: string[]): Promise<void>;
  exportSettings?(): Promise<Record<string, any>>;
  importSettings?(settings: Record<string, any>): Promise<void>;
}

export async function getClient(provider: 'salesforce' | 'hubspot', useMock = true): Promise<ProviderClient> {
  if (useMock) return provider === 'salesforce' ? mockSalesforce() : mockHubspot();
  throw new Error('Real clients not wired in this snippet. Set USE_MOCK_PROVIDERS=true.');
}
