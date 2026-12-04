/**
 * Busca no YouTube um vídeo público e incorporável para cada aula de
 * src/data/modulosDemo.ts e grava em src/data/modulosDemo.videos.json.
 * Chave: `${categoria}|${modulo}|${ordem}`. Aulas que já têm vídeo no JSON
 * são puladas: para trocar um vídeo, apague a entrada e rode de novo.
 *
 * Rodar com: npm run demo:videos
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { MODULOS_DEMO } from "../src/data/modulosDemo";

type Video = { url: string; titulo: string; canal: string; duracao: string };
const ARQ = path.join(process.cwd(), "src/data/modulosDemo.videos.json");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
// curl em vez de fetch: no Windows o fetch do Node falhava com frequência nessas requisições.
function curl(url: string, extra: string[] = []): string {
  for (let i = 1; ; i++) {
    try { return execFileSync("curl", ["-s", "-m", "20", "-A", UA, "-H", "Accept-Language: pt-BR,pt;q=0.9", ...extra, url], { maxBuffer: 1e8 }).toString(); }
    catch (e) { if (i >= 3) throw e; }
  }
}
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

function segundos(d: string): number {
  return d.split(":").map(Number).reduce((t, n) => t * 60 + n, 0);
}

function coletar(no: any, saida: any[]) {
  if (!no || typeof no !== "object") return;
  if (Array.isArray(no)) { for (const x of no) coletar(x, saida); return; }
  if (no.videoRenderer) saida.push(no.videoRenderer);
  for (const k of Object.keys(no)) if (k !== "videoRenderer") coletar(no[k], saida);
}

async function videosDaBusca(termo: string) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(termo)}&hl=pt-BR&gl=BR`;
  const html = curl(url);
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/) || html.match(/ytInitialData"\]\s*=\s*(\{[\s\S]*?\});/);
  if (!m) return [];
  const brutos: any[] = [];
  coletar(JSON.parse(m[1]), brutos);
  return brutos
    .filter((v) => v.videoId && v.lengthText?.simpleText)
    .map((v) => ({
      id: v.videoId as string,
      titulo: (v.title?.runs?.[0]?.text ?? "") as string,
      canal: (v.ownerText?.runs?.[0]?.text ?? "") as string,
      duracao: v.lengthText.simpleText as string,
    }));
}

async function incorporavel(id: string) {
  return curl(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, ["-o", process.platform === "win32" ? "NUL" : "/dev/null", "-w", "%{http_code}"]) === "200";
}

async function main() {
  const dados: Record<string, Video> = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, "utf8")) : {};
  const usados = new Set(Object.values(dados).map((v) => v.url));
  const semVideo: string[] = [];

  for (const d of MODULOS_DEMO) {
    for (const mod of d.modulos) {
      for (const [i, aula] of mod.aulas.entries()) {
        const chave = `${mod.categoria || d.categoria}|${mod.nome}|${i + 1}`;
        if (dados[chave]) continue;
        let achou: Video | null = null;
        try {
          for (const v of await videosDaBusca(aula.busca)) {
            const s = segundos(v.duracao);
            const url = `https://www.youtube.com/watch?v=${v.id}`;
            if (s < 240 || s > 2400) continue;
            if (!(await incorporavel(v.id))) continue;
            achou = { url, titulo: v.titulo, canal: v.canal, duracao: v.duracao };
            break;
          }
        } catch (e) {
          console.error(`  erro em ${chave}:`, (e as Error).message);
        }
        if (achou) {
          dados[chave] = achou;
          usados.add(achou.url);
          writeFileSync(ARQ, JSON.stringify(dados, null, 2) + "\n");
          console.log(`✓ ${chave} → ${achou.titulo} (${achou.canal}, ${achou.duracao})`);
        } else {
          semVideo.push(chave);
          console.log(`✗ ${chave} sem vídeo`);
        }
        await pausa(400);
      }
    }
  }
  console.log(`\nTotal com vídeo: ${Object.keys(dados).length}`);
  if (semVideo.length) console.log(`Sem vídeo (${semVideo.length}):\n  ${semVideo.join("\n  ")}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
