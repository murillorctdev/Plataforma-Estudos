/**
 * Cadastra no banco os módulos de demonstração de src/data/modulosDemo.ts
 * (10 por disciplina, 2 aulas cada), com os vídeos de modulosDemo.videos.json.
 * Os 2 primeiros módulos de cada disciplina são gratuitos. Idempotente:
 * pode rodar quantas vezes quiser.
 *
 * Rodar com: npm run seed:demo
 */
import { loadEnvConfig } from "@next/env";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
loadEnvConfig(process.cwd());

async function main() {
  const { connectDB, closeDB } = await import("../src/lib/database");
  const { ConteudoModel, AulaModel } = await import("../src/lib/models");
  const { MODULOS_DEMO } = await import("../src/data/modulosDemo");
  const arq = path.join(process.cwd(), "src/data/modulosDemo.videos.json");
  const videos: Record<string, { url: string; duracao: string }> = existsSync(arq) ? JSON.parse(readFileSync(arq, "utf8")) : {};
  const arqPadrao = path.join(process.cwd(), "src/data/modulosDemo.padrao.json");
  const padrao: Record<string, { url: string; duracao: string }> = existsSync(arqPadrao) ? JSON.parse(readFileSync(arqPadrao, "utf8")) : {};
  await connectDB();

  let modulos = 0, aulas = 0, semVideo = 0;
  for (const d of MODULOS_DEMO) {
    for (const [idx, mod] of d.modulos.entries()) {
      const categoria = mod.categoria || d.categoria;
      const gratuito = idx < 2;
      const dadosModulo = {
        tipoAcesso: gratuito ? "free" : "premium",
        descricao: mod.descricao,
        icone: d.icone,
        ordem: idx + 1,
        totalAulas: 2,
        aulasGratuitas: gratuito ? 2 : 1,
      };
      let conteudo = await ConteudoModel.findOne({ categoria, nome: mod.nome });
      if (conteudo) {
        Object.assign(conteudo, dadosModulo);
        await conteudo.save();
      } else {
        conteudo = await ConteudoModel.create({ categoria, nome: mod.nome, ...dadosModulo });
      }
      modulos++;

      for (const [i, aula] of mod.aulas.entries()) {
        const ordem = i + 1;
        // Sem vídeo do tema, usa o vídeo geral da matéria.
        const v = videos[`${categoria}|${mod.nome}|${ordem}`] || padrao[d.slug];
        if (!v) semVideo++;
        const campos = {
          titulo: aula.titulo,
          tipo: gratuito || ordem === 1 ? "free" : "premium",
          ...(v ? { video_url: v.url, duracao: v.duracao } : {}),
        };
        const existente = await AulaModel.findOne({ conteudo_id: conteudo._id, ordem });
        if (existente) {
          Object.assign(existente, campos);
          await existente.save();
        } else {
          await AulaModel.create({ conteudo_id: conteudo._id, ordem, descricao: "", video_url: "", duracao: "0:00", ...campos });
        }
        aulas++;
      }
    }
  }
  console.log(`Módulos: ${modulos}. Aulas: ${aulas}. Sem vídeo: ${semVideo}.`);
  await closeDB();
  process.exit(0);
}

main().catch((err) => { console.error("Erro no seed dos módulos demo:", err); process.exit(1); });
