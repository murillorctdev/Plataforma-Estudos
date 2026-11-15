/**
 * scripts/verificar-exercicios.ts
 *
 * Script permanente de auditoria e validação da base de exercícios.
 * Valida:
 *  1. Arquivos .ts em src/data/exercicios/ vs. registro em ALL_MODULOS_EXERCICIOS (index.ts)
 *  2. Correspondência exata de MODULE_NOME com CONTEUDOS_SEED (conteudos.ts)
 *  3. Módulo pai atribuído (Fundamentos, Álgebra, Funções, Geometria, etc.)
 *  4. Existência de todas as imagens referenciadas em public/
 *  5. Contagem de blocos e questões por módulo
 *
 * Como rodar:
 *   npm run verify:exercicios
 */

import fs from "fs";
import path from "path";
import { ALL_MODULOS_EXERCICIOS } from "../src/data/exercicios/index";
import { CONTEUDOS_SEED } from "../src/data/conteudos";
import { MODULES, exerciseBelongsToModule } from "../src/data/modules";

const ROOT_DIR = process.cwd();
const EXERCICIOS_DIR = path.join(ROOT_DIR, "src", "data", "exercicios");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");

console.log("\n=======================================================");
console.log(" 🔍 AUDITORIA DE EXERCÍCIOS — PLASMA");
console.log("=======================================================\n");

// 1. Listar arquivos .ts
const filesOnDisk = fs
  .readdirSync(EXERCICIOS_DIR)
  .filter((f) => f.endsWith(".ts") && f !== "types.ts" && f !== "index.ts");

console.log(`📁 Arquivos de conteúdo encontrados em disco: ${filesOnDisk.length}\n`);

let hasErrors = false;

// 2. Verificar arquivos vs. registro em index.ts
console.log("--- 1. VERIFICAÇÃO DE REGISTRO EM ALL_MODULOS_EXERCICIOS ---");
const registeredSlugs = Object.keys(ALL_MODULOS_EXERCICIOS);

for (const file of filesOnDisk) {
  const slug = file.replace(/\.ts$/, "");
  const isRegistered = registeredSlugs.includes(slug);
  if (!isRegistered) {
    console.error(` ❌ [NÃO REGISTRADO]: O arquivo '${file}' existe mas não está em ALL_MODULOS_EXERCICIOS (index.ts).`);
    hasErrors = true;
  } else {
    console.log(` ✅ '${file}' -> registrado como '${slug}'`);
  }
}

for (const slug of registeredSlugs) {
  const expectedFile = `${slug}.ts`;
  if (!filesOnDisk.includes(expectedFile)) {
    console.error(` ❌ [ARQUIVO FALTANDO]: O slug '${slug}' está em index.ts, mas o arquivo '${expectedFile}' não existe.`);
    hasErrors = true;
  }
}

// 3. Verificar correspondência com CONTEUDOS_SEED e módulo pai
console.log("\n--- 2. VÍNCULO COM CONTEUDOS_SEED & MÓDULO PAI ---");
const moduleStats: Record<string, { blocos: number; questoes: number; items: string[] }> = {};
for (const m of MODULES) {
  moduleStats[m.slug] = { blocos: 0, questoes: 0, items: [] };
}

for (const [slug, mod] of Object.entries(ALL_MODULOS_EXERCICIOS)) {
  const nome = mod.moduloNome;
  const seedEntry = CONTEUDOS_SEED.find((c) => c.nome.toLowerCase() === nome.toLowerCase());

  if (!seedEntry) {
    console.error(` ❌ [CONTEUDO NÃO ENCONTRADO]: MODULE_NOME "${nome}" (em ${slug}.ts) não possui entrada com nome idêntico em CONTEUDOS_SEED.`);
    hasErrors = true;
    continue;
  }

  // Descobre módulo pai
  const modPai = MODULES.find((m) =>
    exerciseBelongsToModule({ conteudo_id: nome, categoria: seedEntry.categoria }, m)
  );

  if (!modPai) {
    console.error(` ❌ [SEM MÓDULO PAI]: A categoria "${seedEntry.categoria}" do assunto "${nome}" não bateu com nenhum dos 6 módulos.`);
    hasErrors = true;
    continue;
  }

  const totalQuestoesAssunto = (mod.exercicios || []).reduce(
    (acc, ex) => acc + (ex.questoes?.length || 0),
    0
  );

  moduleStats[modPai.slug].blocos += (mod.exercicios || []).length;
  moduleStats[modPai.slug].questoes += totalQuestoesAssunto;
  moduleStats[modPai.slug].items.push(
    `"${nome}" (${mod.exercicios?.length || 0} bloco(s), ${totalQuestoesAssunto} questões)`
  );

  console.log(` ✅ Assunto "${nome}" -> Categoria: "${seedEntry.categoria}" -> Módulo: [${modPai.glyph} ${modPai.nome}]`);
}

// 4. Verificar Imagens Referenciadas
console.log("\n--- 3. VERIFICAÇÃO DE IMAGENS EM PUBLIC/ ---");
let totalImagens = 0;
let imagensFaltando = 0;

for (const file of filesOnDisk) {
  const content = fs.readFileSync(path.join(EXERCICIOS_DIR, file), "utf8");
  const regex = /imagem(?:Enunciado|Explicacao)?\s*:\s*["']([^"']+)["']/g;
  let match;

  while ((match = regex.exec(content)) !== null) {
    totalImagens++;
    const imgPath = match[1];
    const relPath = imgPath.startsWith("/") ? imgPath.slice(1) : imgPath;
    const fullPath = path.join(PUBLIC_DIR, relPath);

    if (!fs.existsSync(fullPath)) {
      console.error(` ❌ [IMAGEM AUSENTE]: Em '${file}' -> caminho '${imgPath}' não existe em public/`);
      imagensFaltando++;
      hasErrors = true;
    }
  }
}

if (imagensFaltando === 0) {
  console.log(` ✅ Todas as ${totalImagens} imagens referenciadas existem no disco.`);
} else {
  console.error(` ❌ Total de imagens ausentes: ${imagensFaltando} de ${totalImagens}`);
}

// 5. Resumo da Distribuição por Módulo
console.log("\n=======================================================");
console.log(" 📊 RESUMO DA DISTRIBUIÇÃO DOS 6 MÓDULOS");
console.log("=======================================================\n");

for (const m of MODULES) {
  const s = moduleStats[m.slug];
  console.log(`[${m.glyph}] ${m.nome.toUpperCase()} (/exercicios/${m.slug}):`);
  console.log(`    Total: ${s?.blocos || 0} bloco(s) | ${s?.questoes || 0} questões`);
  if (s && s.items.length > 0) {
    s.items.forEach((it) => console.log(`      • ${it}`));
  } else {
    console.log("      (Nenhum bloco cadastrado ainda)");
  }
  console.log("");
}

if (hasErrors) {
  console.error("❌ A auditoria encontrou inconsistências. Corrija os itens marcados acima antes do seed.\n");
  process.exit(1);
} else {
  console.log("🎉 TUDO PRONTO! Todos os arquivos, módulos, categorias e imagens estão 100% consistentes.\n");
}
