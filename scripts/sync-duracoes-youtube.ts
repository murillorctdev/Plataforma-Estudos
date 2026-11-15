/**
 * Sincroniza o campo `duracao` de todas as Aulas com a duração real do
 * vídeo do YouTube em `video_url` — pra alinhar o banco com o que o
 * endpoint de admin (src/app/api/admin/aulas/route.ts) já faz
 * automaticamente a partir de agora em toda criação/edição de aula.
 *
 * Útil para: backfill de aulas que já existiam antes dessa automação, ou
 * para revalidar em massa depois de uma importação em lote que não passou
 * pela API do admin (ex.: um script de seed).
 *
 * Otimização: como várias aulas costumam compartilhar o mesmo video_url
 * (ex.: o vídeo de demonstração usado em todas as aulas antes de cada uma
 * ganhar seu vídeo real), a duração de cada video_url único é buscada uma
 * única vez e aplicada a todas as aulas que o usam — evita centenas de
 * requisições repetidas ao YouTube pro mesmo vídeo.
 *
 * Rodar com: npm run sync:duracoes
 */
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

async function main() {
  const { connectDB } = await import("../src/lib/database");
  const { AulaModel } = await import("../src/lib/models");
  const { resolveDuracaoFromVideoUrl } = await import("../src/lib/youtube");
  await connectDB();

  const aulas = await AulaModel.find({ video_url: { $nin: ["", null] } })
    .select("_id video_url duracao")
    .lean();

  console.log(`Aulas com vídeo: ${aulas.length}`);

  const urlsUnicas = [...new Set((aulas as any[]).map((a) => a.video_url))];
  console.log(`URLs de vídeo distintas: ${urlsUnicas.length}`);

  const duracaoPorUrl = new Map<string, string | null>();
  for (const url of urlsUnicas) {
    const duracao = await resolveDuracaoFromVideoUrl(url);
    duracaoPorUrl.set(url, duracao);
    console.log(`  ${url} -> ${duracao ?? "FALHOU (mantendo valor atual)"}`);
  }

  let atualizadas = 0;
  let inalteradas = 0;
  let falhas = 0;

  for (const aula of aulas as any[]) {
    const novaDuracao = duracaoPorUrl.get(aula.video_url);
    if (!novaDuracao) {
      falhas++;
      continue;
    }
    if (novaDuracao === aula.duracao) {
      inalteradas++;
      continue;
    }
    await AulaModel.updateOne({ _id: aula._id }, { $set: { duracao: novaDuracao } });
    atualizadas++;
  }

  console.log(`\nAtualizadas: ${atualizadas}`);
  console.log(`Já corretas: ${inalteradas}`);
  console.log(`Falhas (URL não resolvida): ${falhas}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Erro ao sincronizar durações:", err);
  process.exit(1);
});
