"use client";

/**
 * Cliente das APIs do admin. A sessão vai no cookie (enviado pelo navegador), então o
 * parâmetro `token` é ignorado; ele fica só para não precisar mexer em todas as telas.
 *  - 401: sessão caiu → volta para o login.
 *  - 403 "mfa_pendente": falta ligar a 2ª etapa → leva para Segurança.
 *  - 403 "reauth": ação perigosa → abre o pedido de senha no painel.
 *  - outros 403: o cargo não permite → só mostra o aviso (não derruba a sessão).
 */
export function makeAdminApi(_token?: string) {
  const handleResponse = async (r: Response) => {
    if (!r.ok) {
      const data = await r.json().catch(() => ({}));
      if (typeof window !== 'undefined') {
        if (r.status === 401) {
          window.location.replace('/admin');
        } else if (r.status === 403 && (data as any).code === 'mfa_pendente') {
          window.location.replace('/admin/seguranca');
        } else if (r.status === 403 && (data as any).code === 'reauth') {
          window.dispatchEvent(new Event('admin-reauth'));
        }
      }
      const errorMsg =
        (data as any).error ||
        (data as any).message ||
        `Erro ${r.status}: ${r.statusText || 'Erro na requisição'}`;
      throw new Error(errorMsg);
    }
    return r.json();
  };

  const json = { 'Content-Type': 'application/json' };

  return {
    get: (url: string) => fetch(url).then(handleResponse).catch((error: Error) => {
      const message = error.message || 'Não foi possível carregar os dados.';
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('admin-load-error', { detail: { message, url } }));
      return { error: message };
    }),

    post: (url: string, body: object) =>
      fetch(url, { method: 'POST', headers: json, body: JSON.stringify(body) }).then(handleResponse),

    patch: (url: string, body: object) =>
      fetch(url, { method: 'PATCH', headers: json, body: JSON.stringify(body) }).then(handleResponse),

    del: (url: string, body: object) =>
      fetch(url, { method: 'DELETE', headers: json, body: JSON.stringify(body) }).then(handleResponse),
  };
}
