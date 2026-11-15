/**
 * A sessão do admin agora vive num cookie `httpOnly` (o navegador envia sozinho e o
 * JavaScript da página não consegue ler). Estas funções continuam existindo só para as
 * telas antigas que ainda chamam `getAdminToken()`: devolvem um valor fixo, sem segredo.
 * Se a sessão não valer, a API responde 401 e o painel manda para o login.
 */
export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return 'sessao';
}

export function setAdminToken(_token?: string): void {}

export function clearAdminToken(): void {}
