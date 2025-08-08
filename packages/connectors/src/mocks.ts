import type { ProviderClient } from './index';

function fakeDelay(ms = 200) { return new Promise(r => setTimeout(r, ms)); }

const contactSchema = {
  name: 'Contact',
  label: 'Contact',
  fields: [
    { name: 'id', type: 'id', required: true },
    { name: 'FirstName', type: 'string' },
    { name: 'LastName', type: 'string', required: true },
    { name: 'Email', type: 'email' },
    { name: 'Phone', type: 'phone' },
    { name: 'CreatedDate', type: 'date' },
  ],
};

const accountSchema = {
  name: 'Account',
  label: 'Account',
  fields: [
    { name: 'id', type: 'id', required: true },
    { name: 'Name', type: 'string', required: true },
    { name: 'Industry', type: 'string' },
  ],
};

const SAMPLE_CONTACTS = [
  { id: 'sf-1', FirstName: 'Ada', LastName: 'Lovelace', Email: 'ada@example.com', Phone: '123', CreatedDate: '2024-01-01' },
  { id: 'sf-2', FirstName: 'Alan', LastName: 'Turing', Email: 'alan@example.com', Phone: '456', CreatedDate: '2024-01-02' },
];

export function mockSalesforce(): ProviderClient {
  return {
    async listObjects() { await fakeDelay(); return ['Contact', 'Account']; },
    async describeObject(objectName) { await fakeDelay(); return objectName === 'Contact' ? contactSchema : accountSchema; },
    async fetchRecords(objectName) { await fakeDelay(); return objectName === 'Contact' ? SAMPLE_CONTACTS : []; },
    async upsertRecords() { await fakeDelay(); return { inserted: 2, updated: 0, errors: [] }; },
  };
}

export function mockHubspot(): ProviderClient {
  return {
    async listObjects() { await fakeDelay(); return ['Contact', 'Company']; },
    async describeObject(objectName) { await fakeDelay(); return objectName === 'Contact' ? { ...contactSchema, fields: contactSchema.fields.map(f => ({ ...f, name: f.name.toLowerCase() })) } : { ...accountSchema, name: 'Company', label: 'Company' }; },
    async fetchRecords() { await fakeDelay(); return []; },
    async upsertRecords() { await fakeDelay(); return { inserted: 2, updated: 0, errors: [] }; },
  };
}
