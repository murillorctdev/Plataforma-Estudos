// ── Usuário ──────────────────────────────────────────────────
export interface User {
  _id: string;
  nome: string;
  email: string;
  plano: 'free' | 'premium';
  progresso_total: number;
  createdAt: string;
  avatar?: string | null;
  // Auth provider
  provider?: 'local' | 'google' | 'apple';
  // Pagamento
  assinaturaStatus?: 'ativa' | 'cancelada' | 'expirada' | null;
  assinaturaExpira?: string | null;
  dataCompra?: string | null;
  cpf?: string | null;
  plan?: 'free' | 'mensal' | 'anual';
  planActive?: boolean;
  planExpiresAt?: string | null;
  ultimoAcesso?: string | Date | null;
  emailBoasVindasEnviado?: boolean;
  emailInatividadeEnviado?: boolean;
  emailNotifications?: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
}

// ── Conteúdo / Matéria ───────────────────────────────────────
export type Categoria =
  | 'Fundamentos'
  | 'Conjuntos e Números'
  | 'Relações e Introdução às Funções'
  | 'Funções Elementares'
  | 'Função Exponencial e Logarítmica'
  | 'Trigonometria'
  | 'Sequências e Progressões'
  | 'Matrizes e Determinantes'
  | 'Sistemas Lineares'
  | 'Análise Combinatória'
  | 'Estatística e Probabilidade'
  | 'Números Complexos'
  | 'Polinômios e Equações'
  | 'Geometria Plana'
  | 'Geometria Espacial'
  | 'Geometria Analítica'
  | 'Cálculo'
  | 'Álgebra';

export interface Conteudo {
  _id: string;
  nome: string;
  categoria: Categoria;
  tipoAcesso: 'free' | 'premium';
  moduloVolume?: number;
  moduloPaiId?: string | null;
  ordem?: number;
  descricao: string;
  icone: string;
  totalAulas: number;
  aulasGratuitas: number;
}

export interface ConteudoComProgresso extends Conteudo {
  aulasConcluidasCount: number;
  percentual: number;
}

// ── Aulas ────────────────────────────────────────────────────
export interface Aula {
  _id: string;
  titulo: string;
  descricao: string;
  video_url: string;
  duracao: string;
  conteudo_id: string;
  ordem: number;
  ordemGlobal?: number;
  tipo: 'free' | 'premium';
  materialPdf?: string;
}

export interface AulaComStatus extends Aula {
  concluida: boolean;
  bloqueada: boolean;
}

// ── Progresso ────────────────────────────────────────────────
export interface Progresso {
  user_id: string;
  aula_id: string;
  concluido: boolean;
  data_conclusao?: string;
}

// ── Plano ────────────────────────────────────────────────────
export interface Plano {
  id: string;
  nome: string;
  preco: number;
  beneficios: string[];
}

// ── Exercícios ──────────────────────────────────────────────
export interface Questao {
  _id?: string;
  /** Identificador único estável para upsert idempotente no seed */
  slugId?: string;
  enunciado: string;
  alternativas: {
    A: string;
    B: string;
    C: string;
    D: string;
    E?: string;
  };
  respostaCorreta: string;
  /** Dificuldade individual da questão */
  dificuldade?: 'Fácil' | 'Médio' | 'Difícil';
  /** Gabarito comentado — exibido após o aluno responder */
  explicacao?: string;
  /** Imagem exibida entre o enunciado e as alternativas (url ou caminho /public) */
  imagem?: string;
  imagemEnunciado?: string;
  imagemExplicacao?: string;
}

export interface Exercicio {
  _id: string;
  titulo: string;
  conteudo_id: string;
  categoria?: string;
  /** @deprecated dificuldade agora é por questão */
  dificuldade?: 'Fácil' | 'Médio' | 'Difícil';
  totalQuestoes: number;
  premium: boolean;
  questoes?: Questao[];
}

export interface ExercicioComProgresso extends Exercicio {
  questoesRespondidas: number;
  status: 'Não iniciado' | 'Em andamento' | 'Concluído';
  percentual: number;
  concluidoEm?: number;
}

// ── Simulados ────────────────────────────────────────────────
export interface SimuladoPublicoQuestao {
  _id?: string;
  slugId?: string;
  enunciado: string;
  alternativas: {
    A: string;
    B: string;
    C: string;
    D: string;
    E?: string;
  };
  dificuldade?: 'Fácil' | 'Médio' | 'Difícil';
  imagem?: string;
  imagemEnunciado?: string;
}

export interface Simulado {
  _id: string;
  titulo: string;
  descricao: string;
  tempoLimiteMinutos: number;
  totalQuestoes: number;
  premium: boolean;
  dificuldade?: 'Fácil' | 'Médio' | 'Difícil';
  questoes?: Questao[];
  tags?: string[];
}

export interface SimuladoPublico {
  _id: string;
  titulo: string;
  descricao: string;
  tempoLimiteMinutos: number;
  totalQuestoes: number;
  premium: boolean;
  dificuldade?: 'Fácil' | 'Médio' | 'Difícil';
  questoes: SimuladoPublicoQuestao[];
  tags?: string[];
}

export interface SimuladoTentativaItem {
  questaoIndex: number;
  alternativaMarcada: string;
  correta: boolean;
  respostaCorreta: string;
  explicacao?: string;
  imagemExplicacao?: string;
}

export interface SimuladoTentativa {
  _id?: string;
  simuladoId: string;
  userId?: string;
  acertos: number;
  totalQuestoes: number;
  percentual: number;
  tempoGastoSegundos: number;
  respostas: SimuladoTentativaItem[];
  concluidoEm: string | number;
}

export interface SimuladoComProgresso extends Simulado {
  status: 'Não iniciado' | 'Em andamento' | 'Concluído';
  questoesRespondidas?: number;
  acertos?: number;
  percentual?: number;
  tempoGastoSegundos?: number;
  concluidoEm?: number;
  tentativas?: number;
}

// ── UI ───────────────────────────────────────────────────────
export type Page = 'home' | 'cursos' | 'exercicios' | 'planos' | 'sobre' | 'dashboard' | 'resolucao' | 'configuracoes';
export type AuthTab = 'login' | 'register' | 'update_name';
export type PlanType = 'anual' | 'mensal';

