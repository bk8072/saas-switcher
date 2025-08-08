import { useEffect, useMemo, useState } from 'react';

type Field = { name: string; type: string; label?: string; required?: boolean };
type Schema = { name: string; label?: string; fields: Field[] };
type Pair = { sourceField: string; targetField: string; confidence: number };
type Plan = { sourceObject: string; targetObject: string; pairs: Pair[] };

const API = (path: string, init?: RequestInit) =>
  fetch(`http://localhost:4000${path}`, { headers: { 'content-type': 'application/json' }, ...init }).then(r => r.json());

export default function App() {
  const [sourceObj, setSourceObj] = useState('Contact');
  const [targetObj, setTargetObj] = useState('Contact');
  const [sourceSchema, setSourceSchema] = useState<Schema | null>(null);
  const [targetSchema, setTargetSchema] = useState<Schema | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [job, setJob] = useState<any>(null);

  useEffect(() => { (async () => {
    const s = await API('/discover', { method: 'POST', body: JSON.stringify({ provider: 'salesforce', object: sourceObj }) });
    const t = await API('/discover', { method: 'POST', body: JSON.stringify({ provider: 'hubspot', object: targetObj }) });
    setSourceSchema(s); setTargetSchema(t);
  })(); }, [sourceObj, targetObj]);

  async function automap() {
    const p = await API('/automap', { method: 'POST', body: JSON.stringify({ sourceProvider: 'salesforce', targetProvider: 'hubspot', sourceObject: sourceObj, targetObject: targetObj }) });
    setPlan(p);
  }

  async function run(mode: 'dry-run'|'full') {
    if (!plan) return;
    const j = await API('/jobs', { method: 'POST', body: JSON.stringify({ source: 'salesforce', target: 'hubspot', plan: [plan], mode }) });
    setJob(j);
    poll(j.id);
  }

  async function poll(id: string) {
    const i = setInterval(async () => {
      const j = await API(`/jobs/${id}`);
      setJob(j);
      if (['succeeded','failed','rolled-back'].includes(j.status)) clearInterval(i);
    }, 750);
  }

  async function rollback() { if (job?.id) await API(`/jobs/${job.id}/rollback`, { method: 'POST' }); }

  const pairs = plan?.pairs || [];
  const confidenceAvg = useMemo(() => pairs.length ? (pairs.reduce((a, p) => a + p.confidence, 0) / pairs.length).toFixed(2) : '0', [pairs]);

  return (
    <div className="mx-auto max-w-5xl p-6 space-y-6">
      <h1 className="text-2xl font-bold">SaaS Switcher – CRM Migration</h1>
      <p className="text-sm opacity-80">Salesforce → HubSpot • Auto‑map • Dry run • Full migrate • Rollback</p>

      <section className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="font-semibold mb-2">Source: Salesforce</h2>
          <select className="border p-2 rounded" value={sourceObj} onChange={e => setSourceObj(e.target.value)}>
            <option>Contact</option>
            <option>Account</option>
          </select>
          <SchemaView schema={sourceSchema} />
        </div>
        <div>
          <h2 className="font-semibold mb-2">Target: HubSpot</h2>
          <select className="border p-2 rounded" value={targetObj} onChange={e => setTargetObj(e.target.value)}>
            <option>Contact</option>
            <option>Company</option>
          </select>
          <SchemaView schema={targetSchema} />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button className="px-3 py-2 rounded bg-black text-white" onClick={automap}>Auto‑map fields</button>
        {plan && <span className="text-sm">Avg confidence: <b>{confidenceAvg}</b></span>}
      </div>

      {plan && (
        <section className="border rounded p-3">
          <h3 className="font-semibold mb-2">Mapping ({plan.sourceObject} → {plan.targetObject})</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-1">Source Field</th>
                <th className="py-1">→</th>
                <th className="py-1">Target Field</th>
                <th className="py-1">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((p, i) => (
                <tr key={i} className="border-b">
                  <td className="py-1">{p.sourceField}</td>
                  <td className="py-1">→</td>
                  <td className="py-1">
                    <select className="border rounded p-1"
                      value={p.targetField}
                      onChange={e => setPlan(pl => pl && ({ ...pl, pairs: pl.pairs.map((pp, idx) => idx===i ? { ...pp, targetField: e.target.value } : pp) }))}>
                      {targetSchema?.fields.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
                    </select>
                  </td>
                  <td className="py-1">{p.confidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <div className="flex gap-3">
        <button className="px-3 py-2 rounded border" onClick={() => run('dry-run')} disabled={!plan}>Run Dry‑Run</button>
        <button className="px-3 py-2 rounded bg-green-600 text-white" onClick={() => run('full')} disabled={!plan}>Run Full Migration</button>
        <button className="px-3 py-2 rounded border" onClick={rollback} disabled={!job?.id}>Rollback</button>
      </div>

      {job && (
        <section className="border rounded p-3">
          <h3 className="font-semibold">Job Status</h3>
          <pre className="text-xs bg-gray-50 p-3 rounded overflow-auto">{JSON.stringify(job, null, 2)}</pre>
        </section>
      )}
    </div>
  );
}

function SchemaView({ schema }: { schema: Schema | null }) {
  if (!schema) return <div className="text-sm opacity-60">Loading…</div>;
  return (
    <div className="mt-2 border rounded p-2">
      <div className="text-sm font-medium mb-1">{schema.label || schema.name}</div>
      <ul className="text-xs grid grid-cols-2 gap-1">
        {schema.fields.map(f => (
          <li key={f.name} className="flex items-center justify-between border rounded p-1">
            <span>{f.name}</span>
            <span className="opacity-60">{f.type}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
