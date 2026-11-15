import * as Sentry from "@sentry/nextjs";
import { limparEvento } from "@/lib/sentryLimpeza";

// Erros que acontecem no navegador do aluno. Só em produção e com NEXT_PUBLIC_SENTRY_DSN definido.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && process.env.NODE_ENV === "production") {
  Sentry.init({
    dsn,
    tracesSampleRate: 0,
    beforeSend: limparEvento,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
