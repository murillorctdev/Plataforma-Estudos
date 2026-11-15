"use client";
import { useState } from "react";

interface Props {
  onConfirm: () => void;
  onClose: () => void;
  loading: boolean;
}

export function DeleteAccountModal({ onConfirm, onClose, loading }: Props) {
  const [confirmText, setConfirmText] = useState("");
  const isValid = confirmText === "EXCLUIR";

  return (
    <div
      className="modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-card">
        <h3 style={{ margin: "0 0 8px", fontSize: "1.1rem", fontWeight: 700 }}>
          Excluir sua conta
        </h3>
        <p style={{ fontSize: "0.875rem", color: "var(--text2)", margin: "0 0 20px", lineHeight: 1.6 }}>
          Isso remove <strong>permanentemente</strong> seu perfil, progresso e
          histórico. Não é possível desfazer essa ação.
        </p>
        <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text)" }}>
          Digite <strong>EXCLUIR</strong> para confirmar
        </label>
        <input
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          className="modal-input"
          placeholder="EXCLUIR"
          autoComplete="off"
          spellCheck={false}
        />
        <div className="modal-actions">
          <button
            onClick={onClose}
            disabled={loading}
            className="btn btn-ghost btn-sm"
          >
            Cancelar
          </button>
          <button
            disabled={!isValid || loading}
            onClick={onConfirm}
            className="btn-danger"
          >
            {loading ? "Excluindo..." : "Excluir permanentemente"}
          </button>
        </div>
      </div>
    </div>
  );
}
