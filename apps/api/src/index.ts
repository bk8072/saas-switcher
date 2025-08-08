import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { getClient } from '@switcher/connectors';
import { autoMap } from '@switcher/mapping/src/autoMap';

const prisma = new PrismaClient();
const app = express();
app.use(cors());
app.use(express.json());

const USE_MOCK = process.env.USE_MOCK_PROVIDERS === 'true';

app.get('/health', (_: any, res: any) => res.json({ ok: true }));

app.post('/discover', async (req: any, res: any) => {
  const { provider, object } = req.body as { provider: 'salesforce' | 'hubspot'; object: string };
  const client = await getClient(provider, USE_MOCK);
  const schema = await client.describeObject(object);
  res.json(schema);
});

app.post('/automap', async (req: any, res: any) => {
  const { sourceProvider, targetProvider, sourceObject, targetObject } = req.body as any;
  const sClient = await getClient(sourceProvider, USE_MOCK);
  const tClient = await getClient(targetProvider, USE_MOCK);
  const s = await sClient.describeObject(sourceObject);
  const t = await tClient.describeObject(targetObject);
  const plan = autoMap(s, t);
  res.json(plan);
});

app.post('/jobs', async (req: any, res: any) => {
  const { source, target, plan, mode } = req.body;
  // plan is an object; store as JSON string for SQLite
  const job = await prisma.migrationJob.create({
    data: { source, target, mode, status: 'queued', plan: JSON.stringify(plan) }
  });
  runJob(job.id).catch(console.error);
  // send parsed plan back to UI
  res.json({ ...job, plan });
});

app.get('/jobs/:id', async (req: any, res: any) => {
  const job = await prisma.migrationJob.findUnique({ where: { id: req.params.id } });
  if (!job) return res.json(null);
  res.json({
    ...job,
    plan: JSON.parse(job.plan),
    report: job.report ? JSON.parse(job.report) : null
  });
});

app.post('/jobs/:id/rollback', async (req: any, res: any) => {
  await prisma.migrationJob.update({ where: { id: req.params.id }, data: { status: 'rolled-back' } });
  res.json({ ok: true });
});

app.listen(process.env.PORT || 4000, () => console.log('API on', process.env.PORT || 4000));

async function runJob(id: string) {
  await prisma.migrationJob.update({ where: { id }, data: { status: 'running' } });
  const job = await prisma.migrationJob.findUnique({ where: { id } });
  if (!job) return;

  const source = job.source as 'salesforce' | 'hubspot';
  const target = job.target as 'salesforce' | 'hubspot';
  const mode = job.mode as 'dry-run' | 'full';
  const plan = JSON.parse(job.plan) as any[];

  const s = await getClient(source, USE_MOCK);
  const t = await getClient(target, USE_MOCK);

  let inserted = 0, updated = 0; const errors: string[] = [];
  try {
    for (const p of plan) {
      const records = await s.fetchRecords(p.sourceObject, 1000);
      const remapped = records.map((r: any) => {
        const obj: any = {};
        for (const pair of p.pairs) obj[pair.targetField] = r[pair.sourceField];
        return obj;
      });
      if (mode === 'dry-run') continue;
      const result = await t.upsertRecords(p.targetObject, remapped, 'id');
      inserted += result.inserted; updated += result.updated; errors.push(...result.errors);
    }
    await prisma.migrationJob.update({
      where: { id },
      data: { status: 'succeeded', report: JSON.stringify({ inserted, updated, skipped: 0, errors }) }
    });
  } catch (e: any) {
    await prisma.migrationJob.update({
      where: { id },
      data: { status: 'failed', report: JSON.stringify({ inserted, updated, skipped: 0, errors: [String(e?.message || e)] }) }
    });
  }
}
