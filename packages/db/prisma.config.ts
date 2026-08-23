import path from 'node:path';
import { defineConfig } from 'prisma/config';

const dbUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? 'postgresql://campus:campus_dev@localhost:5432/campus_commons';

export default defineConfig({
  earlyAccess: true,
  schema: path.join(__dirname, 'prisma', 'schema.prisma'),
  datasource: {
    url: dbUrl,
  },
  migrate: {
    url: dbUrl,
  },
});
