/**
 * Seed/migração da grade curricular de 18 módulos (data/curriculo.ts).
 *
 * 1. Renomeia (categoria/nome) os Conteudo docs existentes que já
 *    correspondem a um submódulo da nova grade, preservando o _id.
 * 2. Faz upsert de cada submódulo (Conteudo) e cada aula (Aula) definidos
 *    em data/curriculo.ts. Nunca sobrescreve video_url/duracao/descricao de
 *    uma aula já existente (só define esses campos na criação).
 * 3. Reporta (sem apagar) quaisquer Conteudo docs que sobraram no banco e
 *    não correspondem a nenhum (categoria, nome) da nova grade.
 *
 * Rodar com: npm run seed:curriculo
 */
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

// Renomeações explícitas — preserva o _id do documento existente.
// Formato: [oldCategoria, oldNome, newCategoria, newNome]
const RENAMES: Array<[string, string, string, string]> = [
  ["Geometria", "Coordenadas Cartesianas no Plano", "Geometria Analítica", "Coordenadas Cartesianas no Plano"],
  ["Álgebra", "Sistemas Lineares", "Sistemas Lineares", "Sistemas Lineares"],
  ["Álgebra", "Polinômios", "Polinômios e Equações", "Polinômios"],
  ["Funções", "Função Logarítmica", "Função Exponencial e Logarítmica", "Função Logarítmica"],
  ["Funções", "Função Quadrática", "Funções Elementares", "Função Quadrática"],
  ["Funções", "Função Exponencial", "Função Exponencial e Logarítmica", "Função Exponencial"],
  ["Fundamentos", "Teoria dos Conjuntos", "Conjuntos e Números", "Conjuntos"],
  ["Funções", "Função Constante e Função Afim", "Funções Elementares", "Função Constante e Afim"],
  ["Funções", "Funções Circulares", "Trigonometria", "Funções Circulares"],
  ["Funções", "Razões Trigonométricas na Circunferência", "Trigonometria", "Razões Trigonométricas na Circunferência"],
];

async function main() {
  const { connectDB } = await import("../src/lib/database");
  const { ConteudoModel, AulaModel } = await import("../src/lib/models");
  const { CURRICULO } = await import("../src/data/curriculo");
  await connectDB();

  console.log("=== 1. Renomeando conteúdos existentes para a nova grade ===");
  let renamedCount = 0;
  for (const [oldCategoria, oldNome, newCategoria, newNome] of RENAMES) {
    const doc = await ConteudoModel.findOne({ categoria: oldCategoria, nome: oldNome });
    if (!doc) {
      console.log(`  (não encontrado, ignorando) [${oldCategoria}] "${oldNome}"`);
      continue;
    }
    doc.categoria = newCategoria;
    doc.nome = newNome;
    await doc.save();
    renamedCount++;
    console.log(`  [${oldCategoria}] "${oldNome}" -> [${newCategoria}] "${newNome}" (_id=${doc._id})`);
  }

  console.log("\n=== 2. Upsert dos módulos/submódulos/aulas do currículo ===");
  let submodulosCriados = 0;
  let submodulosAtualizados = 0;
  let aulasCriadas = 0;
  let aulasAtualizadas = 0;
  const paresValidos = new Set<string>();

  for (const modulo of CURRICULO) {
    for (const [subIndex, sub] of modulo.submodulos.entries()) {
      paresValidos.add(`${modulo.nome}|||${sub.nome}`);

      let conteudo = await ConteudoModel.findOne({ categoria: modulo.nome, nome: sub.nome });
      const isNew = !conteudo;
      if (!conteudo) {
        conteudo = new (ConteudoModel as any)({ categoria: modulo.nome, nome: sub.nome });
      }
      conteudo.tipoAcesso = modulo.tipoAcesso;
      conteudo.descricao = sub.descricao || modulo.descricao;
      conteudo.icone = modulo.glyph;
      conteudo.ordem = subIndex + 1;
      conteudo.totalAulas = sub.aulas.length;
      conteudo.aulasGratuitas = modulo.tipoAcesso === "free" ? sub.aulas.length : (conteudo.aulasGratuitas ?? 2);
      await conteudo.save();
      if (isNew) submodulosCriados++; else submodulosAtualizados++;

      for (const [aulaIndex, titulo] of sub.aulas.entries()) {
        const ordem = aulaIndex + 1;
        const existente = await AulaModel.findOne({ conteudo_id: conteudo._id, ordem });
        if (existente) {
          existente.titulo = titulo;
          existente.tipo = modulo.tipoAcesso === "free" ? "free" : "premium";
          await existente.save();
          aulasAtualizadas++;
        } else {
          await AulaModel.create({
            titulo,
            conteudo_id: conteudo._id,
            ordem,
            tipo: modulo.tipoAcesso === "free" ? "free" : "premium",
            descricao: "",
            video_url: "",
            duracao: "0:00",
          });
          aulasCriadas++;
        }
      }

      // Remove aulas excedentes (sobrando de uma estrutura anterior maior)
      const removidas = await AulaModel.deleteMany({
        conteudo_id: conteudo._id,
        ordem: { $gt: sub.aulas.length },
      });
      if (removidas.deletedCount) {
        console.log(`  (limpeza) removidas ${removidas.deletedCount} aula(s) excedente(s) de "${sub.nome}"`);
      }
    }
  }

  console.log(
    `\nSubmódulos: ${submodulosCriados} criados, ${submodulosAtualizados} atualizados.` +
      `\nAulas: ${aulasCriadas} criadas, ${aulasAtualizadas} atualizadas.`
  );

  console.log("\n=== 3. Verificando órfãos (conteúdos que não pertencem à nova grade) ===");
  const todos = await ConteudoModel.find({}).lean();
  const orfaos = (todos as any[]).filter((c) => !paresValidos.has(`${c.categoria}|||${c.nome}`));

  if (orfaos.length === 0) {
    console.log("  Nenhum órfão encontrado — todos os conteúdos do banco pertencem à nova grade.");
  } else {
    console.log(`  ${orfaos.length} órfão(s) encontrado(s) (NÃO apagados automaticamente):`);
    for (const o of orfaos) {
      const aulasCount = await AulaModel.countDocuments({ conteudo_id: o._id });
      console.log(`    - [${o.categoria}] "${o.nome}" | _id=${o._id} | aulas vinculadas=${aulasCount}`);
    }
  }

  console.log(`\nTotal de conteúdos no banco agora: ${todos.length}`);
  console.log(`Total de módulos no currículo: ${CURRICULO.length}`);
  console.log(`Total de submódulos no currículo: ${CURRICULO.reduce((s, m) => s + m.submodulos.length, 0)}`);
  console.log(`Total de aulas no currículo: ${CURRICULO.reduce((s, m) => s + m.submodulos.reduce((s2, sub) => s2 + sub.aulas.length, 0), 0)}`);

  process.exit(0);
}

main().catch((err) => {
  console.error("Erro no seed do currículo:", err);
  process.exit(1);
});
