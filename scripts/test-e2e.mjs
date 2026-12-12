import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { localDatabase, localSupabase, localUrl } from './local-guards.mjs';

const connectionString = localDatabase();
localSupabase();
localUrl(process.env.LIBRARYHUB_TEST_APP_URL, { label: 'LIBRARYHUB_TEST_APP_URL', ports: [3000, 3100] });
const tag = randomUUID().slice(0, 8).toUpperCase();
const result = spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], {
  env: { ...process.env, LIBRARYHUB_E2E_TAG: tag },
  stdio: 'inherit',
});
const pool = new pg.Pool({ connectionString });
const code = 'UI-' + tag;
try {
  await pool.query('delete from public.loans where book_id in (select id from public.books where accession_code = $1 or accession_code = $2)', [code, code + '-UNUSED']);
  await pool.query('delete from public.books where accession_code = $1 or accession_code = $2', [code, code + '-UNUSED']);
  await pool.query('delete from public.borrowers where member_code = $1', [code]);
} finally {
  await pool.end();
}
process.exitCode = result.status ?? 1;
