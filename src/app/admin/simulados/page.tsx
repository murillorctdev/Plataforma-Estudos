"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminPageShell, S } from "@/components/AdminShell";
import { getAdminToken } from "@/lib/adminToken";
import { makeAdminApi } from "@/lib/adminApi";
import {
  IconTarget,
  IconRefresh,
  IconCheck,
  IconAlertCircle,
  IconBell,
  IconClock,
  IconFileText,
  IconX,
  IconSend,
} from "@tabler/icons-react";

interface SimuladoItem {
  seedId: string;
  titulo: string;
  descricao: string;
  tempoLimiteMinutos: number;
  totalQuestoes: number;
  premium: boolean;
  dificuldade: string;
  tags: string[];
  isSynced: boolean;
  dbId: string | null;
  syncedAt: string | null;
}

export default function AdminSimuladosPage() {
  const [items, setItems] = useState<SimuladoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [selectedForSync, setSelectedForSync] = useState<SimuladoItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isAllModalOpen, setIsAllModalOpen] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const loadData = useCallback(async () => {
    const token = getAdminToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await makeAdminApi(token).get("/api/admin/simulados");
      if (res && Array.isArray(res.items)) {
        setItems(res.items);
      }
    } catch (err: any) {
      console.error("Erro ao carregar simulados:", err);
      setMessage({ text: err.message || "Erro ao carregar simulados.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenSyncModal = (item: SimuladoItem) => {
    setSelectedForSync(item);
    setModalOpen(true);
  };

  const handleConfirmSyncSingle = async () => {
    if (!selectedForSync) return;
    const token = getAdminToken();
    if (!token) return;

    setSyncingId(selectedForSync.seedId);
    try {
      const res = await makeAdminApi(token).post("/api/admin/simulados", {
        seedId: selectedForSync.seedId,
        notify: true,
      });

      if (res.error) {
        setMessage({ text: res.error, type: "error" });
      } else {
        setMessage({
          text: `Simulado "${selectedForSync.titulo}" sincronizado e notificação enviada com sucesso!`,
          type: "success",
        });
        setModalOpen(false);
        setSelectedForSync(null);
        await loadData();
      }
    } catch (err: any) {
      setMessage({ text: err.message || "Erro ao sincronizar simulado.", type: "error" });
    } finally {
      setSyncingId(null);
    }
  };

  const handleConfirmSyncAll = async () => {
    const token = getAdminToken();
    if (!token) return;

    setSyncingAll(true);
    try {
      const res = await makeAdminApi(token).post("/api/admin/simulados", {
        syncAll: true,
        notify: true,
      });

      if (res.error) {
        setMessage({ text: res.error, type: "error" });
      } else {
        setMessage({
          text: `${res.syncedCount || items.length} simulados sincronizados e notificações disparadas com sucesso!`,
          type: "success",
        });
        setIsAllModalOpen(false);
        await loadData();
      }
    } catch (err: any) {
      setMessage({ text: err.message || "Erro ao sincronizar todos os simulados.", type: "error" });
    } finally {
      setSyncingAll(false);
    }
  };

  const totalSeed = items.length;
  const totalSynced = items.filter((i) => i.isSynced).length;
  const totalPending = totalSeed - totalSynced;

  return (
    <AdminPageShell title="Simulados & Notificações" activeId="simulados">
      {/* Mensagens de feedback */}
      {message && (
        <div
          style={{
            padding: "0.85rem 1.25rem",
            borderRadius: 10,
            marginBottom: "1.25rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: message.type === "success" ? "color-mix(in srgb, var(--green) 12%, transparent)" : "color-mix(in srgb, var(--red) 12%, transparent)",
            border: `1px solid ${message.type === "success" ? "color-mix(in srgb, var(--green) 30%, transparent)" : "color-mix(in srgb, var(--red) 30%, transparent)"}`,
            color: message.type === "success" ? "var(--green)" : "var(--red)",
            fontSize: "0.88rem",
            fontWeight: 500,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {message.type === "success" ? <IconCheck size={18} /> : <IconAlertCircle size={18} />}
            <span>{message.text}</span>
          </div>
          <button
            onClick={() => setMessage(null)}
            style={{ background: "transparent", border: "none", color: "inherit", cursor: "pointer" }}
          >
            <IconX size={16} />
          </button>
        </div>
      )}

      {/* Cards de Métricas */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        <div style={S.card}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
            <IconFileText size={16} color="var(--accent)" />
            Total no Código (Seed)
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--text)" }}>{totalSeed}</div>
        </div>

        <div style={S.card}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
            <IconCheck size={16} color="var(--green)" />
            Sincronizados no Banco
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--green)" }}>{totalSynced}</div>
        </div>

        <div style={S.card}>
          <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
            <IconAlertCircle size={16} color="var(--accent)" />
            Novos / Pendentes
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: totalPending > 0 ? "var(--accent)" : "var(--text-dim)" }}>
            {totalPending}
          </div>
        </div>
      </div>

      {/* Barra de Ações Superior */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.25rem",
        }}
      >
        <div style={{ fontSize: "0.9rem", color: "var(--text-dim)" }}>
          Simulados definidos em <code style={{ color: "var(--text)", background: "var(--surface2)", padding: "2px 6px", borderRadius: 4 }}>src/data/simulados.ts</code>
        </div>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button
            onClick={loadData}
            style={{ ...S.btn("ghost"), display: "flex", alignItems: "center", gap: 6 }}
            disabled={loading}
          >
            <IconRefresh size={16} className={loading ? "animate-spin" : ""} />
            Atualizar
          </button>

          {totalPending > 0 && (
            <button
              onClick={() => setIsAllModalOpen(true)}
              style={{ ...S.btn("green"), display: "flex", alignItems: "center", gap: 6 }}
              disabled={syncingAll}
            >
              <IconSend size={16} />
              Sincronizar Todos e Notificar Alunos ({totalPending})
            </button>
          )}
        </div>
      </div>

      {/* Lista de Simulados */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {items.map((item) => {
          const isPending = !item.isSynced;
          return (
            <div
              key={item.seedId}
              style={{
                ...S.card,
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                border: isPending ? "1px solid color-mix(in srgb, var(--accent) 30%, transparent)" : "1px solid color-mix(in srgb, var(--accent) 14%, transparent)",
                background: isPending ? "color-mix(in srgb, var(--accent) 3%, transparent)" : "var(--surface)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                    <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "var(--text)" }}>{item.titulo}</h3>
                    <span style={S.badge(item.premium ? "premium" : "free")}>
                      {item.premium ? "⭐ Premium" : "Gratuito"}
                    </span>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 20,
                        fontSize: ".68rem",
                        fontWeight: 700,
                        background:
                          item.dificuldade === "Fácil"
                            ? "color-mix(in srgb, var(--green) 12%, transparent)"
                            : item.dificuldade === "Difícil"
                              ? "color-mix(in srgb, var(--red) 12%, transparent)"
                              : "color-mix(in srgb, var(--accent) 12%, transparent)",
                        color:
                          item.dificuldade === "Fácil"
                            ? "var(--green)"
                            : item.dificuldade === "Difícil"
                              ? "var(--red)"
                              : "var(--accent)",
                      }}
                    >
                      {item.dificuldade}
                    </span>
                    {item.isSynced ? (
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 20,
                          fontSize: ".68rem",
                          fontWeight: 700,
                          background: "color-mix(in srgb, var(--green) 15%, transparent)",
                          color: "var(--green)",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <IconCheck size={12} /> Sincronizado no banco de dados
                      </span>
                    ) : (
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 20,
                          fontSize: ".68rem",
                          fontWeight: 700,
                          background: "color-mix(in srgb, var(--accent) 20%, transparent)",
                          color: "var(--accent)",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <IconAlertCircle size={12} /> Novo no Código (Pendente)
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-dim)", maxWidth: "800px" }}>
                    {item.descricao}
                  </p>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <button
                    onClick={() => handleOpenSyncModal(item)}
                    style={{
                      ...(isPending ? S.btn("green") : S.btn("ghost")),
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                    disabled={syncingId === item.seedId}
                  >
                    {isPending ? <IconBell size={15} /> : <IconRefresh size={15} />}
                    {isPending ? "Sincronizar e Notificar" : "Atualizar no Banco (Silencioso)"}
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1.25rem",
                  fontSize: "0.78rem",
                  color: "var(--text-dim)",
                  paddingTop: "0.5rem",
                  borderTop: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <IconClock size={14} /> {item.tempoLimiteMinutos} min de prova
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <IconFileText size={14} /> {item.totalQuestoes} questões
                </span>
                <span>
                  ID Seed: <code style={{ color: "var(--text)" }}>{item.seedId}</code>
                </span>
                {item.tags.length > 0 && (
                  <div style={{ display: "flex", gap: 4 }}>
                    {item.tags.map((t) => (
                      <span
                        key={t}
                        style={{
                          background: "color-mix(in srgb, var(--accent) 10%, transparent)",
                          color: "var(--text-dim)",
                          padding: "1px 6px",
                          borderRadius: 4,
                          fontSize: "0.72rem",
                        }}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Confirmação & Preview de Notificação Individual */}
      {modalOpen && selectedForSync && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(5, 10, 20, 0.8)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1rem",
          }}
        >
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)",
              borderRadius: 14,
              padding: "1.5rem",
              width: "100%",
              maxWidth: "520px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {selectedForSync.isSynced ? <IconRefresh size={20} color="var(--accent)" /> : <IconBell size={20} color="var(--accent)" />}
                <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "var(--text)" }}>
                  {selectedForSync.isSynced ? "Atualizar Simulado no Banco" : "Sincronizar & Notificar Alunos"}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "var(--text-dim)", cursor: "pointer" }}
              >
                <IconX size={18} />
              </button>
            </div>

            <div style={{ marginBottom: "1.25rem", color: "var(--text-dim)", fontSize: "0.88rem", lineHeight: 1.5 }}>
              {selectedForSync.isSynced ? (
                <>
                  O simulado <strong style={{ color: "var(--text)" }}>{selectedForSync.titulo}</strong> já existe no banco de dados.
                  A sincronização fará uma <strong style={{ color: "var(--green)" }}>atualização silenciosa</strong> no banco sem disparar novas notificações de "conteúdo novo" aos alunos.
                </>
              ) : (
                <>
                  Isso irá gravar o novo simulado <strong style={{ color: "var(--text)" }}>{selectedForSync.titulo}</strong> no banco de dados e <strong style={{ color: "var(--accent)" }}>disparará uma notificação no sino</strong> para todos os alunos cadastrados.
                </>
              )}
            </div>

            {/* Preview do Card de Notificação apenas se for NOVO */}
            {!selectedForSync.isSynced && (
              <div style={{ marginBottom: "1.5rem" }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-dim)", marginBottom: 6 }}>
                  PREVIEW DA NOTIFICAÇÃO (COMO O ALUNO RECEBERÁ NO SINO):
                </div>
                <div
                  style={{
                    background: "var(--surface2)",
                    border: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)",
                    borderRadius: 10,
                    padding: "1rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--accent)" }} />
                    <span style={{ fontWeight: 700, color: "var(--text)", fontSize: "0.9rem" }}>
                      Novo simulado disponível: {selectedForSync.titulo}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-dim)", marginBottom: 8 }}>
                    O simulado "{selectedForSync.titulo}" ({selectedForSync.dificuldade}) já está disponível para treino. Teste seus conhecimentos!
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--accent)", fontWeight: 600 }}>
                    Link de destino: /exercicios?tab=simulados
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button onClick={() => setModalOpen(false)} style={S.btn("ghost")}>
                Cancelar
              </button>
              <button
                onClick={handleConfirmSyncSingle}
                style={{ ...S.btn("green"), display: "flex", alignItems: "center", gap: 6 }}
                disabled={syncingId !== null}
              >
                <IconSend size={16} />
                {syncingId ? "Processando..." : selectedForSync.isSynced ? "Atualizar Dados" : "Confirmar & Notificar Alunos"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação em Lote */}
      {isAllModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(5, 10, 20, 0.8)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1rem",
          }}
        >
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)",
              borderRadius: 14,
              padding: "1.5rem",
              width: "100%",
              maxWidth: "500px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "var(--text)" }}>
                Sincronizar Todos os Simulados
              </h3>
              <button
                onClick={() => setIsAllModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "var(--text-dim)", cursor: "pointer" }}
              >
                <IconX size={18} />
              </button>
            </div>

            <p style={{ color: "var(--text-dim)", fontSize: "0.88rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
              Todos os {totalSeed} simulados do seed serão gravados e atualizados no banco de dados.
              <br />
              {totalPending > 1 ? (
                <span style={{ color: "var(--accent)", marginTop: 6, display: "block" }}>
                  💡 Para evitar rajadas, os {totalPending} novos simulados gerarão <strong>uma única notificação consolidada</strong> no sino dos alunos.
                </span>
              ) : totalPending === 1 ? (
                <span style={{ color: "var(--accent)", marginTop: 6, display: "block" }}>
                  💡 O novo simulado pendente gerará 1 notificação no sino dos alunos.
                </span>
              ) : (
                <span style={{ color: "var(--green)", marginTop: 6, display: "block" }}>
                  💡 Todos os simulados já estavam sincronizados; a operação fará apenas uma atualização silenciosa no banco.
                </span>
              )}
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button onClick={() => setIsAllModalOpen(false)} style={S.btn("ghost")}>
                Cancelar
              </button>
              <button
                onClick={handleConfirmSyncAll}
                style={{ ...S.btn("green"), display: "flex", alignItems: "center", gap: 6 }}
                disabled={syncingAll}
              >
                <IconSend size={16} />
                {syncingAll ? "Sincronizando..." : "Sincronizar Tudo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
}

