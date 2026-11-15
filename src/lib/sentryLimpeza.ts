import type { ErrorEvent } from "@sentry/nextjs";

/** Tira do evento o que não deve sair do servidor: cookies, tokens, corpo da requisição e dados do usuário. */
export function limparEvento(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.data;
    if (event.request.headers) {
      for (const h of Object.keys(event.request.headers)) {
        if (/^(authorization|cookie|set-cookie|x-forwarded-for|x-real-ip)$/i.test(h)) delete event.request.headers[h];
      }
    }
  }
  delete event.user;
  return event;
}
