"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

/** Última rede de segurança: erro que derrubou a página inteira. Avisa o Sentry e deixa o aluno tentar de novo. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#10121A", color: "#F5F5F2", fontFamily: "system-ui, sans-serif", padding: 24 }}>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <h1 style={{ fontSize: "1.4rem", margin: "0 0 8px" }}>Algo deu errado por aqui</h1>
          <p style={{ color: "#9497A6", lineHeight: 1.6, margin: "0 0 20px" }}>
            Já fomos avisados do problema. Tente de novo; se continuar, volte daqui a pouco.
          </p>
          <button onClick={reset} style={{ background: "#C9A227", color: "#10121A", border: "none", borderRadius: 10, padding: "10px 20px", fontWeight: 600, fontSize: ".95rem", cursor: "pointer" }}>
            Tentar de novo
          </button>
        </div>
      </body>
    </html>
  );
}
