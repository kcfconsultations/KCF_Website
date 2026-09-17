import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';
export default defineConfig({dialect:'postgresql',schema:'./packages/db/src/schema.ts',out:'./packages/db/migrations',dbCredentials:{url:process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL || 'postgresql://kcf:local-development-only@localhost:5432/kcf'}});
