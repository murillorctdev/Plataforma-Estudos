"use client";
import { siteConfig } from '@/config/site';


import { useState, useEffect, useRef } from "react";
import WelcomePage from "./pages/WelcomePage";
import { useAuth } from "./AuthContext";
import type { AuthTab } from "@/types";

interface Props {
  isOpen: boolean;
  initialTab: AuthTab;
  onClose: () => void;
}

export default function AuthModal({ isOpen, initialTab, onClose }: Props) {
  const { login } = useAuth();
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    setTab(initialTab);
    setError("");
  }, [initialTab, isOpen]);

  useEffect(() => {
    const element = dialog.current;
    if (isOpen && element && !element.open) element.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, [isOpen]);

  // Captura o token do Google quando volta do redirect
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (!hash.includes("id_token")) return;

    const params = new URLSearchParams(hash.slice(1));
    const id_token = params.get("id_token");
    if (!id_token) return;

    window.history.replaceState({}, "", window.location.pathname);

    fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: id_token }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.token) {
          login(data.user, data.token);
          if (data.isNewUser) {
            setTab("update_name");
          } else {
            onClose();
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleUpdateName = async () => {
    setError("");
    setLoading(true);
    try {
      const t = localStorage.getItem("cursinho_token");
      if (!t) return;
      const res = await fetch("/api/auth/update-name", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${t}`,
        },
        body: JSON.stringify({ nome: newName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      login(data.user, t);
      onClose();
    } catch {
      setError("Erro ao atualizar nome.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialog}
      className="login-dialog"
      aria-label={`Acesso à conta ${siteConfig.name}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {tab === "update_name" ? (
        <div className="login-page login-embedded">
          <section className="login-form-wrap login-stack">
            <h1>Como quer ser chamado?</h1>
            <form className="login-form" onSubmit={(event) => {
              event.preventDefault();
              void handleUpdateName();
            }}>
              <div className="login-field">
                <label htmlFor="login-update-name">Seu nome</label>
                <input id="login-update-name" autoComplete="name" value={newName} onChange={(event) => setNewName(event.target.value)} required />
              </div>
              {error && <div className="login-error" role="alert">{error}</div>}
              <button type="submit" className="login-submit-btn" disabled={loading || !newName.trim()}>
                {loading ? "Salvando..." : "Confirmar e entrar"}
              </button>
              <button type="button" className="login-google-btn" onClick={onClose}>Fechar</button>
            </form>
          </section>
        </div>
      ) : (
        <WelcomePage key={tab} startInRegister={tab === "register"} onContinue={onClose} onClose={onClose} />
      )}
    </dialog>
  );
}
