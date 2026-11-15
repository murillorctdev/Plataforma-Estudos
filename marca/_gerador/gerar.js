// Gera os arquivos da marca Plasma (símbolo "Do zero").
const fs = require("fs");
const path = require("path");
const opentype = require("opentype.js");
const sharp = require("C:/Users/muril/OneDrive/Documentos/plataforma-math/node_modules/sharp");

const SAIDA = "C:/Users/muril/OneDrive/Documentos/plataforma-math/marca";
const fonte = (arq) => {
  const b = fs.readFileSync(path.join(__dirname, "node_modules/@fontsource", arq));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const GROTESK = fonte("space-grotesk/files/space-grotesk-latin-700-normal.woff");
const INTER500 = fonte("inter/files/inter-latin-500-normal.woff");
const INTER600 = fonte("inter/files/inter-latin-600-normal.woff");

const COR = { ouro: "#C9A227", ouroEscuro: "#B08A10", tinta: "#10121A", papel: "#FAFAF7", creme: "#F3F1EA", branco: "#FFFFFF" };
const PALETAS = {
  escuro: { mark: COR.ouro, mark2: COR.creme },
  claro: { mark: COR.ouroEscuro, mark2: COR.tinta },
  preto: { mark: COR.tinta, mark2: COR.tinta },
  branco: { mark: COR.branco, mark2: COR.branco },
  dourado: { mark: COR.tinta, mark2: COR.tinta },
};

// Barra do ∅ + ponta da seta. A mesma forma, mais grossa, abre o respiro no círculo.
const SETA = "M16 84 L86 14 M72 14 H86 V28";
let seq = 0;
/** Símbolo ∅ com a barra virando seta. Caixa 100×100; o corte no círculo é máscara (fundo transparente). */
function simbolo(x, y, tam, { mark, mark2 }, extra = "") {
  const id = `corte${++seq}`;
  const s = tam / 100;
  return `<g transform="translate(${r(x)} ${r(y)}) scale(${r(s, 4)})"${extra}>
  <mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><path d="${SETA}" fill="none" stroke="#000" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/></mask>
  <circle cx="50" cy="50" r="31" fill="none" stroke="${mark}" stroke-width="9.5" mask="url(#${id})"/>
  <path d="${SETA}" fill="none" stroke="${mark2}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/>
</g>`;
}
const r = (n, c = 2) => Number(n.toFixed(c));

/** Texto convertido em contorno (não depende de fonte instalada). */
function texto(font, str, size, x, y, { tracking = 0, cor = "#000" } = {}) {
  const esc = size / font.unitsPerEm;
  const glifos = font.stringToGlyphs(str);
  let cx = x, d = "";
  glifos.forEach((g, i) => {
    d += g.getPath(cx, y, size).toPathData(2);
    cx += g.advanceWidth * esc;
    if (i < glifos.length - 1) cx += font.getKerningValue(g, glifos[i + 1]) * esc + tracking * size;
  });
  return { svg: `<path d="${d}" fill="${cor}"/>`, largura: cx - x };
}
const largura = (font, str, size, tracking = 0) => texto(font, str, size, 0, 0, { tracking }).largura;

/** Marca horizontal: símbolo + "Plasma". Retorna o SVG e a largura. em = tamanho da palavra. */
function marca(x, yCentro, em, pal) {
  const tamSimb = em * 1.25;
  const gap = em * 0.32;
  const xH = (GROTESK.tables.os2.sxHeight / GROTESK.unitsPerEm) * em;
  const base = yCentro + xH / 2; // centro da altura-x alinhado ao centro do símbolo
  const t = texto(GROTESK, "Plasma", em, x + tamSimb + gap, base, { tracking: -0.04, cor: pal.mark2 });
  return { svg: simbolo(x, yCentro - tamSimb / 2, tamSimb, pal) + t.svg, largura: tamSimb + gap + t.largura };
}

const doc = (w, h, corpo, fundo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${fundo ? `<rect width="${w}" height="${h}" fill="${fundo}"/>` : ""}${corpo}</svg>\n`;

const grade = (w, h, passo) => `<defs><pattern id="grade" width="${passo}" height="${passo}" patternUnits="userSpaceOnUse"><path d="M ${passo} 0 L 0 0 0 ${passo}" fill="none" stroke="${COR.ouro}" stroke-opacity=".08" stroke-width="1.5"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#grade)"/>`;

async function salvar(rel, conteudo) {
  const arq = path.join(SAIDA, rel);
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  if (rel.endsWith(".png")) await sharp(Buffer.from(conteudo)).png({ compressionLevel: 9 }).toFile(arq);
  else fs.writeFileSync(arq, conteudo);
  console.log("ok", rel);
}

(async () => {
  // ── Vetores (SVG) ──
  for (const [nome, pal] of Object.entries({ "": PALETAS.escuro, "-fundo-claro": PALETAS.claro, "-preto": PALETAS.preto, "-branco": PALETAS.branco })) {
    seq = 0;
    await salvar(`svg/plasma-simbolo${nome}.svg`, doc(100, 100, simbolo(0, 0, 100, pal)));
    seq = 0;
    const em = 100, alt = em * 1.25;
    const m = marca(0, alt / 2, em, pal);
    await salvar(`svg/plasma-marca${nome}.svg`, doc(Math.ceil(m.largura), Math.ceil(alt), m.svg));
  }

  // ── Ícones do site (já aplicados em src/app/icon.svg e src/app/apple-icon.png) ──
  const icone = (tam, raio) => doc(tam, tam, `<rect width="${tam}" height="${tam}" rx="${tam * raio}" fill="${COR.tinta}"/>` + simbolo(tam * 0.1, tam * 0.1, tam * 0.8, PALETAS.escuro));
  seq = 0; await salvar("site/favicon.svg", icone(32, 0.22));
  for (const t of [32, 192, 512]) { seq = 0; await salvar(`site/icon-${t}.png`, icone(t, 0.22)); }
  seq = 0; await salvar("site/apple-touch-icon-180.png", doc(180, 180, simbolo(27, 27, 126, PALETAS.escuro), COR.tinta));

  // ── Redes sociais ──
  seq = 0; await salvar("redes/perfil-dourado-1080.png", doc(1080, 1080, simbolo(240, 240, 600, PALETAS.dourado), COR.ouro));
  seq = 0; await salvar("redes/perfil-escuro-1080.png", doc(1080, 1080, simbolo(240, 240, 600, PALETAS.escuro), COR.tinta));

  // Capa 1500×500 (X / LinkedIn)
  {
    seq = 0;
    const m = marca(90, 190, 108, PALETAS.escuro);
    const slogan = texto(INTER500, "Matemática do zero à aprovação.", 42, 92, 330, { cor: COR.creme });
    const provas = texto(INTER600, "ENEM · FUVEST · UNICAMP · UNESP · UFPR", 24, 94, 398, { tracking: 0.12, cor: COR.ouro });
    const corpo = grade(1500, 500, 30) + simbolo(1010, -40, 580, PALETAS.escuro, ` opacity=".9"`) + m.svg + slogan.svg + provas.svg;
    await salvar("redes/capa-1500x500.png", doc(1500, 500, corpo, COR.tinta));
  }

  // Capa YouTube 2560×1440 (conteúdo dentro da área segura central 1546×423)
  {
    seq = 0;
    const m = marca(560, 640, 120, PALETAS.escuro);
    const slogan = texto(INTER500, "Matemática do zero à aprovação.", 46, 562, 790, { cor: COR.creme });
    const provas = texto(INTER600, "ENEM · FUVEST · UNICAMP · UNESP · UFPR", 26, 564, 862, { tracking: 0.12, cor: COR.ouro });
    const corpo = grade(2560, 1440, 36) + simbolo(1560, 330, 780, PALETAS.escuro, ` opacity=".9"`) + m.svg + slogan.svg + provas.svg;
    await salvar("redes/capa-youtube-2560x1440.png", doc(2560, 1440, corpo, COR.tinta));
  }

  // Post 1080×1080: questão do dia (exemplo de modelo)
  {
    seq = 0;
    const P = 84;
    const linha = (runs, y, size) => {
      let x = P, out = "";
      runs.forEach(([s, cor]) => { const t = texto(GROTESK, s, size, x, y, { tracking: -0.02, cor }); out += t.svg; x += t.largura; });
      return out;
    };
    const rot = texto(INTER600, "QUESTÃO DO DIA · FUNÇÕES", 26, P, 150, { tracking: 0.1, cor: COR.ouro });
    const q = linha([["Se ", COR.creme], ["f(x) = 2x + 3", COR.ouro], [",", COR.creme]], 290, 78)
      + linha([["quanto vale ", COR.creme], ["f(f(1))", COR.ouro], ["?", COR.creme]], 385, 78);
    const opcoes = ["a) 8", "b) 10", "c) 13", "d) 16"];
    const wOp = (1080 - 2 * P - 3 * 22) / 4;
    const ops = opcoes.map((o, i) => {
      const x = P + i * (wOp + 22);
      const t = texto(INTER500, o, 34, 0, 0);
      return `<rect x="${r(x)}" y="700" width="${r(wOp)}" height="96" rx="18" fill="none" stroke="${COR.creme}" stroke-opacity=".2" stroke-width="2"/>`
        + texto(INTER500, o, 34, x + (wOp - t.largura) / 2, 760, { cor: COR.creme }).svg;
    }).join("");
    const m = marca(P, 968, 44, PALETAS.escuro);
    const resp = "resposta nos comentários";
    const tr = texto(INTER500, resp, 26, 1080 - P - largura(INTER500, resp, 26), 977, { cor: "rgba(243,241,234,.6)" });
    await salvar("redes/post-questao-1080.png", doc(1080, 1080, rot.svg + q + ops + m.svg + tr.svg, COR.tinta));
  }
})().catch((e) => { console.error(e); process.exit(1); });
