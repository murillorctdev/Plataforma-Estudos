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
    const missing = Object.values(schema).map(s=>s.table).filter(t=>!rows.some(r=>r.tablename===t));
    if (missing.length) throw new Error('Aplique a migration (supabase/migrations) no banco. Tabelas ausentes: ' + missing.join(', '));
    console.log('Conexão com o banco OK; todas as 18 tabelas estão disponíveis.');
  } finally { await sql.end(); }
}
main().catch(error => {
  console.error(error.code ? `Falha de conexão/verificação (${error.code}). Confira a URI, a senha e a migration.` : error.message);
  process.exitCode = 1;
});
