import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const generationOnlyDatabaseUrl =
  'postgresql://collab:collab@127.0.0.1:5432/collab_reporting?schema=public';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Generation does not connect. Migration invocations must still provide
    // their target DATABASE_URL explicitly instead of relying on this loopback default.
    url: process.env['DATABASE_URL'] ?? generationOnlyDatabaseUrl,
  },
});
