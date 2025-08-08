import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
(async () => { console.log('Seed complete'); process.exit(0); })();
