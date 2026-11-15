"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Confirmação dentro da página, no lugar do window.confirm().
 * O confirm() nativo pode ser bloqueado pelo navegador (ou por navegadores embutidos,
 * que devolvem "false" sem mostrar nada) — aí o botão parece não fazer nada.
 *
 * Uso:
 *   const { confirmar, dialogo } = useConfirmacao();
 *   if (!(await confirmar({ titulo: "Deletar?", perigo: true }))) return;
 *   ...
 *   return <>{...}{dialogo}</>;
 */
interface Pedido {
  titulo: string;
  mensagem?: string;
  confirmarTexto?: string;
  cancelarTexto?: string;
  perigo?: boolean;
}

export function useConfirmacao() {
  const [pedido, setPedido] = useState<(Pedido & { resolver: (ok: boolean) => void }) | null>(null);

  const confirmar = useCallback(
    (p: Pedido) => new Promise<boolean>((resolver) => setPedido({ ...p, resolver })),
    []
  );

  const fechar = useCallback((ok: boolean) => {
    setPedido((atual) => { atual?.resolver(ok); return null; });
  }, []);

  const dialogo = pedido ? <Dialogo pedido={pedido} onFechar={fechar} /> : null;
  return { confirmar, dialogo };
}

function Dialogo({ pedido, onFechar }: { pedido: Pedido; onFechar: (ok: boolean) => void }) {
  const cancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelarRef.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onFechar(false); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);

  const botao: React.CSSProperties = {
    border: "1px solid var(--border)", borderRadius: 9, padding: ".6rem 1.1rem",
    fontSize: ".85rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
  };

  return createPortal(
    <div
      onClick={() => onFechar(false)}
      style={{ position: "fixed", inset: 0, zIndex: 20000, background: "rgba(0,0,0,.55)", display: "grid", placeItems: "center", padding: 16 }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmacao-titulo"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 400, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "1.4rem", boxShadow: "0 20px 50px rgba(0,0,0,.35)" }}
      >
        <h2 id="confirmacao-titulo" style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "var(--text)", fontFamily: "'Space Grotesk', sans-serif" }}>
          {pedido.titulo}
        </h2>
        {pedido.mensagem && <p style={{ margin: ".6rem 0 0", fontSize: ".88rem", lineHeight: 1.55, color: "var(--text-dim)" }}>{pedido.mensagem}</p>}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: ".6rem", marginTop: "1.3rem", flexWrap: "wrap" }}>
          <button ref={cancelarRef} type="button" onClick={() => onFechar(false)} style={{ ...botao, background: "transparent", color: "var(--text)" }}>
            {pedido.cancelarTexto || "Cancelar"}
          </button>
          <button
            type="button"
            onClick={() => onFechar(true)}
            style={{ ...botao, border: 0, background: pedido.perigo ? "var(--red)" : "var(--accent)", color: pedido.perigo ? "#fff" : "var(--accent-text)" }}
          >
            {pedido.confirmarTexto || "Confirmar"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
