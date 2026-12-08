"use client";
import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useAuth } from "../AuthContext";
import type { AulaComStatus, Page } from "@/types";
import { CONTEUDOS_SEED, CATEGORIA_CORES } from "@/data/conteudos";
import { Skeleton } from "@/components/Loading";
import { IconCircleCheck, IconFileDownload } from "@tabler/icons-react";

interface Props {
  conteudoId: string;
  conteudoNome?: string;
  onNavigate: (p: Page) => void;
  onOpenAuth: (tab: "login" | "register") => void;
  onOpenUpgrade?: () => void;
}

// ── Títulos realistas por conteúdo ────────────────────────────────────────────
const TITULOS_MOCK: Record<string, string[]> = {
  "Matemática Básica": [
    "Números inteiros e operações",
    "Frações e decimais",
    "Potências e raízes",
    "Expressões numéricas",
    "MMC e MDC",
    "Números racionais",
    "Ordem de grandeza",
    "Revisão e simulado",
  ],
  "Razão e Proporção": [
    "O que é razão",
    "Proporção e propriedades",
    "Grandezas diretamente proporcionais",
    "Grandezas inversamente proporcionais",
    "Regra de três simples",
    "Problemas com proporção",
  ],
  Porcentagem: [
    "Conceito de porcentagem",
    "Cálculo de porcentagem",
    "Acréscimo e desconto",
    "Juros simples",
    "Juros compostos",
    "Taxa percentual",
    "Problemas ENEM",
  ],
  "Regra de Três": [
    "Regra de três simples direta",
    "Regra de três simples inversa",
    "Regra de três composta",
    "Problemas práticos",
    "Casos especiais",
  ],
  "Potenciação e Radiciação": [
    "Potências inteiras",
    "Propriedades das potências",
    "Notação científica",
    "Raiz quadrada",
    "Raiz cúbica",
    "Propriedades da radiciação",
    "Operações com radicais",
  ],
  "Expressões Algébricas": [
    "Monômios",
    "Polinômios",
    "Adição de polinômios",
    "Multiplicação de polinômios",
    "Divisão algébrica",
    "Valor numérico",
  ],
  "Produtos Notáveis": [
    "Quadrado da soma",
    "Quadrado da diferença",
    "Produto da soma pela diferença",
    "Cubo da soma",
    "Cubo da diferença",
  ],
  Fatoração: [
    "Fator comum em evidência",
    "Agrupamento",
    "Diferença de dois quadrados",
    "Trinômio quadrado perfeito",
    "Soma/diferença de cubos",
    "Trinômio geral",
  ],
  "Equações do 1º Grau": [
    "Conceito de equação",
    "Equações equivalentes",
    "Resolução de equações",
    "Problemas do 1º grau",
    "Equações com frações",
    "Aplicações práticas",
  ],
  "Equações do 2º Grau": [
    "Forma geral",
    "Fórmula de Bhaskara",
    "Discriminante (Δ)",
    "Natureza das raízes",
    "Relações de Girard",
    "Equações incompletas",
    "Problemas com x²",
    "Aplicações no ENEM",
  ],
  Inequações: [
    "Inequações do 1º grau",
    "Resolução e representação",
    "Inequações do 2º grau",
    "Estudo do sinal",
    "Inequações produto/quociente",
    "Sistemas de inequações",
  ],
  "Sistemas Lineares": [
    "Conceito de sistema",
    "Método da substituição",
    "Método da adição",
    "Método da comparação",
    "Interpretação gráfica",
    "Sistemas impossíveis/indeterminados",
    "Problemas com sistemas",
  ],
  "Função Afim": [
    "Conceito de função",
    "Lei de formação",
    "Coeficientes angular e linear",
    "Gráfico da função afim",
    "Zeros da função",
    "Função crescente e decrescente",
    "Problemas com função afim",
    "Aplicações no ENEM",
  ],
  "Função Quadrática": [
    "Forma geral ax²+bx+c",
    "Coeficientes a, b e c",
    "Vértice da parábola",
    "Zeros da função quadrática",
    "Gráfico e concavidade",
    "Máximo e mínimo",
    "Inequação do 2º grau",
    "Problemas de otimização",
    "Questões ENEM",
  ],
  "Função Exponencial": [
    "Definição e propriedades",
    "Gráfico da exponencial",
    "Crescimento exponencial",
    "Decaimento exponencial",
    "Equações exponenciais",
    "Aplicações práticas",
    "Questões vestibulares",
  ],
  "Função Logarítmica": [
    "Definição de logaritmo",
    "Propriedades dos logaritmos",
    "Log na base 10 e natural",
    "Equações logarítmicas",
    "Inequações logarítmicas",
    "Mudança de base",
    "Aplicações",
    "Questões ENEM",
  ],
  "Geometria Plana": [
    "Ponto, reta e plano",
    "Ângulos e classificação",
    "Triângulos",
    "Quadriláteros",
    "Polígonos regulares",
    "Círculo e circunferência",
    "Áreas de figuras planas",
    "Teorema de Pitágoras",
    "Semelhança",
    "Questões ENEM",
  ],
  "Geometria Espacial": [
    "Prismas — área e volume",
    "Pirâmides",
    "Cilindro",
    "Cone",
    "Esfera",
    "Poliedros de Platão",
    "Troncos",
    "Planificação",
    "Questões vestibulares",
  ],
  "Geometria Analítica": [
    "Sistema cartesiano",
    "Distância entre dois pontos",
    "Ponto médio e divisão",
    "Equação da reta",
    "Posições relativas de retas",
    "Distância ponto-reta",
    "Circunferência",
    "Cônicas",
    "Problemas ENEM",
    "Questões vestibulares",
  ],
  Trigonometria: [
    "Razões trigonométricas",
    "Seno, cosseno e tangente",
    "Triângulo retângulo",
    "Tabela trigonométrica",
    "Lei dos senos",
    "Lei dos cossenos",
    "Funções trigonométricas",
    "Gráficos",
    "Equações trig",
    "Questões ENEM",
  ],
  Estatística: [
    "Dados e tabelas",
    "Gráficos estatísticos",
    "Média aritmética",
    "Mediana",
    "Moda",
    "Desvio médio",
    "Variância",
    "Desvio padrão",
  ],
  Probabilidade: [
    "Espaço amostral",
    "Eventos e operações",
    "Probabilidade clássica",
    "Probabilidade condicional",
    "Eventos independentes",
    "Combinatória e probabilidade",
    "Questões ENEM",
  ],
  "Análise Combinatória": [
    "Princípio multiplicativo",
    "Fatorial",
    "Arranjos simples",
    "Permutações simples",
    "Permutações com repetição",
    "Combinações simples",
    "Aplicações",
    "Questões vestibulares",
    "Simulado ENEM",
  ],
  "Progressões (PA e PG)": [
    "PA — conceito e termo geral",
    "PA — soma dos termos",
    "PA — inserção de meios",
    "PG — conceito e razão",
    "PG — termo geral",
    "PG — soma dos termos",
    "PG infinita",
    "Questões ENEM",
  ],
};

// ── Gerador de aulas mock ─────────────────────────────────────────────────────
function mockAulas(
  nome: string,
  total: number,
  totalmenteGratuito: boolean,
): AulaComStatus[] {
  const titulos = TITULOS_MOCK[nome] ?? [];
  const duracoes = [
    "08:30",
    "11:15",
    "09:45",
    "14:20",
    "07:55",
    "12:40",
    "10:10",
    "13:05",
    "08:50",
    "15:30",
  ];

  // Vídeo de demonstração (sem copyright — "Big Buck Bunny", Blender Foundation,
  // licença Creative Commons CC BY 3.0) usado só para simular o player com as
  // aulas mockadas em dev, já que ainda não há vídeos reais cadastrados no banco.
  // Só aparece fora de produção, pra nunca vazar num ambiente real.
  const DEMO_VIDEO_URL = "";

  return Array.from({ length: total }, (_, i) => ({
    _id: `aula-${nome.replace(/\s/g, "-").toLowerCase()}-${i}`,
    titulo: titulos[i] ?? `Aula ${i + 1} — ${nome}`,
    descricao: "Aula disponível para assinantes.",
    video_url: DEMO_VIDEO_URL,
    duracao: duracoes[i % duracoes.length],
    conteudo_id: nome,
    ordem: i + 1,
    tipo: totalmenteGratuito ? "free" : "premium",
    concluida: false,
    bloqueada: false,
  }));
}

// ── Ícone SVG de cadeado ──────────────────────────────────────────────────────
function LockIcon({
  size = 24,
  color = "currentColor",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

// ── Tela de bloqueio premium ──────────────────────────────────────────────────
function PremiumLockScreen({
  conteudoNome,
  totalAulas,
  aulaAtiva,
  onNavigate,
  onOpenAuth,
  isLoggedIn,
  onOpenUpgrade,
}: {
  conteudoNome: string;
  totalAulas: number;
  aulaAtiva: AulaComStatus | null;
  onNavigate: (p: Page) => void;
  onOpenAuth: (tab: "login" | "register") => void;
  isLoggedIn: boolean;
  onOpenUpgrade?: () => void;
}) {
  return (
    <div className="premium-lock-screen">
      {/* Glow de fundo decorativo */}
      <div
        style={{
          position: "absolute",
          top: "30%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 320,
          height: 320,
          background:
            "transparent",
          pointerEvents: "none",
        }}
      />

      {/* Ícone de cadeado */}
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: "50%",
          background:
            "color-mix(in srgb, var(--accent) 14%, var(--surface))",
          border: "1px solid color-mix(in srgb, var(--accent) 35%, var(--border))",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "1.25rem",
          
        }}
      >
        <LockIcon size={32} color="var(--accent)" />
      </div>

      {/* Título da aula selecionada ou nome do curso */}
      {aulaAtiva && (
        <div
          style={{
            fontSize: ".72rem",
            color: "var(--text-dim)",
            marginBottom: ".3rem",
          }}
        >
          {conteudoNome}
        </div>
      )}
      <div
        style={{
          fontFamily: "var(--font-display)",
          fontSize: aulaAtiva ? "1.1rem" : "1.35rem",
          fontWeight: 600,
          color: "var(--text)",
          marginBottom: ".35rem",
          letterSpacing: "-0.01em",
          maxWidth: 380,
          textAlign: "center",
          lineHeight: 1.3,
        }}
      >
        {aulaAtiva ? aulaAtiva.titulo : "Conteúdo Premium"}
      </div>

      {/* Duração da aula selecionada */}
      {aulaAtiva && (
        <div
          style={{
            fontSize: ".78rem",
            color: "var(--text-dim)",
            marginBottom: ".75rem",
          }}
        >
          ⏱ {aulaAtiva.duracao} · ⭐ Premium
        </div>
      )}

      {/* Subtítulo */}
      <div
        style={{
          fontSize: ".88rem",
          color: "var(--text-dim)",
          marginBottom: "1.5rem",
          maxWidth: 360,
          lineHeight: 1.55,
          textAlign: "center",
        }}
      >
        Assine para assistir as{" "}
        <strong style={{ color: "rgba(255,255,255,.8)" }}>
          {totalAulas} aulas
        </strong>{" "}
        de{" "}
        <strong style={{ color: "rgba(255,255,255,.8)" }}>
          {conteudoNome}
        </strong>
      </div>

      {/* Lista de benefícios */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: ".45rem",
          marginBottom: "1.75rem",
        }}
      >
        {[
          "Acesso imediato a todos os conteúdos",
          "Conteúdos incluídos no plano contratado",
          "Cancele quando quiser, sem burocracia",
        ].map((b) => (
          <div
            key={b}
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".5rem",
              fontSize: ".8rem",
              color: "rgba(255,255,255,.7)",
            }}
          >
            <span
              style={{ color: "var(--mint-text)", fontWeight: 700, fontSize: ".9rem" }}
            >
              ✓
            </span>
            {b}
          </div>
        ))}
      </div>

      {/* Botão CTA principal */}
      <button
        className="btn btn-primary"
        onClick={() => {
          if (isLoggedIn) {
            onOpenUpgrade?.();
          } else {
            onOpenAuth("login");
          }
        }}
        style={{
          background: "var(--accent)",
          border: "none",
          padding: ".75rem 2rem",
          fontSize: ".95rem",
          fontWeight: 700,
          borderRadius: 10,
          cursor: "pointer",
          color: "var(--accent-text)",
          marginBottom: ".75rem",
        }}
      >
        ⭐ Assinar agora — R$39/mês
      </button>

      {/* Link login */}
      {!isLoggedIn ? (
        <button
          onClick={() => onOpenAuth("login")}
          style={{
            background: "none",
            border: "none",
            color: "var(--text-dim)",
            fontSize: ".78rem",
            cursor: "pointer",
            padding: 0,
          }}
        >
          Já sou assinante → Fazer login
        </button>
      ) : (
        <div style={{ fontSize: ".78rem", color: "rgba(255,255,255,.35)" }}>
          Sua conta não possui assinatura ativa
        </div>
      )}
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────
export default function ConteudoPage({
  conteudoId,
  conteudoNome,
  onNavigate,
  onOpenAuth,
  onOpenUpgrade,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { token, isPremium, isLoggedIn, logout } = useAuth();
  const [aulas, setAulas] = useState<AulaComStatus[]>([]);
  const [aulaAtiva, setAulaAtiva] = useState<AulaComStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [conteudoInfo, setConteudoInfo] = useState<any>(null);

  const seedFound = CONTEUDOS_SEED.find(
    (c) =>
      c.nome === conteudoNome ||
      c.nome === conteudoId ||
      (conteudoInfo && c.nome === conteudoInfo.nome),
  );

  const conteudo = seedFound || conteudoInfo;
  const resolvedNome = conteudo?.nome || conteudoNome || "";
  const cor = conteudo?.categoria
    ? CATEGORIA_CORES[conteudo.categoria as keyof typeof CATEGORIA_CORES] || "var(--accent)"
    : "var(--accent)";
  const isGratuito = conteudo?.tipoAcesso === "free"
    || conteudo?.categoria === "Fundamentos"
    || conteudo?.totalmenteGratuito === true;
  const isPremiumLocked = !isGratuito && !isPremium;

  // ── Fetch de aulas ──────────────────────────────────────────────────────────
  useEffect(() => {
    const fetch_ = async () => {
      setLoading(true);
      try {
        const headers: Record<string, string> = token
          ? { Authorization: `Bearer ${token}` }
          : {};

        let targetConteudoId = conteudoId;
        
        // Se viemos do HomePage com id fake, busca o id real primeiro
        if (!targetConteudoId || targetConteudoId === 'undefined') {
          const cRes = await fetch('/api/conteudos');
          if (cRes.ok) {
            const cData = await cRes.json();
            const realC = cData.find((c: any) => c.nome === conteudoNome);
            if (realC) {
              targetConteudoId = realC._id;
            }
          }
        }

        // Se ainda não temos os detalhes do conteúdo (nome, categoria, etc.), busca da API.
        // Só busca se ainda não temos essa info carregada para esse mesmo conteúdo — senão,
        // como setConteudoInfo sempre cria um objeto novo, entraria em loop infinito com o
        // conteudoInfo?._id nas dependências do efeito (setState -> novo objeto -> reexecuta -> ...).
        if (!seedFound && targetConteudoId && conteudoInfo?._id !== targetConteudoId) {
          try {
            const infoRes = await fetch(`/api/conteudos/${targetConteudoId}`);
            if (infoRes.ok) {
              const infoData = await infoRes.json();
              setConteudoInfo(infoData);
            }
          } catch (e) {}
        }

        const res = await fetch(`/api/conteudos/${targetConteudoId}/aulas`, {
          headers,
        });
        if (!res.ok) throw new Error("api-error");
        const data: AulaComStatus[] = await res.json();
        
        // Se a API retornou vazio mas temos aulas mockadas, joga para o fallback no ambiente de dev
        if (data.length === 0 && conteudo && conteudo.totalAulas > 0) {
           throw new Error("mock-fallback");
        }
        
        const getInitialAula = (list: AulaComStatus[]) => {
          const byId = list.find(a => a._id === searchParams.get("aulaId"));
          if (byId) return byId;
          const aulaParam = searchParams.get("aula");
          if (aulaParam && list.length > 0) {
            const parsed = parseInt(aulaParam, 10);
            if (!isNaN(parsed) && parsed >= 1 && parsed <= list.length) {
              return list[parsed - 1];
            }
          }
          return list[0] ?? null;
        };

        setAulas(data);
        setAulaAtiva(getInitialAula(data));
      } catch {
        // Fallback mock
        if (conteudo) {
          let concluidasSet = new Set<string>();
          if (token) {
            try {
              const r = await fetch(`/api/progresso/aulas-concluidas?t=${Date.now()}`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              if (r.ok) {
                const list = await r.json();
                concluidasSet = new Set(list);
              } else if (r.status === 401) {
                logout();
              }
            } catch (e) {}
          }

          const mock = mockAulas(
            conteudo.nome,
            conteudo.totalAulas,
            isGratuito,
          ).map<AulaComStatus>((a) => ({
            ...a,
            // Para cursos premium, todas as aulas ficam bloqueadas para não-assinantes
            bloqueada: !isGratuito && !isPremium,
            concluida: concluidasSet.has(a._id),
          }));

          const getInitialAula = (list: AulaComStatus[]) => {
            const byId = list.find(a => a._id === searchParams.get("aulaId"));
            if (byId) return byId;
            const aulaParam = searchParams.get("aula");
            if (aulaParam && list.length > 0) {
              const parsed = parseInt(aulaParam, 10);
              if (!isNaN(parsed) && parsed >= 1 && parsed <= list.length) {
                return list[parsed - 1];
              }
            }
            return list[0] ?? null;
          };

          setAulas(mock);
          setAulaAtiva(getInitialAula(mock));
        }
      } finally {
        setLoading(false);
      }
    };
    fetch_();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conteudoId, token, isPremium, searchParams, conteudoInfo?._id]);

  // Sincroniza a aula ativa com a URL (?aula=X) usando router.replace (sem poluir o histórico)
  useEffect(() => {
    if (aulaAtiva && aulas.length > 0) {
      const activeIdx = aulas.findIndex((a) => a._id === aulaAtiva._id);
      if (activeIdx !== -1) {
        const currentAulaParam = searchParams.get("aula");
        const targetAulaParam = String(activeIdx + 1);
        if (currentAulaParam !== targetAulaParam) {
          const params = new URLSearchParams(searchParams.toString());
          params.delete("aulaId");
          params.set("aula", targetAulaParam);
          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
        }
      }
    }
  }, [aulaAtiva, aulas, pathname, searchParams, router]);

  const ultimoRegistro = useRef("");
  useEffect(() => {
    if (loading || !token || !aulaAtiva || aulaAtiva.bloqueada || !/^[a-f\d]{24}$/i.test(aulaAtiva._id)) return;
    const chave = `${token}:${aulaAtiva._id}`;
    if (ultimoRegistro.current === chave) return;
    ultimoRegistro.current = chave;
    fetch("/api/progresso", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ aula_id: aulaAtiva._id, acao: "acesso" }),
    }).then(res => { if (!res.ok) ultimoRegistro.current = ""; }).catch(() => { ultimoRegistro.current = ""; });
  }, [loading, token, aulaAtiva]);

  // ── Marcar aula como concluída ──────────────────────────────────────────────
  // Não existe mais botão manual — isto só é chamado automaticamente quando o
  // player do YouTube reporta que o vídeo terminou (ver listener mais abaixo).
  const marcarConcluida = async () => {
    // Nunca marca como concluída se a aula estiver bloqueada (proteção dupla)
    if (!aulaAtiva || !token || aulaAtiva.bloqueada || aulaAtiva.concluida) return;
    const response = await fetch("/api/progresso", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ aula_id: aulaAtiva._id }),
    });

    if (!response.ok) {
      if (response.status === 401) {
        logout();
      }
      console.error("Erro ao salvar progresso automaticamente:", response.status);
      return;
    }

    setAulas((prev) =>
      prev.map((a) =>
        a._id === aulaAtiva._id ? { ...a, concluida: true } : a,
      ),
    );
    setAulaAtiva((prev) => (prev ? { ...prev, concluida: true } : null));

    // Registrar atividade para a ofensiva (streak)
    if (token) {
      fetch('/api/user/activity', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            window.dispatchEvent(new CustomEvent('activityCompleted', { detail: { streak: data.streakAtual } }));
          }
        })
        .catch(console.error);
    }
  };

  const concluidas = aulas.filter((a) => a.concluida).length;
  const pct =
    aulas.length > 0 ? Math.round((concluidas / aulas.length) * 100) : 0;

  const getYouTubeId = (url: string): string | null => {
    const m = url.match(/(?:v=|youtu\.be\/)([^&\s]+)/);
    return m ? m[1] : null;
  };

  // ── Clique em aula bloqueada ─────────────────────────────────────────────────────────
  const handleAulaBloqueadaClick = (aula: AulaComStatus) => {
    // Sempre troca a aula ativa para o usuário ver o título selecionado
    setAulaAtiva(aula);

    if (!isLoggedIn) {
      onOpenAuth("login");
    } else if (!isPremium) {
      onOpenUpgrade?.();
    }
  };

  // ── Navegação entre aulas (Anterior / Próximo) ───────────────────────────────
  const indiceAtual = aulaAtiva ? aulas.findIndex((a) => a._id === aulaAtiva._id) : -1;
  const aulaAnterior = indiceAtual > 0 ? aulas[indiceAtual - 1] : null;
  const aulaProxima =
    indiceAtual >= 0 && indiceAtual < aulas.length - 1 ? aulas[indiceAtual + 1] : null;

  const irParaAula = (aula: AulaComStatus | null) => {
    if (!aula) return;
    if (aula.bloqueada) {
      handleAulaBloqueadaClick(aula);
    } else {
      setAulaAtiva(aula);
    }
  };

  // ── Integração para conclusão automática ao terminar o vídeo ────────────────
  // O embed do YouTube só começa a mandar "infoDelivery" (com o estado do
  // player) depois que o player recebe um handshake "listening" — sem isso,
  // em alguns navegadores/contas o evento de "vídeo terminou" nunca chega.
  useEffect(() => {
    if (!aulaAtiva) return;

    const iframe = document.getElementById(
      `yt-player-${aulaAtiva._id}`,
    ) as HTMLIFrameElement | null;

    const enviarListening = () => {
      iframe?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: aulaAtiva._id, channel: "widget" }),
        "https://www.youtube.com",
      );
    };

    // O iframe pode ainda não ter terminado de carregar quando este efeito
    // roda — manda o handshake no load e de novo logo depois, como reforço.
    iframe?.addEventListener("load", enviarListening);
    const timer = setTimeout(enviarListening, 1000);

    return () => {
      iframe?.removeEventListener("load", enviarListening);
      clearTimeout(timer);
    };
  }, [aulaAtiva]);

  useEffect(() => {
    const handleYoutubeMessage = (event: MessageEvent) => {
      // Verifica se a mensagem vem do YouTube
      if (!event.origin.includes("youtube.com")) return;

      try {
        const data = JSON.parse(event.data);
        // O evento "onStateChange" com data 0 significa que o vídeo acabou
        if (data.event === "infoDelivery" && data.info && data.info.playerState === 0) {
          console.log("YouTube: Vídeo finalizado!");
          marcarConcluida();
        }
      } catch (e) {
        // Ignora mensagens que não sejam JSON (comum em extensões do browser)
      }
    };

    window.addEventListener("message", handleYoutubeMessage);
    return () => window.removeEventListener("message", handleYoutubeMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aulaAtiva]);

  // ── Loading ─────────────────────────────────────────────────────────────────

  if (loading) {
    return <div className="page"><Skeleton variant="player" label="Carregando aulas" /></div>;
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="page">
      <section>
        {/* Breadcrumb */}
        <div className="breadcrumb">
          <a onClick={() => onNavigate("cursos")} style={{ cursor: "pointer" }}>
            Cursos
          </a>
          <span>›</span>
          <span>{conteudoNome}</span>
        </div>

        {/* ── Banner de aviso / confirmação de acesso ──────────────────────── */}
        {isPremium && !isGratuito ? (
          // ✅ Banner verde para usuários premium
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: ".85rem 1.25rem",
              marginBottom: "1.5rem",
              background:
                "color-mix(in srgb, var(--green) 8%, var(--surface))",
              border: "1px solid color-mix(in srgb, var(--mint) 35%, transparent)",
              borderRadius: "var(--radius)",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: ".6rem",
                flex: 1,
              }}
            >
              <span style={{ color: "var(--green)", display: "inline-flex" }}><IconCircleCheck size={20} stroke={1.5} aria-hidden="true" /></span>
              <span
                style={{
                  fontSize: ".85rem",
                  color: "var(--text2)",
                  lineHeight: 1.5,
                }}
              >
                <strong style={{ color: "var(--mint-text)" }}>
                  Premium ativo — Acesso livre a este conteúdo.
                </strong>{" "}
                Todas as aulas estão liberadas para você.
              </span>
            </div>
            <span
              style={{
                fontSize: ".72rem",
                fontWeight: 700,
                color: "var(--mint-text)",
                background: "color-mix(in srgb, var(--mint) 15%, transparent)",
                padding: "3px 10px",
                borderRadius: 20,
                border: "1px solid color-mix(in srgb, var(--mint) 30%, transparent)",
                whiteSpace: "nowrap",
                flexShrink: 0,
                letterSpacing: ".04em",
              }}
            >
              ✓ LIBERADO
            </span>
          </div>
        ) : isPremiumLocked ? (
          // 🔒 Banner de bloqueio para usuários não-premium
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: ".85rem 1.25rem",
              marginBottom: "1.5rem",
              background:
                "color-mix(in srgb, var(--accent) 8%, var(--surface))",
              border: "1px solid color-mix(in srgb, var(--accent) 30%, var(--border))",
              borderRadius: "var(--radius)",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: ".5rem",
                flex: 1,
              }}
            >
              <LockIcon size={16} color="#B5D4F4" />
              <span
                style={{
                  fontSize: ".85rem",
                  color: "var(--text2)",
                  lineHeight: 1.5,
                }}
              >
                <strong style={{ color: "var(--text)" }}>
                  Este conteúdo é exclusivo para assinantes Premium.
                </strong>{" "}
                Consulte os planos para conhecer os conteúdos incluídos.
              </span>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                if (isLoggedIn) {
                  onOpenUpgrade?.();
                } else {
                  onOpenAuth("login");
                }
              }}
              style={{ whiteSpace: "nowrap", flexShrink: 0 }}
            >
              ⭐ Assinar Premium
            </button>
          </div>
        ) : null}

        {aulas.some(a => String(a._id).startsWith('aula-')) && <p className="sc-demo-note">Aulas demonstrativas: títulos de exemplo, sem vídeos publicados ou comprovação de conclusão.</p>}
        {/* ── Header do conteúdo ─────────────────────────────────────────────── */}
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ fontSize: "2rem", marginBottom: ".5rem" }}>
            {conteudo?.icone ?? "📚"}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".75rem",
              flexWrap: "wrap",
              marginBottom: ".4rem",
            }}
          >
            <h2 className="section-title" style={{ margin: 0 }}>
              {resolvedNome || "Conteúdo"}
            </h2>

            {/* Badge de acesso */}
            {isGratuito ? (
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: 20,
                  fontSize: ".75rem",
                  fontWeight: 700,
                  background: "color-mix(in srgb, var(--mint) 15%, transparent)",
                  color: "var(--mint-text)",
                  border: "1px solid color-mix(in srgb, var(--mint) 30%, transparent)",
                  letterSpacing: ".03em",
                }}
              >
                Gratuito
              </span>
            ) : isPremium ? (
              // ✅ Badge verde para usuário premium em conteúdo premium
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: 20,
                  fontSize: ".75rem",
                  fontWeight: 700,
                  background: "color-mix(in srgb, var(--mint) 15%, transparent)",
                  color: "var(--mint-text)",
                  border: "1px solid color-mix(in srgb, var(--mint) 35%, transparent)",
                  letterSpacing: ".03em",
                }}
              >
                Acesso liberado
              </span>
            ) : (
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: 20,
                  fontSize: ".75rem",
                  fontWeight: 700,
                  background: "color-mix(in srgb, var(--accent) 12%, var(--surface))",
                  color: "var(--accent)",
                  border: "1px solid color-mix(in srgb, var(--accent) 30%, var(--border))",
                  letterSpacing: ".03em",
                }}
              >
                ⭐ EXCLUSIVO PREMIUM
              </span>
            )}
          </div>

          <p
            style={{
              color: "var(--text2)",
              fontSize: ".9rem",
              marginBottom: "1rem",
            }}
          >
            {conteudo?.descricao}
          </p>

          {/* Barra de progresso — sempre visível. Premium bloqueado mostra 0/X */}
          <div style={{ maxWidth: 400 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: ".75rem",
                color: "var(--text3)",
                marginBottom: ".4rem",
              }}
            >
              <span>
                {isPremiumLocked
                  ? `0/${aulas.length} aulas concluídas`
                  : `${concluidas}/${aulas.length} aulas concluídas`}
              </span>
              <span
                style={{
                  color: isPremiumLocked ? "var(--text3)" : cor,
                  fontWeight: 600,
                }}
              >
                {isPremiumLocked ? "0%" : `${pct}%`}
              </span>
            </div>
            <div className="progress-bar progress-bar-bg" style={{ height: 6 }}>
              <div
                className="progress-fill"
                style={{
                  width: isPremiumLocked ? "0%" : `${pct}%`,
                  background: cor,
                }}
              />
            </div>
          </div>
        </div>

        {/* ── Coluna única centralizada: vídeo + navegação + info da aula ──── */}
        <div className="conteudo-single-col">
          <div>
            {/* Player ou tela de bloqueio */}
            {/* Bloqueia se: (1) curso inteiro é premium-locked, OU (2) a aula selecionada está bloqueada individualmente */}
            {isPremiumLocked || aulaAtiva?.bloqueada === true ? (
              <div style={{ marginBottom: "1.25rem" }}>
                <PremiumLockScreen
                  conteudoNome={resolvedNome}
                  totalAulas={aulas.length}
                  aulaAtiva={aulaAtiva}
                  onNavigate={onNavigate}
                  onOpenAuth={onOpenAuth}
                  isLoggedIn={isLoggedIn}
                  onOpenUpgrade={onOpenUpgrade}
                />
              </div>
            ) : (
              <div className="video-wrap" style={{ marginBottom: "1.25rem" }}>
                {aulaAtiva?.video_url && getYouTubeId(aulaAtiva.video_url) ? (
                  <iframe
                    id={`yt-player-${aulaAtiva._id}`}
                    src={`https://www.youtube.com/embed/${getYouTubeId(aulaAtiva.video_url)}?enablejsapi=1&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`}
                    allowFullScreen
                    title={aulaAtiva.titulo}
                  />
                ) : (
                  <div className="video-placeholder">
                    <div className="play-btn" />
                    <div
                      className="lesson-title"
                      style={{
                        fontFamily: "inherit",
                        fontWeight: 600,
                      }}
                    >
                      {aulaAtiva ? aulaAtiva.titulo : "Selecione uma aula"}
                    </div>
                    <div style={{ fontSize: ".8rem" }}>
                      Vídeo será adicionado em breve
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Navegação entre aulas — Anterior aparece só se houver uma; Próximo alinhado à direita */}
            {(aulaAnterior || aulaProxima) && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: ".75rem",
                  marginBottom: "1.25rem",
                }}
              >
                <div>
                  {aulaAnterior && (
                    <button
                      className="btn btn-ghost btn-md"
                      onClick={() => irParaAula(aulaAnterior)}
                    >
                      ← Anterior
                    </button>
                  )}
                </div>
                <div>
                  {aulaProxima && (
                    <button
                      className="btn btn-primary btn-md"
                      onClick={() => irParaAula(aulaProxima)}
                    >
                      Próximo →
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Info da aula ativa — exibe sempre (mesmo bloqueada, mostra título) */}
            {aulaAtiva && (
              <div
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  padding: "1.5rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "1rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div
                      className="lesson-title"
                      style={{
                        fontFamily: "inherit",
                        fontSize: "1.1rem",
                        fontWeight: 700,
                        marginBottom: ".4rem",
                        display: "flex",
                        alignItems: "center",
                        gap: ".5rem",
                      }}
                    >
                      {isPremiumLocked && (
                        <LockIcon size={16} color="var(--text3)" />
                      )}
                      {aulaAtiva.titulo}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "1rem",
                        fontSize: ".78rem",
                        color: "var(--text3)",
                        flexWrap: "wrap",
                      }}
                    >
                      <span>⏱ {aulaAtiva.duracao}</span>
                      {isPremiumLocked ? (
                        <span style={{ color: "var(--accent)" }}>
                          ⭐ Premium
                        </span>
                      ) : (
                        <span>
                          {aulaAtiva.tipo === "free"
                            ? "Gratuita"
                            : "Premium"}
                        </span>
                      )}
                      {aulaAtiva.concluida && !isPremiumLocked && (
                        <span style={{ color: "var(--green)" }}>
                          ✓ Concluída
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Ações */}
                  <div
                    style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}
                  >
                    {isPremiumLocked ? (
                      <button
                        className="btn btn-primary btn-md"
                        onClick={() => {
                          if (isLoggedIn) {
                            onOpenUpgrade?.();
                          } else {
                            onOpenAuth("login");
                          }
                        }}
                      >
                        Desbloquear acesso
                      </button>
                    ) : (
                      <>
                        {!isLoggedIn && (
                          <button
                            className="btn btn-ghost btn-md"
                            onClick={() => onOpenAuth("register")}
                          >
                            Criar conta para salvar progresso
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Descrição da aula — só para cursos acessíveis */}
                {!isPremiumLocked && aulaAtiva.descricao && (
                  <p
                    style={{
                      color: "var(--text2)",
                      fontSize: ".88rem",
                      marginTop: "1rem",
                      lineHeight: 1.7,
                    }}
                  >
                    {aulaAtiva.descricao}
                  </p>
                )}

                {!isPremiumLocked && aulaAtiva.materialPdf && (
                  <a
                    href={aulaAtiva.materialPdf}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: ".4rem",
                      marginTop: ".75rem",
                      color: "var(--accent)",
                      fontSize: ".82rem",
                      textDecoration: "none",
                    }}
                  >
                    <IconFileDownload size={18} stroke={1.5} aria-hidden="true" /> Baixar material em PDF
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
