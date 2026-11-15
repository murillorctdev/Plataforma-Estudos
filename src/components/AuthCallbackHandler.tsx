"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "./AuthContext";
import { useUI } from "@/contexts/UIContext";
import type { Page } from "@/types";

/**
 * Processa callbacks de OAuth Google e retorno de pagamento via query params.
 * Deve ser incluído uma vez dentro do SiteShell para funcionar em todas as rotas.
 */
export default function AuthCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, refreshUser } = useAuth();
  const { openAuth } = useUI();
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  useEffect(() => {
    const google_token = searchParams.get("google_token");
    const google_error = searchParams.get("google_error");
    const status = searchParams.get("status");
    const sessionId = searchParams.get("session_id");
    const pageParam = searchParams.get("page") as Page | null;

    const validPages: Page[] = [
      "home", "cursos", "exercicios", "planos",
      "sobre", "dashboard", "resolucao", "configuracoes",
    ];

    // Redireciona legado ?page= para rota real
    if (pageParam && validPages.includes(pageParam)) {
      const href = pageParam === "home" ? "/" : `/${pageParam}`;
      router.replace(href);
      return;
    }

    // Retorno de pagamento com sucesso
    if (status === "success" || sessionId) {
      setPaymentSuccess(true);
      router.replace("/dashboard");
      setTimeout(() => {
        refreshUser().finally(() => setPaymentSuccess(false));
      }, 3000);
    }

    // Limpa qualquer parâmetro residual da URL
    if (google_token || google_error || status || sessionId) {
      router.replace("/");
    }

    if (google_error) {
      openAuth("login");
      return;
    }

    if (!google_token) return;

    // Login com token recebido do Google OAuth
    fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: google_token }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.token) {
          login(data.user, data.token);
          if (data.isNewUser) {
            openAuth("login");
          }
        }
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!paymentSuccess) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: "1.2rem",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        background: "linear-gradient(135deg, #1db954, #17a045)",
        color: "#fff",
        padding: "0.85rem 1.8rem",
        borderRadius: "12px",
        fontFamily: "'Syne', sans-serif",
        fontWeight: 700,
        fontSize: "1rem",
        boxShadow: "0 8px 30px rgba(29,185,84,0.35)",
        display: "flex",
        alignItems: "center",
        gap: "0.6rem",
        animation: "slideDown 0.4s ease",
      }}
    >
      ⭐ Pagamento confirmado! Liberando seu acesso Premium…
    </div>
  );
}
