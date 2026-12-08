"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Line,
  ComposedChart
} from "recharts";
import { AdminPageShell, S } from "@/components/AdminShell";
import { getAdminToken } from "@/lib/adminToken";
import { makeAdminApi } from "@/lib/adminApi";
import { Skeleton } from "@/components/Loading";
import { IconMoodSmile, IconNotes } from "@tabler/icons-react";

export default function ReviewsPage() {
  const [data, setData]       = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sentiment, setSentiment] = useState("");
  const [plan, setPlan]       = useState("");

  const load = useCallback(async () => {
    const token = getAdminToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await makeAdminApi(token).get(`/api/admin/reviews?sentiment=${sentiment}&plan=${plan}`);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [sentiment, plan]);

  useEffect(() => { load(); }, [load]);

  if (!data && loading) {
    return (
      <AdminPageShell activeId="feedbacks" title="Reviews e Satisfação" backHref="/admin">
        <Skeleton variant="rows" label="Carregando avaliações" />
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell activeId="feedbacks" title="Reviews e Satisfação" backHref="/admin">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>Feedback dos Alunos</h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <select style={S.select} value={sentiment} onChange={e => setSentiment(e.target.value)}>
            <option value="">Todos os sentimentos</option>
            <option value="positive">Positivos (4-5)</option>
            <option value="neutral">Neutros (3)</option>
            <option value="negative">Negativos (1-2)</option>
          </select>
          <select style={S.select} value={plan} onChange={e => setPlan(e.target.value)}>
            <option value="">Todos os planos</option>
            <option value="free">Free</option>
            <option value="premium">Premium</option>
          </select>
        </div>
      </div>

      {/* Stats cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        <div style={{ ...S.card, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-dim)", marginBottom: "0.25rem" }}>Média Geral</div>
            <div style={{ fontSize: "2rem", fontWeight: 600, color: "var(--accent)" }}>{data?.stats?.averageRating || 0} ★</div>
          </div>
          <div style={{ fontSize: "2rem" }}>⭐</div>
        </div>
        <div style={{ ...S.card, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-dim)", marginBottom: "0.25rem" }}>Índice de Satisfação</div>
            <div style={{ fontSize: "2rem", fontWeight: 600, color: "var(--green)" }}>{data?.stats?.satisfaction || 0}%</div>
          </div>
          <div style={{ color: "var(--text-dim)" }}><IconMoodSmile size={28} stroke={1.5} aria-hidden="true" /></div>
        </div>
        <div style={{ ...S.card, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-dim)", marginBottom: "0.25rem" }}>Total de Reviews</div>
            <div style={{ fontSize: "2rem", fontWeight: 600, color: "var(--accent)" }}>{data?.stats?.total || 0}</div>
          </div>
          <div style={{ color: "var(--text-dim)" }}><IconNotes size={28} stroke={1.5} aria-hidden="true" /></div>
        </div>
      </div>

      {/* Sentimento breakdown */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem", marginBottom: "2rem" }}>
        <div style={{ ...S.card, padding: "1rem", borderLeft: "4px solid var(--green)" }}>
          <div style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>Positivos (4-5 ★)</div>
          <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text)" }}>{data?.stats?.positive || 0}</div>
        </div>
        <div style={{ ...S.card, padding: "1rem", borderLeft: "4px solid var(--accent)" }}>
          <div style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>Neutros (3 ★)</div>
          <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text)" }}>{data?.stats?.neutral || 0}</div>
        </div>
        <div style={{ ...S.card, padding: "1rem", borderLeft: "4px solid var(--red)" }}>
          <div style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>Negativos (1-2 ★)</div>
          <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text)" }}>{data?.stats?.negative || 0}</div>
        </div>
      </div>

      {/* Chart: Tendência 30 dias com MM7 */}
      <div style={{ ...S.card, marginBottom: "2rem" }}>
        <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", marginBottom: "1.5rem" }}>
          Tendência de Satisfação (30 dias)
        </h3>
        <ResponsiveContainer width="100%" height={250}>
          <ComposedChart data={data?.trend || []} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="color-mix(in srgb, var(--accent) 10%, transparent)" vertical={false} />
            <XAxis dataKey="label" stroke="var(--text-dim)" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke="var(--text-dim)" fontSize={11} tickLine={false} axisLine={false} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} />
            <Tooltip
              contentStyle={{ backgroundColor: "var(--surface2)", borderColor: "color-mix(in srgb, var(--accent) 18%, transparent)", borderRadius: "8px", fontSize: "12px" }}
              labelStyle={{ color: "var(--text-dim)", marginBottom: "0.25rem" }}
            />
            {/* Daily Avg */}
            <Area type="monotone" dataKey="avg" name="Média Diária" stroke="var(--accent)" fillOpacity={1} fill="url(#colorAvg)" />
            {/* 7-Day Moving Average */}
            <Line type="monotone" dataKey="ma7" name="Média Móvel 7D" stroke="var(--accent)" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div style={S.card}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".82rem" }}>
            <thead>
              <tr style={{ color: "var(--text-dim)" }}>
                <th style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)" }}>Aluno</th>
                <th style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)" }}>Nota</th>
                <th style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)" }}>Sentimento</th>
                <th style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)" }}>Progresso/Plataforma</th>
                <th style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)" }}>Feedback</th>
                <th style={{ textAlign: "left", padding: ".5rem .75rem", borderBottom: "1px solid color-mix(in srgb, var(--accent) 10%, transparent)" }}>Data</th>
              </tr>
            </thead>
            <tbody>
              {data?.reviews?.map((f: any) => (
                <tr key={f._id} style={{ borderBottom: "1px solid color-mix(in srgb, var(--accent) 6%, transparent)" }}>
                  <td style={{ padding: ".6rem .75rem" }}>
                    <div style={{ fontWeight: 600 }}>{f.name}</div>
                    <div style={{ fontSize: ".75rem", color: "var(--text-dim)" }}>{f.email}</div>
                    <span style={S.badge(f.plan)}>{f.plan}</span>
                  </td>
                  <td style={{ padding: ".6rem .75rem", color: "var(--accent)", fontWeight: 700 }}>{f.rating} ★</td>
                  <td style={{ padding: ".6rem .75rem" }}>
                    {f.sentiment === 'positive' && <span style={{ color: "var(--green)", fontWeight: 600 }}>Positivo</span>}
                    {f.sentiment === 'neutral' && <span style={{ color: "var(--accent)", fontWeight: 600 }}>Neutro</span>}
                    {f.sentiment === 'negative' && <span style={{ color: "var(--red)", fontWeight: 600 }}>Negativo</span>}
                  </td>
                  <td style={{ padding: ".6rem .75rem", fontSize: "0.75rem", color: "var(--text-dim)" }}>
                    <div><span style={{color: "var(--text-dim)"}}>Prog:</span> {f.progress_feeling}</div>
                    <div><span style={{color: "var(--text-dim)"}}>Gosta:</span> {f.likes_platform}</div>
                  </td>
                  <td style={{ padding: ".6rem .75rem", color: "var(--text-dim)", maxWidth: 300, whiteSpace: "normal" }}>
                    <div style={{ fontStyle: f.text ? 'italic' : 'normal' }}>{f.text || <em style={{opacity: 0.5}}>Sem comentário</em>}</div>
                    {f.suggestion && (
                      <div style={{marginTop: '0.4rem', borderLeft: '2px solid color-mix(in srgb, var(--accent) 20%, transparent)', paddingLeft: '0.5rem'}}>
                        <span style={{fontSize: '.75rem', color: 'var(--text-dim)', display: 'block'}}>Sugestão:</span>
                        {f.suggestion}
                      </div>
                    )}
                    {f.requested_content && (
                      <div style={{marginTop: '0.4rem', color: 'var(--accent)', fontSize: '0.75rem'}}>
                        Deseja ver: <strong>{f.requested_content}</strong>
                      </div>
                    )}
                  </td>
                  <td style={{ padding: ".6rem .75rem", color: "var(--text-dim)", whiteSpace: 'nowrap' }}>
                    {new Date(f.date).toLocaleDateString("pt-BR")}
                  </td>
                </tr>
              ))}
              {data?.reviews?.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: "1.5rem", color: "var(--text-dim)", textAlign: "center" }}>
                    Nenhum feedback encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminPageShell>
  );
}
