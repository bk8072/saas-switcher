export type Provider = 'salesforce' | 'hubspot';

export type ObjectSchema = {
  name: string;
  label?: string;
  fields: Array<{
    name: string;
    type: string;
    label?: string;
    required?: boolean;
  }>;
};

export type MappingPair = { sourceField: string; targetField: string; confidence: number };

export type MappingPlan = {
  sourceObject: string;
  targetObject: string;
  pairs: MappingPair[];
};

export type MigrationJob = {
  id: string;
  source: Provider;
  target: Provider;
  plan: MappingPlan[];
  mode: 'dry-run' | 'full';
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'rolled-back';
  report?: { inserted: number; updated: number; skipped: number; errors: string[] };
};
