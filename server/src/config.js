import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// .env lives at the repo root, shared by server/, demo/ and scripts/
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envPath = path.join(repoRoot, '.env');
const fileEnv = fs.existsSync(envPath) ? dotenv.parse(fs.readFileSync(envPath)) : {};

// Repo .env wins over shell env for Algolia credentials: the dev shell exports
// a global ALGOLIA_API_KEY/APP_ID (used by monorepo tooling) that is scoped to
// other indices and would silently break every request here.
const env = (name) => fileEnv[name] ?? process.env[name];

function required(name) {
  const value = env(name);
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const config = {
  // PORT is the exception: CLI override (PORT=3001 npm start) must keep working
  port: Number(process.env.PORT || fileEnv.PORT || 3000),
  algolia: {
    appId: required('ALGOLIA_APP_ID'),
    apiKey: required('ALGOLIA_API_KEY'),
    // The API key is restricted to this index only
    index: env('ALGOLIA_INDEX') || 'substitute-products',
  },
  defaultStoreId: env('DEFAULT_STORE_ID') || '9',
};
