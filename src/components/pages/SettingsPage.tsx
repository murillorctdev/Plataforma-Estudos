"use client";
import { siteConfig } from '@/config/site';


import { useState, useEffect, useRef } from "react";
import { useAuth } from "../AuthContext";
import { useTheme } from "../ThemeContext";
import { DeleteAccountModal } from "../DeleteAccountModal";
import { useConfirmacao } from "../ConfirmDialog";
import { formatBRL } from "@/lib/precos";
import type { Page } from "@/types";
import { IconCamera } from "@tabler/icons-react";

interface Props {
  onNavigate: (p: Page) => void;
  onOpenUpgrade?: () => void;
}

export default function SettingsPage({ onNavigate, onOpenUpgrade }: Props) {
  const { user, token, refreshUser, logout, isPremium } = useAuth();
  const { isDark, toggleTheme: handleToggleTheme } = useTheme();
  const [nome, setNome] = useState(user?.nome ?? "");
  const [savingNome, setSavingNome] = useState(false);
  const [nomeMsg, setNomeMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Avatar upload
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar ?? null);

  // Sync avatarPreview when user changes (e.g. on refresh)
  useEffect(() => {
    setAvatarPreview(user?.avatar ?? null);
  }, [user?.avatar]);

  // Segurança / Troca de senha
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Preferências — valor inicial vem do banco (via user), igual ao campo nome
  const [emailNotifications, setEmailNotifications] = useState(
    user?.emailNotifications !== false // true por padrão
  );

  // Modal de exclusão de conta
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Exportação de dados (LGPD)
  const [exportError, setExportError] = useState("");

  // Cancelamento da assinatura mensal recorrente
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelMsg, setCancelMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // Direito de arrependimento: até 7 dias depois da compra dá para cancelar com reembolso
  const { confirmar, dialogo } = useConfirmacao();
  const [arrep, setArrep] = useState<{ elegivel: boolean; plano: "mensal" | "anual" | null; compradoEm: string | null; prazoAte: string | null; valor: number | null } | null>(null);
  const [reembolsoLoading, setReembolsoLoading] = useState(false);
  const [reembolsoMsg, setReembolsoMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fmtData = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");

  useEffect(() => {
    if (!token || !isPremium) { setArrep(null); return; }
    fetch("/api/asaas/reembolso", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setArrep(d))
      .catch(() => setArrep(null));
  }, [token, isPremium]);

  const handleReembolso = async () => {
    if (!arrep?.elegivel) return;
    const ok = await confirmar({
      titulo: "Cancelar e pedir reembolso?",
      mensagem: `Seu acesso premium termina agora e ${arrep.valor ? formatBRL(arrep.valor) : "o valor pago"} volta pelo mesmo meio de pagamento. No cartão, o estorno pode aparecer em até 2 faturas.`,
      confirmarTexto: "Cancelar e reembolsar",
      perigo: true,
    });
    if (!ok) return;
    setReembolsoLoading(true);
    setReembolsoMsg(null);
    try {
      const res = await fetch("/api/asaas/reembolso", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível processar o reembolso.");
      await refreshUser();
      setArrep(null);
      setReembolsoMsg({ type: "success", text: "Assinatura cancelada e reembolso solicitado. O valor volta pelo mesmo meio de pagamento." });
    } catch (err: any) {
      setReembolsoMsg({ type: "error", text: err.message });
    } finally {
      setReembolsoLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    setCancelLoading(true);
    setCancelMsg(null);
    try {
      const res = await fetch("/api/asaas/subscription/cancel", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao cancelar assinatura.");
      await refreshUser();
      setCancelMsg({
        type: "success",
        text: data.acessoAte
          ? `Assinatura cancelada. Você não será mais cobrado e continua com o premium até ${new Date(data.acessoAte).toLocaleDateString("pt-BR")}.`
          : "Assinatura cancelada. Você não será mais cobrado.",
      });
      setShowCancelConfirm(false);
    } catch (err: any) {
      setCancelMsg({ type: "error", text: err.message });
    } finally {
      setCancelLoading(false);
    }
  };

  // Persiste emailNotifications no banco (não localStorage)
  // NÃO afeta e-mails transacionais (boas-vindas, reset de senha)
  const handleToggleNotifications = async () => {
    const next = !emailNotifications;
    setEmailNotifications(next); // atualização otimista
    try {
      const res = await fetch("/api/auth/update-preferences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ emailNotifications: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setEmailNotifications(!next); // reverte se falhar
    }
  };

  const handleExportData = async () => {
    setExportError("");
    try {
      const res = await fetch("/api/auth/export-data", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "meus-dados.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setExportError("Não foi possível exportar seus dados. Tente novamente.");
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setAvatarMsg({ type: 'error', text: 'Formato inválido. Use JPG, PNG ou WEBP.' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarMsg({ type: 'error', text: 'Imagem muito grande. Limite: 2MB.' });
      return;
    }

    setAvatarLoading(true);
    setAvatarMsg(null);

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target?.result as string;
      setAvatarPreview(base64);
      try {
        const res = await fetch('/api/auth/upload-avatar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ avatar: base64 }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erro ao salvar foto.');
        await refreshUser();
        setAvatarMsg({ type: 'success', text: 'Foto de perfil atualizada' });
        setTimeout(() => setAvatarMsg(null), 3000);
      } catch (err: any) {
        setAvatarMsg({ type: 'error', text: err.message });
        setAvatarPreview(user?.avatar ?? null); // revert
      } finally {
        setAvatarLoading(false);
        if (avatarInputRef.current) avatarInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleSaveNome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setNomeMsg({ type: "error", text: "Nome não pode ficar vazio." });
      return;
    }
    setSavingNome(true);
    setNomeMsg(null);
    try {
      const res = await fetch("/api/auth/update-name", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nome }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao salvar nome.");
      }
      await refreshUser();
      setNomeMsg({ type: "success", text: "Nome atualizado" });
    } catch (err: any) {
      setNomeMsg({ type: "error", text: err.message });
    } finally {
      setSavingNome(false);
    }
  };

  const handleRequestPasswordChange = async () => {
    setPwdLoading(true);
    setPwdMsg(null);
    try {
      const res = await fetch("/api/auth/request-password-change", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao solicitar troca de senha.");
      }
      setPwdMsg({
        type: "success",
        text: data.message || "Enviamos um link de confirmação para o seu e-mail.",
      });
    } catch (err: any) {
      setPwdMsg({ type: "error", text: err.message });
    } finally {
      setPwdLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError("");
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao excluir conta.");
      }
      logout();
      onNavigate("home");
    } catch (err: any) {
      setDeleteError(err.message);
      setDeleteLoading(false);
      setShowDeleteModal(false);
    }
  };

  // Modern Lavender Styling Tokens
  const cardStyle = !isDark ? {
    background: 'rgba(255,255,255,0.6)',
    border: '1px solid rgba(139,92,246,0.2)',
    borderRadius: '14px',
    backdropFilter: 'blur(8px)',
    padding: '22px 24px',
    marginBottom: '20px',
  } : {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: '14px',
    padding: '22px 24px',
    marginBottom: '20px',
  };

  const titleStyle = !isDark ? {
    color: '#1e1b4b',
    fontWeight: '700',
    fontSize: '1.25rem',
    marginBottom: '4px',
    fontFamily: "var(--font-display)",
  } : {
    color: 'var(--text)',
    fontWeight: '700',
    fontSize: '1.25rem',
    marginBottom: '4px',
    fontFamily: "var(--font-display)",
  };

  const subStyle = !isDark ? {
    color: '#a78bfa',
    fontSize: '0.85rem',
    marginBottom: '20px',
    fontWeight: '500',
  } : {
    color: 'var(--text3)',
    fontSize: '0.85rem',
    marginBottom: '20px',
  };

  const inputStyle = !isDark ? {
    border: '1px solid rgba(139,92,246,0.2)',
    background: 'rgba(255,255,255,0.5)',
    borderRadius: '8px',
    padding: '11px 14px',
    color: '#1e1b4b',
    width: '100%',
    outline: 'none',
    fontSize: '0.95rem',
    transition: 'border-color 0.2s',
  } : {
    border: '1px solid var(--border)',
    background: 'var(--bg2)',
    borderRadius: '8px',
    padding: '11px 14px',
    color: 'var(--text)',
    width: '100%',
    outline: 'none',
    fontSize: '0.95rem',
  };

  const labelStyle = {
    display: "block",
    fontSize: "0.85rem",
    fontWeight: 600,
    marginBottom: "6px",
    color: isDark ? "var(--text)" : "#1e1b4b",
  };

  return (
    <div className="page" style={{ maxWidth: "720px", margin: "0 auto", padding: "3rem 1rem" }}>
      {dialogo}
      <div style={{ marginBottom: "2.5rem" }}>
        <div className="section-tag">Ajustes</div>
        <h2 className="section-title" style={{ fontSize: "2.5rem" }}>Configurações</h2>
        <p style={{ color: "var(--text2)", fontSize: "0.95rem", marginTop: "4px" }}>
          Gerencie seu perfil, assinatura, segurança e preferências.
        </p>
      </div>

      {/* 1. Informações Pessoais */}
      <div style={cardStyle}>
        <h3 style={titleStyle}>Informações Pessoais</h3>
        <p style={subStyle}>Edite seus dados de identificação e contato.</p>
        {/* Avatar picker */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '20px' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div
              onClick={() => !avatarLoading && avatarInputRef.current?.click()}
              title="Clique para alterar a foto"
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: avatarPreview ? 'transparent' : 'var(--surface2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: avatarLoading ? 'not-allowed' : 'pointer',
                overflow: 'hidden',
                border: '2px solid rgba(124,58,237,0.4)',
                boxShadow: '0 0 0 3px rgba(124,58,237,0.1)',
                transition: 'box-shadow 0.2s, transform 0.2s',
                position: 'relative',
              }}
            >
              {avatarLoading ? (
                <div style={{
                  width: 24, height: 24, borderRadius: '50%',
                  border: '3px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#fff',
                  animation: 'spin 0.8s linear infinite',
                }} />
              ) : avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ color: '#fff', fontWeight: 700, fontSize: '1.4rem' }}>{getInitials(user?.nome)}</span>
              )}
              {/* Overlay escuro no hover */}
              {!avatarLoading && (
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'rgba(0,0,0,0.35)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  opacity: 0,
                  transition: 'opacity 0.2s',
                  borderRadius: '50%',
                }} className="avatar-overlay">
                  <span style={{ color: '#fff', fontSize: '.75rem', fontWeight: 700, textAlign: 'center', lineHeight: 1.3 }}><IconCamera size={16} stroke={1.5} aria-hidden="true" /><br />Alterar</span>
                </div>
              )}
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={handleAvatarChange}
            />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: isDark ? 'var(--text)' : '#1e1b4b', marginBottom: '4px' }}>Foto de Perfil</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text3)', lineHeight: 1.5 }}>Clique na foto para alterar.<br />JPG, PNG ou WEBP · Máx. 2MB</div>
            {avatarMsg && (
              <div style={{ fontSize: '0.8rem', fontWeight: 500, marginTop: '6px', color: avatarMsg.type === 'success' ? 'var(--green)' : 'var(--red)' }}>
                {avatarMsg.text}
              </div>
            )}
          </div>
        </div>
        <form onSubmit={handleSaveNome} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={labelStyle}>Nome Completo</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              style={inputStyle}
              placeholder="Seu nome"
            />
          </div>
          <div>
            <label style={labelStyle}>E-mail (Não editável)</label>
            <input
              type="email"
              value={user?.email ?? ""}
              readOnly
              style={{ ...inputStyle, opacity: 0.65, cursor: "not-allowed" }}
            />
          </div>
          {nomeMsg && (
            <div style={{
              fontSize: "0.85rem",
              fontWeight: 500,
              color: nomeMsg.type === "success" ? "var(--green)" : "var(--red)",
            }}>
              {nomeMsg.text}
            </div>
          )}
          <button
            type="submit"
            disabled={savingNome}
            className="btn btn-primary btn-sm"
            style={{ alignSelf: "flex-start", marginTop: "4px" }}
          >
            {savingNome ? "Salvando..." : "Salvar Alterações"}
          </button>
        </form>
      </div>

      {/* 2. Segurança */}
      <div style={cardStyle}>
        <h3 style={titleStyle}>Segurança</h3>
        <p style={subStyle}>Gerencie a senha de acesso à sua conta.</p>
        {(user?.provider === "google" || user?.provider === "apple") ? (
          <p style={{ fontSize: "0.88rem", color: "var(--text2)" }}>
            Sua conta está conectada através do login do <strong>{user?.provider}</strong>. Não é necessário senha local.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'flex-start' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text2)', margin: 0, lineHeight: 1.5 }}>
              Por segurança, a alteração da sua senha é confirmada em duas etapas. Ao clicar no botão abaixo, enviaremos um link de confirmação seguro para o seu e-mail cadastrado (<strong>{user?.email}</strong>).
            </p>
            {pwdMsg && (
              <div style={{
                fontSize: "0.85rem",
                fontWeight: 500,
                color: pwdMsg.type === "success" ? "var(--green)" : "var(--red)",
                background: pwdMsg.type === "success" ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                padding: "8px 12px",
                borderRadius: "6px",
                border: `1px solid ${pwdMsg.type === "success" ? "rgba(16, 185, 129, 0.3)" : "rgba(239, 68, 68, 0.3)"}`,
              }}>
                {pwdMsg.text}
              </div>
            )}
            <button
              onClick={handleRequestPasswordChange}
              disabled={pwdLoading}
              style={{
                alignSelf: 'flex-start',
                padding: '10px 22px',
                background: 'var(--accent)',
                border: '1px solid var(--accent)',
                color: 'var(--accent-text)', fontSize: '13px', fontWeight: '600',
                borderRadius: '6px', cursor: pwdLoading ? 'not-allowed' : 'pointer',
                boxShadow: 'none',
                opacity: pwdLoading ? 0.7 : 1,
                display: 'flex', alignItems: 'center', gap: '8px'
              }}>
              {pwdLoading ? "Enviando link..." : "Trocar senha"}
            </button>
          </div>
        )}
      </div>

      {/* 3. Preferências */}
      <div style={cardStyle}>
        <h3 style={titleStyle}>Preferências</h3>
        <p style={subStyle}>Escolha como prefere usar o {siteConfig.name}.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.95rem", color: isDark ? "var(--text)" : "#1e1b4b" }}>
                Tema Escuro (Dark Mode)
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--text2)" }}>
                Alternar visualização entre os temas claro e escuro.
              </div>
            </div>
            <button
              onClick={handleToggleTheme}
              style={{
                background: isDark ? "var(--accent)" : "rgba(139,92,246,0.2)",
                border: "none",
                width: "48px",
                height: "26px",
                borderRadius: "999px",
                position: "relative",
                cursor: "pointer",
                transition: "background-color 0.2s",
              }}
            >
              <div style={{
                width: "20px",
                height: "20px",
                background: "#fff",
                borderRadius: "50%",
                position: "absolute",
                top: "3px",
                left: isDark ? "25px" : "3px",
                transition: "left 0.2s",
                boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
              }} />
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.95rem", color: isDark ? "var(--text)" : "#1e1b4b" }}>
                Notificações por E-mail
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--text2)" }}>
                Receba lembretes de estudos e novidades na plataforma.
              </div>
            </div>
            <button
              onClick={handleToggleNotifications}
              style={{
                background: emailNotifications ? "var(--accent)" : "rgba(139,92,246,0.2)",
                border: "none",
                width: "48px",
                height: "26px",
                borderRadius: "999px",
                position: "relative",
                cursor: "pointer",
                transition: "background-color 0.2s",
              }}
            >
              <div style={{
                width: "20px",
                height: "20px",
                background: "#fff",
                borderRadius: "50%",
                position: "absolute",
                top: "3px",
                left: emailNotifications ? "25px" : "3px",
                transition: "left 0.2s",
                boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
              }} />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Plano Atual */}
      <div style={cardStyle}>
        <h3 style={titleStyle}>Assinatura</h3>
        <p style={subStyle}>Veja detalhes e status do seu plano ativo.</p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontWeight: 700, fontSize: "1.1rem", color: isDark ? "var(--text)" : "#1e1b4b" }}>
                Plano {isPremium ? "Premium" : "Gratuito"}
              </span>
              <span style={{
                display: "inline-flex",
                background: isPremium ? "var(--accent)" : "var(--surface2)",
                color: isPremium ? "var(--accent-text)" : "var(--text-dim)",
                fontSize: "10px",
                fontWeight: "700",
                padding: "3px 9px",
                borderRadius: "6px",
              }}>
                {isPremium ? "ATIVO" : "BÁSICO"}
              </span>
            </div>
            <p style={{ fontSize: "0.82rem", color: "var(--text2)", marginTop: "4px" }}>
              {isPremium
                ? "Você tem acesso irrestrito a todos os conteúdos, videoaulas e exercícios."
                : "Aproveite a demonstração gratuita ou faça upgrade para liberar todo o site."}
            </p>
          </div>
          {!isPremium && (
            <button
              onClick={() => {
                if (onOpenUpgrade) onOpenUpgrade();
                else onNavigate("planos");
              }}
              className="btn"
              style={{
                background: "var(--accent)",
                color: "#fff",
                border: "none",
                fontWeight: 600,
                fontSize: "0.9rem",
                padding: "10px 20px",
                borderRadius: "8px",
                boxShadow: "0 4px 15px rgba(124,58,237,0.25)",
                cursor: "pointer",
              }}
            >
              Fazer upgrade
            </button>
          )}
        </div>

        {/* Dentro dos 7 dias: cancelar com reembolso */}
        {arrep?.elegivel && (
          <div style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: "10px", alignItems: "flex-start" }}>
            <p style={{ fontSize: "0.85rem", color: "var(--text2)", margin: 0, lineHeight: 1.6 }}>
              <strong style={{ color: "var(--text)" }}>Direito de arrependimento:</strong> você assinou em {fmtData(arrep.compradoEm)}. Até <strong style={{ color: "var(--text)" }}>{fmtData(arrep.prazoAte)}</strong> dá para cancelar e receber de volta {arrep.valor ? formatBRL(arrep.valor) : "o valor pago"}.
            </p>
            <button
              onClick={handleReembolso}
              disabled={reembolsoLoading}
              style={{
                padding: "8px 16px", borderRadius: "6px", border: "1px solid var(--red)",
                background: "transparent", color: "var(--red)", fontWeight: 600, fontSize: "0.85rem",
                cursor: reembolsoLoading ? "not-allowed" : "pointer", boxShadow: "none",
              }}
            >
              {reembolsoLoading ? "Processando..." : "Cancelar e pedir reembolso"}
            </button>
          </div>
        )}

        {/* Anual depois dos 7 dias: pagamento único, sem renovação para cancelar */}
        {!arrep?.elegivel && user?.plan === "anual" && user?.planActive && (
          <p style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)", fontSize: "0.85rem", color: "var(--text2)", marginBottom: 0 }}>
            Plano anual válido até <strong style={{ color: "var(--text)" }}>{fmtData(user?.planExpiresAt)}</strong>. É um pagamento único: não há renovação automática para cancelar.
          </p>
        )}

        {reembolsoMsg && (
          <div style={{ fontSize: "0.85rem", fontWeight: 500, marginTop: "8px", color: reembolsoMsg.type === "success" ? "var(--green)" : "var(--red)" }}>
            {reembolsoMsg.text}
          </div>
        )}

        {/* Mensal já cancelado: sem cobranças, acesso até o fim do período pago */}
        {user?.plan === "mensal" && user?.planActive && user?.assinaturaStatus === "cancelada" && (
          <p style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)", fontSize: "0.85rem", color: "var(--text2)", marginBottom: 0 }}>
            Assinatura cancelada: você não será mais cobrado e continua com o premium até <strong style={{ color: "var(--text)" }}>{fmtData(user?.planExpiresAt)}</strong>.
          </p>
        )}

        {user?.plan === "mensal" && user?.planActive && user?.assinaturaStatus !== "cancelada" && !arrep?.elegivel && (
          <div style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)" }}>
            {!showCancelConfirm ? (
              <button
                onClick={() => { setShowCancelConfirm(true); setCancelMsg(null); }}
                className="settings-link-btn"
                style={{ color: "var(--red)" }}
              >
                Cancelar assinatura
              </button>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", alignItems: "flex-start" }}>
                <p style={{ fontSize: "0.85rem", color: "var(--text2)", margin: 0 }}>
                  Tem certeza? A cobrança recorrente será interrompida{user?.planExpiresAt ? <> e você continua com o premium até <strong style={{ color: "var(--text)" }}>{fmtData(user.planExpiresAt)}</strong>, o fim do período já pago</> : ""}.
                </p>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={handleCancelSubscription}
                    disabled={cancelLoading}
                    style={{
                      padding: "8px 16px", borderRadius: "6px", border: "1px solid var(--red)",
                      background: "transparent", color: "var(--red)", fontWeight: 600, fontSize: "0.85rem",
                      cursor: cancelLoading ? "not-allowed" : "pointer", boxShadow: "none",
                    }}
                  >
                    {cancelLoading ? "Cancelando..." : "Sim, cancelar"}
                  </button>
                  <button
                    onClick={() => setShowCancelConfirm(false)}
                    className="settings-link-btn"
                  >
                    Voltar
                  </button>
                </div>
              </div>
            )}
            {cancelMsg && (
              <div style={{ fontSize: "0.85rem", fontWeight: 500, marginTop: "8px", color: cancelMsg.type === "success" ? "var(--green)" : "var(--red)" }}>
                {cancelMsg.text}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rodapé: exportar dados (LGPD) + excluir conta */}
      <div style={{ textAlign: "center", marginTop: "0.5rem", paddingBottom: "1rem" }}>
        <p style={{ fontSize: "0.8rem", color: "var(--text3)", lineHeight: 1.7, margin: 0 }}>
          <button onClick={handleExportData} className="settings-link-btn">
            Baixar meus dados
          </button>
          {" · "}
          <button
            onClick={() => { setDeleteError(""); setShowDeleteModal(true); }}
            className="settings-link-btn"
          >
            Excluir conta
          </button>
        </p>
        {exportError && (
          <div style={{ fontSize: "0.82rem", color: "var(--red)", marginTop: "6px" }}>
            {exportError}
          </div>
        )}
        {deleteError && (
          <div style={{ fontSize: "0.82rem", color: "var(--red)", marginTop: "6px" }}>
            {deleteError}
          </div>
        )}
      </div>

      {showDeleteModal && (
        <DeleteAccountModal
          onConfirm={handleDeleteAccount}
          onClose={() => setShowDeleteModal(false)}
          loading={deleteLoading}
        />
      )}

    </div>
  );
}
