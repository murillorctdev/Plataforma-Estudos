import * as Sentry from "@sentry/nextjs";
import { limparEvento } from "@/lib/sentryLimpeza";

/**
 * Monitoramento de erros do servidor. Só liga em produção e se SENTRY_DSN estiver definido.
 * O site engole muitos erros em `console.error` dentro de try/catch; por isso eles também são enviados.
 */
export async function register() {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn || process.env.NODE_ENV !== "production") return;

  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV || "production",
    tracesSampleRate: 0,
    integrations: process.env.NEXT_RUNTIME === "nodejs" ? [Sentry.captureConsoleIntegration({ levels: ["error"] })] : [],
    beforeSend: limparEvento,
  });
}

export const onRequestError = Sentry.captureRequestError;
