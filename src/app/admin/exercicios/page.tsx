"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useConfirmacao } from "@/components/ConfirmDialog";
import { AdminPageShell, S } from "@/components/AdminShell";
import { getAdminToken } from "@/lib/adminToken";
import { makeAdminApi } from "@/lib/adminApi";
import { Skeleton } from "@/components/Loading";

interface Questao {
  enunciado: string;
  alternativas: { A: string; B: string; C: string; D: string; E?: string };
  respostaCorreta: string;
  dificuldade: 'Fácil' | 'Médio' | 'Difícil';
  explicacao: string;
  imagemEnunciado?: string;
  imagemExplicacao?: string;
}

interface Exercicio {
  _id: string;
  titulo: string;
  conteudo_id: { _id: string; nome: string } | string;
  dificuldade?: "Fácil" | "Médio" | "Difícil"; // legado / calculado
  tipoAcesso: "free" | "premium";
  questoes: Questao[];
  createdAt: string;
}

const emptyForm = {
  titulo: "",
  conteudo_id: "",
  tipoAcesso: "premium" as "free" | "premium",
  questoes: [] as Questao[],
};

export default function ExerciciosPage() {
  const { confirmar, dialogo } = useConfirmacao();
  const [exercicios, setExercicios] = useState<Exercicio[]>([]);
  const [conteudos, setConteudos]   = useState<{ _id: string; nome: string }[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [editando, setEditando]     = useState<Exercicio | null>(null);
  const [filtroConteudo, setFiltroConteudo]       = useState("todos");
  const [filtroDificuldade, setFiltroDificuldade] = useState("todas");
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    const token = getAdminToken();
    if (!token) return;
    setLoading(true);
    const [exs, conts] = await Promise.all([
      makeAdminApi(token).get(`/api/admin/exercicios?conteudoId=${filtroConteudo}&dificuldade=${filtroDificuldade}`),
      makeAdminApi(token).get("/api/admin/conteudos"),
    ]);
    setExercicios(Array.isArray(exs) ? exs : []);
    setConteudos(Array.isArray(conts) ? conts : []);
    setLoading(false);
  }, [filtroConteudo, filtroDificuldade]);

  useEffect(() => { load(); }, [load]);

  const resetForm = () => { setForm(emptyForm); setEditando(null); };

  const addQuestao = () =>
    setForm((f) => ({
      ...f,
      questoes: [...f.questoes, { enunciado: "", alternativas: { A: "", B: "", C: "", D: "", E: "" }, respostaCorreta: "A", dificuldade: "Fácil" as const, explicacao: "", imagemEnunciado: "", imagemExplicacao: "" }],
    }));

  const removeQuestao = (i: number) =>
    setForm((f) => ({ ...f, questoes: f.questoes.filter((_, idx) => idx !== i) }));

  const updateQuestao = (i: number, field: string, value: string) => {
    setForm((f) => {
      const qs = [...f.questoes];
      const q  = { ...qs[i] };
      if (field === "enunciado") q.enunciado = value;
      else if (field === "respostaCorreta") q.respostaCorreta = value;
      else if (field === "dificuldade") q.dificuldade = value as Questao['dificuldade'];
      else if (field === "explicacao") q.explicacao = value;
      else if (field === "imagemEnunciado") q.imagemEnunciado = value;
      else if (field === "imagemExplicacao") q.imagemExplicacao = value;
      else if (field.startsWith("alternativas.")) {
        const alt = field.split(".")[1] as keyof typeof q.alternativas;
        q.alternativas = { ...q.alternativas, [alt]: value };
        if (alt === "E" && !value.trim() && q.respostaCorreta === "E") {
          q.respostaCorreta = "A";
        }
      }
      qs[i] = q;
      return { ...f, questoes: qs };
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, i: number, field: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('Formato de imagem inválido. Use JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('A imagem é muito grande. O limite é de 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      updateQuestao(i, field, base64);
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // clear input
  };

  const temImagem = (img: any): boolean => {
    if (!img) return false;
    if (typeof img === "string") return img.trim().length > 0;
    if (typeof img === "object") {
      if (img.url && typeof img.url === "string") return img.url.trim().length > 0;
      if (img.src && typeof img.src === "string") return img.src.trim().length > 0;
      return true;
    }
    return Boolean(img);
  };

  const temTexto = (txt: any): boolean => {
    if (!txt) return false;
    if (typeof txt === "string") return txt.trim().length > 0;
    return Boolean(txt);
  };

  const salvar = async () => {
    if (!form.titulo || !form.conteudo_id) return alert("Preencha o título e o módulo.");
    if (form.questoes.length === 0) return alert("Adicione pelo menos uma questão.");

    for (let i = 0; i < form.questoes.length; i++) {
      const q = form.questoes[i] as any;
      const possuiTexto = temTexto(q.enunciado);
      const possuiImagem = temImagem(q.imagemEnunciado || q.imagem || q.imageUrl || q.imagemUrl || q.image);
      
      if (!possuiTexto && !possuiImagem) {
        return alert(`Questão ${i + 1}: Adicione um enunciado em texto ou anexe uma imagem.`);
      }
      if (
        !q.alternativas?.A?.trim() ||
        !q.alternativas?.B?.trim() ||
        !q.alternativas?.C?.trim() ||
        !q.alternativas?.D?.trim()
      ) {
        return alert(`Questão ${i + 1}: As alternativas A, B, C e D são obrigatórias (mínimo 4).`);
      }

      const ePreenchida = Boolean(q.alternativas?.E?.trim());
      const validLetters = ["A", "B", "C", "D", ...(ePreenchida ? ["E"] : [])];

      if (!q.respostaCorreta || !validLetters.includes(q.respostaCorreta)) {
        return alert(`Questão ${i + 1}: A resposta correta ("${q.respostaCorreta || ''}") deve corresponder a uma das alternativas efetivamente preenchidas.`);
      }
    }

    const token = getAdminToken();
    if (!token) return;

    try {
      if (editando) {
        await makeAdminApi(token).patch("/api/admin/exercicios", { id: editando._id, ...form });
      } else {
        await makeAdminApi(token).post("/api/admin/exercicios", form);
      }
      setShowForm(false);
      resetForm();
      load();
    } catch (err: any) {
      console.error("[Erro ao salvar exercício]:", err);
      alert(err.message || "Erro ao salvar exercício.");
    }
  };

  const editar = (ex: Exercicio) => {
    setEditando(ex);
    setForm({
      titulo: ex.titulo,
      conteudo_id: typeof ex.conteudo_id === "string" ? ex.conteudo_id : ex.conteudo_id._id,
      tipoAcesso: ex.tipoAcesso,
      questoes: (ex.questoes || []).map((q: any) => ({
        ...q,
        enunciado: q.enunciado ?? "",
        alternativas: q.alternativas ?? { A: "", B: "", C: "", D: "", E: "" },
        respostaCorreta: q.respostaCorreta ?? "A",
        dificuldade: q.dificuldade ?? 'Fácil',
        explicacao: q.explicacao ?? "",
        imagemEnunciado: q.imagemEnunciado || q.imagem || q.imageUrl || q.imagemUrl || "",
        imagemExplicacao: q.imagemExplicacao || q.explicacaoImagem || "",
      })),
    });
    setShowForm(true);
  };

  const deletar = async (id: string, titulo: string) => {
    if (!(await confirmar({ titulo: `Deletar o exercício "${titulo}"?`, confirmarTexto: "Deletar", perigo: true }))) return;
    const token = getAdminToken();
    if (!token) return;
    await makeAdminApi(token).del("/api/admin/exercicios", { id });
    load();
  };

  return (
    <AdminPageShell activeId="exercicios" title="Gestão de Exercícios" backHref="/admin">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>Exercícios</h2>
        <button style={S.btn("green")} onClick={() => { resetForm(); setShowForm(true); }}>
          + Novo Exercício
        </button>
      </div>

      {showForm ? (
        <div style={{ ...S.card, marginBottom: "2rem" }}>
          <h3 style={{ marginBottom: "1.25rem", fontFamily: "var(--font-display)", fontWeight: 700 }}>
            {editando ? "Editar Exercício" : "Novo Exercício"}
          </h3>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            <div style={{ gridColumn: "span 2" }}>
              <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".3rem" }}>Título</label>
              <input style={S.input} value={form.titulo} onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))} placeholder="Ex: Exercícios de Fixação - Módulo 1" />
            </div>
            <div>
              <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".3rem" }}>Módulo Vinculado</label>
              <select style={{ ...S.select, width: "100%" }} value={form.conteudo_id} onChange={(e) => setForm((f) => ({ ...f, conteudo_id: e.target.value }))}>
                <option value="">Selecione um módulo...</option>
                {conteudos.map((c) => <option key={c._id} value={c._id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".3rem" }}>Tipo de Acesso</label>
              <select style={{ ...S.select, width: "100%" }} value={form.tipoAcesso} onChange={(e) => setForm((f) => ({ ...f, tipoAcesso: e.target.value as any }))}>
                <option value="free">Gratuito</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h4 style={{ fontSize: "0.9rem", fontWeight: 700 }}>Questões ({form.questoes.length})</h4>
              <button style={S.btn("ghost")} onClick={addQuestao}>+ Adicionar Questão</button>
            </div>
            {form.questoes.map((q, i) => (
              <div key={i} style={{ background: "color-mix(in srgb, var(--accent) 5%, transparent)", border: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)", borderRadius: 10, padding: "1.25rem", marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--accent)" }}>Questão {i + 1}</span>
                  <button style={{ ...S.btn("danger"), padding: "2px 8px", fontSize: ".75rem" }} onClick={() => removeQuestao(i)}>Remover</button>
                </div>
                <div style={{ marginBottom: "1rem" }}>
                  <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".3rem" }}>Enunciado</label>
                  <textarea style={{ ...S.input, minHeight: 80, resize: "vertical", marginBottom: ".5rem" } as React.CSSProperties} value={q.enunciado} onChange={(e) => updateQuestao(i, "enunciado", e.target.value)} />
                  <div style={{ display: "flex", flexDirection: "column", gap: ".5rem" }}>
                    <label style={{ fontSize: ".75rem", color: "var(--text-dim)", display: "flex", alignItems: "center", gap: ".4rem", cursor: "pointer" }}>
                      <span style={{ padding: "4px 8px", background: "color-mix(in srgb, var(--accent) 10%, transparent)", color: "var(--accent)", borderRadius: "4px", fontWeight: 600 }}>+ Anexar Imagem</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => handleImageUpload(e, i, "imagemEnunciado")} />
                    </label>
                    {q.imagemEnunciado && (
                      <div style={{ position: "relative", width: "fit-content", maxWidth: "100%" }}>
                        <img src={q.imagemEnunciado} alt="Preview" style={{ maxWidth: "200px", borderRadius: "6px", border: "1px solid var(--border)" }} />
                        <button style={{ position: "absolute", top: -8, right: -8, background: "var(--red)", color: "#fff", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".75rem" }} onClick={() => updateQuestao(i, "imagemEnunciado", "")}>✕</button>
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
                  {(["A", "B", "C", "D", "E"] as const).map((alt) => (
                    <div key={alt}>
                      <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".2rem" }}>
                        Alternativa {alt} {alt === "E" && <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>(opcional)</span>}
                      </label>
                      <input style={S.input} value={q.alternativas[alt] ?? ""} onChange={(e) => updateQuestao(i, `alternativas.${alt}`, e.target.value)} />
                    </div>
                  ))}
                  <div>
                    <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".2rem" }}>Resposta Correta</label>
                    <select style={{ ...S.select, width: "100%" }} value={q.respostaCorreta} onChange={(e) => updateQuestao(i, "respostaCorreta", e.target.value)}>
                      {["A", "B", "C", "D", ...(q.alternativas?.E?.trim() ? ["E"] : [])].map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".2rem" }}>Dificuldade</label>
                    <select
                      style={{ ...S.select, width: "100%",
                        color: q.dificuldade === "Fácil" ? "var(--green)" : q.dificuldade === "Médio" ? "var(--accent)" : "var(--red)",
                        fontWeight: 700,
                      }}
                      value={q.dificuldade ?? "Fácil"}
                      onChange={(e) => updateQuestao(i, "dificuldade", e.target.value)}
                    >
                      <option value="Fácil" style={{ color: "var(--green)" }}>Fácil</option>
                      <option value="Médio" style={{ color: "var(--accent)" }}>Médio</option>
                      <option value="Difícil" style={{ color: "var(--red)" }}>Difícil</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: ".72rem", color: "var(--text-dim)", display: "block", marginBottom: ".3rem" }}>Explicação / gabarito comentado <span style={{ color: "var(--text-dim)" }}>(opcional)</span></label>
                  <textarea style={{ ...S.input, minHeight: 60, resize: "vertical", marginBottom: ".5rem" } as React.CSSProperties} value={q.explicacao} onChange={(e) => updateQuestao(i, "explicacao", e.target.value)} placeholder="Ex: A alternativa correta é A porque..." />
                  <div style={{ display: "flex", flexDirection: "column", gap: ".5rem" }}>
                    <label style={{ fontSize: ".75rem", color: "var(--text-dim)", display: "flex", alignItems: "center", gap: ".4rem", cursor: "pointer" }}>
                      <span style={{ padding: "4px 8px", background: "color-mix(in srgb, var(--accent) 10%, transparent)", color: "var(--accent)", borderRadius: "4px", fontWeight: 600 }}>+ Anexar Imagem</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => handleImageUpload(e, i, "imagemExplicacao")} />
                    </label>
                    {q.imagemExplicacao && (
                      <div style={{ position: "relative", width: "fit-content", maxWidth: "100%" }}>
                        <img src={q.imagemExplicacao} alt="Preview" style={{ maxWidth: "200px", borderRadius: "6px", border: "1px solid var(--border)" }} />
                        <button style={{ position: "absolute", top: -8, right: -8, background: "var(--red)", color: "#fff", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".75rem" }} onClick={() => updateQuestao(i, "imagemExplicacao", "")}>✕</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button style={S.btn("primary")} onClick={salvar}>Salvar Exercício</button>
            <button style={S.btn("ghost")} onClick={() => { setShowForm(false); resetForm(); }}>Cancelar</button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem" }}>
            <select style={S.select} value={filtroConteudo} onChange={(e) => setFiltroConteudo(e.target.value)}>
              <option value="todos">Todos os módulos</option>
              {conteudos.map((c) => <option key={c._id} value={c._id}>{c.nome}</option>)}
            </select>
            <select style={S.select} value={filtroDificuldade} onChange={(e) => setFiltroDificuldade(e.target.value)}>
              <option value="todas">Todas as dificuldades</option>
              {["Fácil", "Médio", "Difícil"].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div style={S.card}>
            {loading ? (
              <Skeleton variant="rows" count={6} label="Carregando exercícios" />
            ) : exercicios.length === 0 ? (
              <div style={{ color: "var(--text-dim)", padding: "2rem", textAlign: "center" }}>Nenhum exercício encontrado.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".82rem" }}>
                  <thead>
                    <tr style={{ color: "var(--text-dim)" }}>
                      {["Exercício", "Módulo", "Dificuldade", "Acesso", "Questões", "Ações"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {exercicios.map((ex) => (
                      <tr key={ex._id} style={{ borderBottom: "1px solid color-mix(in srgb, var(--accent) 6%, transparent)" }}>
                        <td style={{ padding: ".75rem" }}>
                          <div style={{ fontWeight: 600 }}>{ex.titulo}</div>
                          <div style={{ fontSize: ".75rem", color: "var(--text-dim)" }}>
                            Cadastrado em {new Date(ex.createdAt).toLocaleDateString("pt-BR")}
                          </div>
                        </td>
                        <td style={{ padding: ".75rem" }}>{(ex.conteudo_id as any)?.nome}</td>
                        <td style={{ padding: ".75rem" }}>
                          {(() => {
                            const facil  = ex.questoes.filter((q: any) => q.dificuldade === 'Fácil').length;
                            const medio  = ex.questoes.filter((q: any) => q.dificuldade === 'Médio').length;
                            const dificil = ex.questoes.filter((q: any) => q.dificuldade === 'Difícil').length;
                            const total  = ex.questoes.length;
                            const semDif = total > 0 && (facil + medio + dificil) === 0;
                            if (total === 0) return <span style={{ color: "var(--text-dim)", fontSize: ".78rem" }}>—</span>;
                            if (semDif) return <span style={{ color: "var(--text-dim)", fontSize: ".78rem" }}>Legado</span>;
                            return (
                              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                                {facil   > 0 && <span style={{ fontSize: ".75rem", fontWeight: 700, color: "var(--green)", background: "color-mix(in srgb, var(--green) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--green) 25%, transparent)", borderRadius: 6, padding: "2px 6px" }}>{facil}F</span>}
                                {medio   > 0 && <span style={{ fontSize: ".75rem", fontWeight: 700, color: "var(--accent)", background: "color-mix(in srgb, var(--accent) 12%, transparent)",  border: "1px solid color-mix(in srgb, var(--accent) 25%, transparent)",  borderRadius: 6, padding: "2px 6px" }}>{medio}M</span>}
                                {dificil > 0 && <span style={{ fontSize: ".75rem", fontWeight: 700, color: "var(--red)", background: "color-mix(in srgb, var(--red) 12%, transparent)",  border: "1px solid color-mix(in srgb, var(--red) 25%, transparent)",  borderRadius: 6, padding: "2px 6px" }}>{dificil}D</span>}
                              </div>
                            );
                          })()}
                        </td>
                        <td style={{ padding: ".75rem" }}>
                          <span style={S.badge(ex.tipoAcesso)}>{ex.tipoAcesso}</span>
                        </td>
                        <td style={{ padding: ".75rem" }}>{ex.questoes.length}</td>
                        <td style={{ padding: ".75rem" }}>
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            <button style={S.btn("ghost")} onClick={() => editar(ex)}>Editar</button>
                            <button style={S.btn("danger")} onClick={() => deletar(ex._id, ex.titulo)}>Excluir</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
      {dialogo}
    </AdminPageShell>
  );
}
