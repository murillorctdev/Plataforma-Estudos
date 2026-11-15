import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { connectDB, ConteudoModel } = await import("../src/lib/models").then(async (models) => ({
    ...models,
    connectDB: (await import("../src/lib/database")).connectDB,
  }));

  await connectDB();

  const { query } = await import("../src/lib/database");
  const rows = await query(`UPDATE app_private.conteudos SET "tipoAcesso" =
    CASE WHEN nome = 'Fundamentos' OR categoria = 'Fundamentos' THEN 'free' ELSE 'premium' END,
    "updatedAt" = now() RETURNING "_id"`);

  const free = await ConteudoModel.countDocuments({ tipoAcesso: "free" });
  const premium = await ConteudoModel.countDocuments({ tipoAcesso: "premium" });
  console.log({ modified: rows.length, free, premium });
}

main()
  .catch((error) => {
    console.error("Falha na migration de acesso dos módulos:", error);
    process.exitCode = 1;
  }).finally(async () => { await (await import("../src/lib/database")).closeDB(); });
