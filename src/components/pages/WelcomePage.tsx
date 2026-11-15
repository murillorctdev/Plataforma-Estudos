"use client";
import { siteConfig } from '@/config/site';


import { useState } from "react";
import { LogoSimbolo } from "@/components/Logo";
import Link from "next/link";
import { useAuth } from "@/components/AuthContext";
import "./welcome.css";

interface Props {
  onContinue: () => void;
  onClose?: () => void;
  startInRegister?: boolean;
}

export default function WelcomePage({ onContinue, onClose, startInRegister = false }: Props) {
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(!startInRegister);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginSenha, setLoginSenha] = useState("");
  const [regNome, setRegNome] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regSenha, setRegSenha] = useState("");

  const trocarModo = (login: boolean) => {
    setIsLogin(login);
    setShowPassword(false);
    setError("");
  };

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, senha: loginSenha }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível entrar.");
        return;
      }
      login(data.user, data.token);
      onContinue();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: regNome, email: regEmail, senha: regSenha }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível criar a conta.");
        return;
      }
      login(data.user, data.token);
      onContinue();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || clientId === "SEU_GOOGLE_CLIENT_ID") {
      setError("Configure NEXT_PUBLIC_GOOGLE_CLIENT_ID.");
      return;
    }
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `${window.location.origin}/api/auth/google/callback`,
      response_type: "id_token",
      scope: "openid email profile",
      nonce: Math.random().toString(36).slice(2),
      prompt: "select_account",
    });
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  };

  const GoogleIcon = () => (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );

  const IconeOlho = ({ aberto }: { aberto: boolean }) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {aberto ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4 10 6-.6.8-1.6 2-3 3.1M6.6 6.6C4.5 8 3 10 2 12c1.5 2 5 6 10 6 1.5 0 2.8-.3 4-.9" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </>
      ) : (
        <>
          <path d="M2 12c1.5-2 5-6 10-6s8.5 4 10 6c-1.5 2-5 6-10 6S3.5 14 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );

  const campoEmail = isLogin ? loginEmail : regEmail;
  const campoSenha = isLogin ? loginSenha : regSenha;

  const Container = onClose ? "div" : "main";

  return (
    <Container className={onClose ? "login-page login-embedded" : "login-page"}>
      <div className="login-stack">
        <section className="login-form-wrap" aria-labelledby="login-title">
          <header className="login-banner">
            <div className="login-brand"><LogoSimbolo size={32} /> {siteConfig.name}</div>
            {onClose && <button type="button" className="login-close" aria-label="Fechar janela de acesso" onClick={onClose}>×</button>}
          </header>
          <h1 id="login-title">{isLogin ? `Entre na sua conta` : "Crie sua conta grátis"}</h1>
          <p className="login-subtitle">
            {isLogin ? "Acesse suas aulas e acompanhe seu progresso." : "Comece com as aulas de amostra, sem cartão."}
          </p>

          <div className="login-tabs" role="group" aria-label="Entrar ou criar conta">
            <button type="button" aria-pressed={isLogin} disabled={loading} onClick={() => trocarModo(true)}>Entrar</button>
            <button type="button" aria-pressed={!isLogin} disabled={loading} onClick={() => trocarModo(false)}>Criar conta</button>
          </div>

          <form onSubmit={isLogin ? handleLogin : handleRegister} className="login-form">
            {!isLogin && (
              <div className="login-field">
                <label htmlFor="login-nome">Nome completo</label>
                <input
                  id="login-nome"
                  type="text"
                  placeholder="Seu nome"
                  autoComplete="name"
                  value={regNome}
                  onChange={(e) => setRegNome(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="login-field">
              <label htmlFor="login-email">E-mail</label>
              <input
                id="login-email"
                type="email"
                placeholder="Seu e-mail"
                autoComplete="email"
                value={campoEmail}
                onChange={(e) => (isLogin ? setLoginEmail(e.target.value) : setRegEmail(e.target.value))}
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-senha">Senha</label>
              <div className="login-password-wrap">
                <input
                  id="login-senha"
                  type={showPassword ? "text" : "password"}
                  placeholder="Sua senha"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  value={campoSenha}
                  onChange={(e) => (isLogin ? setLoginSenha(e.target.value) : setRegSenha(e.target.value))}
                  required
                />
                <button
                  type="button"
                  className="login-toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  <IconeOlho aberto={showPassword} />
                </button>
              </div>
            </div>

            {isLogin && <Link href="/esqueci-minha-senha" className="login-forgot-link">Esqueci minha senha</Link>}

            {error && <div className="login-error" role="alert">{error}</div>}

            <button type="submit" disabled={loading} className="login-submit-btn">
              {loading ? "Processando..." : isLogin ? "Entrar" : "Criar conta"}
            </button>
          </form>

          <div className="login-divider" aria-hidden="true">ou</div>
          <button type="button" onClick={handleGoogleClick} disabled={loading} className="login-google-btn">
            <GoogleIcon />
            {isLogin ? "Entrar com Google" : "Cadastrar com Google"}
          </button>
        </section>

        {!onClose && <button type="button" className="login-guest" onClick={onContinue}>Explorar sem conta</button>}
      </div>
    </Container>
  );
}
