
import { siteConfig } from '@/config/site';
import bcrypt from "bcryptjs";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

const SEGREDO = process.env.ADMIN_ENC_KEY || process.env.JWT_SECRET;
if (!SEGREDO) throw new Error("[adminCrypto] JWT_SECRET (ou ADMIN_ENC_KEY) não definido.");

export const hashSenha = (senha: string) => bcrypt.hash(senha, 12);
export const confereSenha = (senha: string, hash: string) => bcrypt.compare(senha, hash);
// Hash de mentira: login com e-mail inexistente gasta o mesmo tempo que um existente
export const HASH_FALSO = bcrypt.hashSync("senha-inexistente-cursinho", 12);

export const novoToken = () => randomBytes(32).toString("hex");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export function iguais(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/* ── Segredo do app autenticador, cifrado no banco (AES-256-GCM) ── */
const chave = () => createHash("sha256").update(`admin-totp:${SEGREDO}`).digest();

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave(), iv);
  const enc = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}

export function decifrar(valor: string): string {
  const [iv, tag, enc] = valor.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", chave(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}

/* ── TOTP (RFC 6238): 6 dígitos, passo de 30s, SHA-1 — compatível com Google Authenticator ── */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function novoSegredoTotp(): string {
  const bytes = randomBytes(20);
  let bits = "", out = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  return out;
}

function base32ParaBytes(s: string): Buffer {
  let bits = "";
  for (const ch of s.replace(/=+$/, "").toUpperCase()) bits += B32.indexOf(ch).toString(2).padStart(5, "0");
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function codigoDoPasso(segredo: string, passo: number): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(passo));
  const h = createHmac("sha1", base32ParaBytes(segredo)).update(buf).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}

/** Devolve o passo aceito (para registrar e bloquear reuso) ou null se o código não confere. */
export function verificarTotp(segredo: string, codigo: string, ultimoPasso = 0): number | null {
  const limpo = String(codigo || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(limpo)) return null;
  const agora = Math.floor(Date.now() / 30000);
  for (const d of [0, -1, 1]) {
    const passo = agora + d;
    if (passo > ultimoPasso && iguais(codigoDoPasso(segredo, passo), limpo)) return passo;
  }
  return null;
}

export const urlOtpauth = (segredo: string, email: string) =>
  `otpauth://totp/${encodeURIComponent(`${siteConfig.name} Admin:${email}`)}?secret=${segredo}&issuer=${encodeURIComponent(`${siteConfig.name} Admin`)}&digits=6&period=30`;
