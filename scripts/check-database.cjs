const { loadEnvConfig } = require('@next/env');
const postgresModule = require('postgres');
const postgres = postgresModule.default ?? postgresModule;
const schema = require('../src/lib/db/schema.json');
loadEnvConfig(process.cwd());

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL em .env.local usando Supabase > Connect > Transaction pooler.');
  const sql = postgres(process.env.DATABASE_URL, {ssl:'require', prepare:false, max:1, connect_timeout:10});
  try {
    const rows = await sql`select tablename from pg_tables where schemaname = 'app_private'`;
    const expected = [...Object.values(schema).map(s=>s.table), 'asaas_webhook_events'];
    const missing = expected.filter(t=>!rows.some(r=>r.tablename===t));
    if (missing.length) throw new Error('Aplique a migration no SQL Editor do Supabase. Tabelas ausentes: ' + missing.join(', '));
    const columns = await sql`select column_name from information_schema.columns
      where table_schema = 'app_private' and table_name = 'payments' and column_name = 'accessExpiresAt'`;
    if (!columns.length) throw new Error('Aplique a migration 202611150001_payment_idempotency.sql antes do deploy.');
    console.log(`Conexão Supabase OK; todas as ${expected.length} tabelas e a atualização de pagamentos estão disponíveis.`);
  } finally { await sql.end(); }
}
main().catch(error => {
  console.error(error.code ? `Falha de conexão/verificação (${error.code}). Confira a URI, a senha e a migration.` : error.message);
  process.exitCode = 1;
});
