/**
 * Currículo consolidado do cursinho — 18 módulos, baseado principalmente na
 * coleção "Fundamentos de Matemática Elementar" (Iezzi, Dolce, Murakami,
 * Hazzan), com os módulos de Geometria Plana e Geometria Espacial usando
 * conteúdo padrão de vestibular (essa coleção não cobre geometria pura).
 *
 * Esta é a fonte única de verdade da estrutura de módulos/submódulos/aulas:
 * - `data/modules.ts` deriva `MODULES` a partir daqui.
 * - `scripts/seed-curriculo.ts` usa isso para popular ConteudoModel/AulaModel.
 *
 * Cada "submódulo" vira um documento `Conteudo` no banco (categoria = nome
 * do módulo, nome = nome do submódulo). Cada item de `aulas` vira um
 * documento `Aula` dentro desse conteúdo.
 */

export interface CurriculoSubmodulo {
  nome: string;
  descricao?: string;
  aulas: string[];
}

export interface CurriculoModulo {
  nome: string;
  slug: string;
  tipoAcesso: "free" | "premium";
  glyph: string;
  descricao: string;
  submodulos: CurriculoSubmodulo[];
}

export const CURRICULO: CurriculoModulo[] = [
  // ── 1. Fundamentos ──────────────────────────────────────────
  {
    nome: "Fundamentos",
    slug: "fundamentos",
    tipoAcesso: "free",
    glyph: "±",
    descricao: "A base indispensável: lógica matemática, potências, raízes e aritmética.",
    submodulos: [
      {
        nome: "Matemática Básica",
        descricao: "Operações fundamentais, frações, decimais e números inteiros.",
        aulas: [
          "Operações com Números Inteiros",
          "Frações e Números Decimais",
          "Múltiplos e Divisores",
          "MMC e MDC",
          "Razão e Proporção",
          "Grandezas Proporcionais",
          "Porcentagem",
          "Regra de Três Simples e Composta",
          "Escalas e Conversão de Unidades",
          "Aumentos e Descontos Sucessivos",
          "Juros Simples e Compostos",
        ],
      },
      {
        nome: "Potências e Raízes",
        aulas: [
          "Potência de Expoente Natural e Inteiro Negativo",
          "Propriedades das Potências",
          "Raiz Enésima Aritmética",
          "Potência de Expoente Racional e Irracional",
        ],
      },
      {
        nome: "Noções de Lógica",
        aulas: [
          "Proposições e Conectivos (E, OU)",
          "Condicionais e Bicondicionais",
          "Tautologias e Proposições Logicamente Falsas",
          "Sentenças Abertas e Quantificadores",
          "Negação de Proposições",
        ],
      },
    ],
  },

  // ── 2. Conjuntos e Números ───────────────────────────────────
  {
    nome: "Conjuntos e Números",
    slug: "conjuntos-e-numeros",
    tipoAcesso: "premium",
    glyph: "∈",
    descricao: "Teoria dos conjuntos e os conjuntos numéricos: N, Z, Q, R e C.",
    submodulos: [
      {
        nome: "Conjuntos",
        aulas: [
          "Conjunto, Elemento e Pertinência",
          "Subconjuntos e Conjunto das Partes",
          "Reunião, Interseção e Diferença de Conjuntos",
          "Complementar de um Conjunto",
        ],
      },
      { nome: "Números Naturais", aulas: ["Números Naturais"] },
      { nome: "Números Inteiros", aulas: ["Números Inteiros"] },
      { nome: "Números Racionais", aulas: ["Números Racionais"] },
      { nome: "Números Reais", aulas: ["Números Reais"] },
      { nome: "Intervalos Reais", aulas: ["Intervalos Reais"] },
      {
        nome: "Números Complexos (introdução)",
        descricao: "Visão geral/preview — o conteúdo aprofundado fica no módulo Números Complexos.",
        aulas: ["Números Complexos (introdução)"],
      },
      { nome: "Resumo dos Conjuntos Numéricos", aulas: ["Resumo dos Conjuntos Numéricos"] },
      { nome: "Princípio da Indução Finita", aulas: ["Princípio da Indução Finita"] },
    ],
  },

  // ── 3. Álgebra ──────────────────────────────────────────────
  {
    nome: "Álgebra",
    slug: "algebra",
    tipoAcesso: "premium",
    glyph: "x²",
    descricao: "Expressões algébricas, produtos notáveis, fatoração e equações do 1º e 2º grau.",
    submodulos: [
      {
        nome: "Expressões Algébricas",
        aulas: [
          "Monômios: Definição e Operações",
          "Polinômios: Definição e Grau",
          "Adição e Subtração de Polinômios",
          "Multiplicação de Polinômios",
          "Valor Numérico de uma Expressão",
          "Simplificação de Expressões Algébricas",
        ],
      },
      {
        nome: "Produtos Notáveis",
        aulas: [
          "Quadrado da Soma de Dois Termos",
          "Quadrado da Diferença de Dois Termos",
          "Produto da Soma pela Diferença",
          "Cubo da Soma e da Diferença",
          "Aplicações dos Produtos Notáveis",
        ],
      },
      {
        nome: "Fatoração",
        aulas: [
          "Fator Comum em Evidência",
          "Fatoração por Agrupamento",
          "Diferença de Dois Quadrados",
          "Trinômio Quadrado Perfeito",
          "Soma e Diferença de Cubos",
          "Fatoração do Trinômio do 2º Grau",
          "Aplicações da Fatoração",
        ],
      },
      {
        nome: "Equações do 1º Grau",
        aulas: [
          "Conceito de Equação",
          "Resolução de Equações do 1º Grau",
          "Equações com Parênteses e Frações",
          "Problemas do 1º Grau",
          "Equações Literais",
          "Aplicações Práticas",
        ],
      },
      {
        nome: "Equações do 2º Grau",
        aulas: [
          "Forma Geral da Equação do 2º Grau",
          "Fórmula de Bhaskara",
          "Discriminante e Natureza das Raízes",
          "Equações Incompletas",
          "Relações de Girard (Soma e Produto)",
          "Problemas do 2º Grau",
          "Equações Biquadradas",
          "Aplicações no ENEM",
        ],
      },
      {
        nome: "Inequações",
        aulas: [
          "Inequações do 1º Grau",
          "Sistemas de Inequações do 1º Grau",
          "Inequações do 2º Grau",
          "Estudo do Sinal",
          "Inequações Produto e Quociente",
          "Aplicações de Inequações",
        ],
      },
    ],
  },

  // ── 4. Análise Combinatória ──────────────────────────────────
  {
    nome: "Análise Combinatória",
    slug: "analise-combinatoria",
    tipoAcesso: "premium",
    glyph: "n!",
    descricao: "Princípio fundamental da contagem, arranjos, combinações e binômio de Newton.",
    submodulos: [
      {
        nome: "Princípios de Contagem",
        aulas: [
          "Princípio Fundamental da Contagem",
          "Arranjos e Permutações",
          "Combinações",
          "Permutações com Elementos Repetidos",
          "Problemas com Restrições e Agrupamentos",
        ],
      },
      {
        nome: "Binômio de Newton",
        aulas: ["Teorema Binomial", "Triângulo de Pascal (ou de Tartaglia)"],
      },
    ],
  },

  // ── 5. Estatística e Probabilidade ───────────────────────────
  {
    nome: "Estatística e Probabilidade",
    slug: "estatistica-e-probabilidade",
    tipoAcesso: "premium",
    glyph: "%",
    descricao: "Medidas de tendência central, dispersão, interpretação de gráficos e probabilidade.",
    submodulos: [
      {
        nome: "Probabilidade",
        aulas: [
          "Espaço Amostral e Evento",
          "Cálculo de Probabilidades",
          "Probabilidade Condicional",
          "Independência de Eventos",
          "União de Eventos e Evento Complementar",
          "Probabilidade Total e Teorema de Bayes",
          "Distribuição Binomial e Probabilidade Geométrica",
        ],
      },
      {
        nome: "Estatística",
        descricao: "Média, mediana, moda, desvio padrão e gráficos.",
        aulas: [
          "Dados e Tabelas Estatísticas",
          "Gráficos Estatísticos",
          "Medida de Tendência Central: Média",
          "Mediana e Moda",
          "Medidas de Dispersão: Desvio Médio",
          "Variância",
          "Desvio Padrão",
          "Interpretação de Gráficos e Aplicações no ENEM",
        ],
      },
    ],
  },

  // ── 6. Relações e Introdução às Funções ──────────────────────
  {
    nome: "Relações e Introdução às Funções",
    slug: "relacoes-e-introducao-as-funcoes",
    tipoAcesso: "premium",
    glyph: "f→",
    descricao: "Par ordenado, produto cartesiano, relações binárias e o conceito de função.",
    submodulos: [
      {
        nome: "Relações",
        aulas: [
          "Par Ordenado e Representação Gráfica",
          "Produto Cartesiano",
          "Relação Binária",
          "Domínio, Imagem e Relação Inversa",
          "Propriedades das Relações",
        ],
      },
      {
        nome: "Introdução às Funções",
        aulas: [
          "Conceito e Definição de Função",
          "Notação das Funções",
          "Domínio e Imagem de uma Função",
          "Funções Iguais",
        ],
      },
    ],
  },

  // ── 7. Funções Elementares ───────────────────────────────────
  {
    nome: "Funções Elementares",
    slug: "funcoes-elementares",
    tipoAcesso: "premium",
    glyph: "f(x)",
    descricao: "Funções afim, quadrática, modular, composta, inversa e equações irracionais.",
    submodulos: [
      {
        nome: "Função Constante e Afim",
        aulas: [
          "Função Constante e Função Identidade",
          "Função Afim: Definição e Gráfico",
          "Coeficientes e Zero da Função Afim",
          "Crescimento e Decrescimento",
          "Estudo do Sinal da Função Afim",
          "Inequações do 1º Grau (simples, simultâneas, produto e quociente)",
        ],
      },
      {
        nome: "Função Quadrática",
        aulas: [
          "Definição e Gráfico",
          "Concavidade e Forma Canônica",
          "Zeros e Vértice da Parábola",
          "Máximo, Mínimo e Imagem",
          "Estudo do Sinal e Inequação do 2º Grau",
          "Comparação de um Número com as Raízes da Equação do 2º Grau",
        ],
      },
      {
        nome: "Função Modular",
        aulas: [
          "Módulo de um Número Real",
          "Função Modular: Definição e Gráfico",
          "Equações Modulares",
          "Inequações Modulares",
        ],
      },
      {
        nome: "Outras Funções Elementares",
        aulas: ["Função f(x) = x³", "Função Recíproca", "Função Máximo Inteiro", "Transformações de Gráficos (translação, reflexão e dilatação)"],
      },
      {
        nome: "Função Composta e Inversa",
        aulas: ["Função Composta", "Funções Sobrejetora, Injetora e Bijetora", "Função Inversa"],
      },
      {
        nome: "Equações e Inequações Irracionais",
        aulas: ["Equações Irracionais", "Inequações Irracionais"],
      },
    ],
  },

  // ── 8. Função Exponencial e Logarítmica ──────────────────────
  {
    nome: "Função Exponencial e Logarítmica",
    slug: "funcao-exponencial-e-logaritmica",
    tipoAcesso: "premium",
    glyph: "log",
    descricao: "Potências de expoente real, exponencial, logaritmos e função logarítmica.",
    submodulos: [
      {
        nome: "Função Exponencial",
        aulas: [
          "Definição e Propriedades",
          "Gráfico da Função Exponencial",
          "Equações Exponenciais",
          "Inequações Exponenciais",
        ],
      },
      {
        nome: "Logaritmos",
        aulas: [
          "Conceito de Logaritmo e Antilogaritmo",
          "Consequências da Definição",
          "Propriedades dos Logaritmos",
          "Mudança de Base",
        ],
      },
      { nome: "Função Logarítmica", aulas: ["Definição, Propriedades e Gráfico"] },
      {
        nome: "Equações e Inequações Logarítmicas",
        aulas: ["Equações Logarítmicas", "Inequações Logarítmicas"],
      },
      {
        nome: "Logaritmos Decimais",
        aulas: ["Característica e Mantissa", "Regras da Característica"],
      },
    ],
  },

  // ── 9. Sequências e Progressões ───────────────────────────────
  {
    nome: "Sequências e Progressões",
    slug: "sequencias-e-progressoes",
    tipoAcesso: "premium",
    glyph: "Σ",
    descricao: "Sequências, progressão aritmética e progressão geométrica.",
    submodulos: [
      {
        nome: "Sequências",
        aulas: ["Noções Iniciais e Lei de Formação", "Igualdade de Sequências"],
      },
      {
        nome: "Progressão Aritmética",
        aulas: [
          "Definição e Classificação",
          "Fórmula do Termo Geral e Interpolação Aritmética",
          "Soma dos Termos de uma P.A.",
        ],
      },
      {
        nome: "Progressão Geométrica",
        aulas: [
          "Definição e Classificação",
          "Fórmula do Termo Geral e Interpolação Geométrica",
          "Produto e Soma dos Termos de uma P.G. Finita",
          "Limite de uma Sequência e Soma da P.G. Infinita",
        ],
      },
    ],
  },

  // ── 10. Geometria Plana (conteúdo padrão de vestibular) ───────
  {
    nome: "Geometria Plana",
    slug: "geometria-plana",
    tipoAcesso: "premium",
    glyph: "△",
    descricao: "Ângulos, triângulos, polígonos, circunferência e áreas de figuras planas.",
    submodulos: [
      {
        nome: "Ângulos e Triângulos",
        aulas: [
          "Ângulos e Retas Paralelas",
          "Triângulos: Elementos e Classificação",
          "Congruência de Triângulos",
          "Semelhança de Triângulos e Teorema de Tales",
        ],
      },
      {
        nome: "Polígonos e Quadriláteros",
        aulas: ["Polígonos: Soma de Ângulos Internos e Externos", "Quadriláteros Notáveis"],
      },
      {
        nome: "Circunferência",
        aulas: [
          "Elementos da Circunferência e do Círculo",
          "Ângulos na Circunferência",
          "Relações Métricas na Circunferência",
        ],
      },
      { nome: "Áreas", aulas: ["Áreas de Figuras Planas"] },
    ],
  },

  // ── 11. Geometria Espacial (conteúdo padrão de vestibular) ────
  {
    nome: "Geometria Espacial",
    slug: "geometria-espacial",
    tipoAcesso: "premium",
    glyph: "◆",
    descricao: "Poliedros, prismas, pirâmides, cilindro, cone e esfera.",
    submodulos: [
      { nome: "Geometria de Posição", aulas: ["Noções de Ponto, Reta e Plano"] },
      {
        nome: "Poliedros",
        aulas: ["Elementos e Relação de Euler", "Prismas", "Pirâmides", "Troncos de Pirâmide"],
      },
      {
        nome: "Corpos Redondos",
        aulas: ["Cilindro", "Cone e Tronco de Cone", "Esfera", "Inscrição e Circunscrição de Sólidos"],
      },
    ],
  },

  // ── 12. Trigonometria ──────────────────────────────────────────
  {
    nome: "Trigonometria",
    slug: "trigonometria",
    tipoAcesso: "premium",
    glyph: "sin",
    descricao: "Do triângulo retângulo ao ciclo trigonométrico: razões, funções circulares e identidades.",
    submodulos: [
      {
        nome: "Trigonometria no Triângulo Retângulo",
        aulas: [
          "Revisão de Ângulos e Geometria Básica",
          "Razões Trigonométricas no Triângulo Retângulo",
          "Relações entre Seno, Cosseno, Tangente e Cotangente",
          "Ângulos Complementares",
          "Razões Trigonométricas de Ângulos Notáveis (30°, 45°, 60°)",
        ],
      },
      {
        nome: "Arcos, Ângulos e Ciclo Trigonométrico",
        aulas: ["Arcos de Circunferência", "Medidas de Arcos e de Ângulos (grau e radiano)", "Ciclo Trigonométrico"],
      },
      {
        nome: "Razões Trigonométricas na Circunferência",
        aulas: [
          "Noções Gerais, Seno e Cosseno",
          "Tangente, Cotangente, Secante e Cossecante",
          "Relações Fundamentais da Trigonometria",
          "Arcos Notáveis na Circunferência",
          "Redução ao 1º Quadrante",
        ],
      },
      {
        nome: "Funções Circulares",
        aulas: [
          "Funções Periódicas e Noções Básicas",
          "Função Seno e Função Cosseno",
          "Função Tangente, Cotangente, Secante e Cossecante",
          "Funções Pares e Ímpares",
        ],
      },
      {
        nome: "Transformações e Identidades",
        aulas: [
          "Fórmulas de Adição",
          "Fórmulas de Multiplicação (arco duplo/triplo)",
          "Fórmulas de Divisão (arco metade) e Transformação em Produto",
          "Demonstração de Identidades Trigonométricas",
        ],
      },
      {
        nome: "Equações e Inequações Trigonométricas",
        aulas: [
          "Equações Fundamentais (sen, cos, tg)",
          "Equações Clássicas",
          "Inequações de Seno, Cosseno e Tangente",
        ],
      },
      {
        nome: "Funções Circulares Inversas",
        aulas: ["Função Arco-seno", "Função Arco-cosseno", "Função Arco-tangente"],
      },
      {
        nome: "Trigonometria em Triângulos Quaisquer",
        aulas: ["Lei dos Cossenos", "Lei dos Senos", "Resolução de Triângulos"],
      },
    ],
  },

  // ── 13. Geometria Analítica ────────────────────────────────────
  {
    nome: "Geometria Analítica",
    slug: "geometria-analitica",
    tipoAcesso: "premium",
    glyph: "xy",
    descricao: "Ponto, reta, circunferência e cônicas no plano cartesiano.",
    submodulos: [
      {
        nome: "Coordenadas Cartesianas no Plano",
        aulas: [
          "Noções Básicas e Localização de Pontos",
          "Distância entre Dois Pontos",
          "Razão entre Segmentos Colineares e Coordenadas do Terceiro Ponto",
          "Condição de Alinhamento de Três Pontos",
        ],
      },
      {
        nome: "Equação da Reta",
        aulas: [
          "Equação Geral da Reta",
          "Interseção e Posições Relativas de Duas Retas",
          "Feixe de Retas Concorrentes e Paralelas",
          "Formas da Equação da Reta",
        ],
      },
      {
        nome: "Teoria Angular da Reta",
        aulas: [
          "Coeficiente Angular",
          "Equação de uma Reta Dado um Ponto",
          "Condições de Paralelismo e Perpendicularismo",
          "Ângulo entre Duas Retas",
        ],
      },
      {
        nome: "Distância de Ponto a Reta",
        aulas: [
          "Distância entre Ponto e Reta",
          "Área do Triângulo por Coordenadas",
          "Inequações do 1º Grau (semiplanos)",
          "Bissetrizes dos Ângulos de Duas Retas",
        ],
      },
      {
        nome: "Circunferências",
        aulas: [
          "Equação Reduzida e Normal",
          "Reconhecimento da Equação da Circunferência",
          "Posições entre Ponto e Circunferência",
          "Posições entre Reta e Circunferência",
          "Posições entre Duas Circunferências",
        ],
      },
      {
        nome: "Problemas sobre Circunferências",
        aulas: ["Problemas de Tangência", "Determinação de Circunferências"],
      },
      {
        nome: "Cônicas",
        aulas: [
          "Elipse",
          "Hipérbole",
          "Parábola",
          "Reconhecimento e Interseção de Cônicas",
          "Tangentes a uma Cônica",
        ],
      },
      {
        nome: "Lugares Geométricos",
        aulas: ["Equação de um Lugar Geométrico", "Interpretação de Equações do 2º Grau"],
      },
      {
        nome: "Complemento de Geometria Plana",
        aulas: ["Demonstração de Teoremas Clássicos de Geometria Plana via Geometria Analítica"],
      },
    ],
  },

  // ── 14. Matrizes e Determinantes ───────────────────────────────
  {
    nome: "Matrizes e Determinantes",
    slug: "matrizes-e-determinantes",
    tipoAcesso: "premium",
    glyph: "[M]",
    descricao: "Matrizes, operações, determinantes e suas propriedades.",
    submodulos: [
      {
        nome: "Matrizes",
        aulas: [
          "Noção de Matriz e Matrizes Especiais",
          "Igualdade e Adição de Matrizes",
          "Produto de Número por Matriz",
          "Produto de Matrizes",
          "Matriz Transposta",
          "Matrizes Inversíveis",
        ],
      },
      {
        nome: "Determinantes",
        aulas: [
          "Definição de Determinante (ordem ≤ 3)",
          "Menor Complementar e Complemento Algébrico",
          "Teorema de Laplace",
          "Propriedades dos Determinantes",
          "Regra de Chió",
          "Matriz de Vandermonde",
        ],
      },
    ],
  },

  // ── 15. Sistemas Lineares ──────────────────────────────────────
  {
    nome: "Sistemas Lineares",
    slug: "sistemas-lineares",
    tipoAcesso: "premium",
    glyph: "⋮=",
    descricao: "Sistemas lineares, Teorema de Cramer, escalonamento e Rouché-Capelli.",
    submodulos: [
      {
        nome: "Sistemas Lineares",
        aulas: [
          "Introdução aos Sistemas Lineares",
          "Teorema de Cramer",
          "Sistemas Escalonados",
          "Sistemas Equivalentes e Escalonamento de um Sistema",
          "Sistema Linear Homogêneo",
          "Teorema de Rouché-Capelli (Característica de uma Matriz)",
        ],
      },
    ],
  },

  // ── 16. Números Complexos ─────────────────────────────────────
  {
    nome: "Números Complexos",
    slug: "numeros-complexos",
    tipoAcesso: "premium",
    glyph: "ℂ",
    descricao: "Forma algébrica e trigonométrica, potenciação e radiciação de complexos.",
    submodulos: [
      {
        nome: "Números Complexos",
        aulas: [
          "Operações com Pares Ordenados",
          "Forma Algébrica",
          "Forma Trigonométrica",
          "Potenciação de Complexos",
          "Radiciação de Complexos",
          "Equações Binômias e Trinômias",
        ],
      },
    ],
  },

  // ── 17. Polinômios e Equações ─────────────────────────────────
  {
    nome: "Polinômios e Equações",
    slug: "polinomios-e-equacoes",
    tipoAcesso: "premium",
    glyph: "P(x)",
    descricao: "Polinômios, equações polinomiais, transformações e raízes múltiplas.",
    submodulos: [
      {
        nome: "Polinômios",
        aulas: [
          "Definição e Igualdade de Polinômios",
          "Operações com Polinômios",
          "Grau de um Polinômio",
          "Divisão de Polinômios",
          "Divisão por Binômios do 1º Grau",
        ],
      },
      {
        nome: "Equações Polinomiais",
        aulas: [
          "Definições e Número de Raízes",
          "Multiplicidade de uma Raiz",
          "Relações de Girard",
          "Raízes Complexas e Raízes Reais",
          "Raízes Racionais",
        ],
      },
      {
        nome: "Transformações de Equações",
        aulas: ["Transformações de Equações", "Equações Recíprocas"],
      },
      {
        nome: "Raízes Múltiplas e Raízes Comuns",
        aulas: [
          "Derivada de uma Função Polinomial",
          "Raízes Múltiplas",
          "Máximo Divisor Comum e Raízes Comuns",
          "Mínimo Múltiplo Comum",
        ],
      },
    ],
  },

  // ── 18. Cálculo ─────────────────────────────────────────────────
  {
    nome: "Cálculo",
    slug: "calculo",
    tipoAcesso: "premium",
    glyph: "∫",
    descricao: "Limites, continuidade, derivadas e noções de cálculo integral.",
    submodulos: [
      {
        nome: "Revisão de Funções",
        aulas: ["Principais Funções Elementares", "Composição e Funções Inversíveis", "Operações com Funções"],
      },
      {
        nome: "Limite de uma Função",
        aulas: [
          "Noção Intuitiva de Limite",
          "Definição e Unicidade do Limite",
          "Propriedades do Limite",
          "Limite de Função Polinomial",
          "Limites Laterais",
        ],
      },
      {
        nome: "O Infinito",
        aulas: ["Limites Infinitos e suas Propriedades", "Limites no Infinito e suas Propriedades"],
      },
      {
        nome: "Complementos sobre Limites",
        aulas: [
          "Teoremas Adicionais sobre Limites",
          "Limites Trigonométricos",
          "Limite Exponencial Fundamental",
          "Limites de Funções Exponenciais e Logarítmicas",
        ],
      },
      {
        nome: "Continuidade",
        aulas: ["Noção de Continuidade", "Propriedades das Funções Contínuas"],
      },
      {
        nome: "Derivadas",
        aulas: [
          "Derivada num Ponto",
          "Interpretação Geométrica e Cinemática",
          "Função Derivada e Derivadas das Funções Elementares",
        ],
      },
      {
        nome: "Regras de Derivação",
        aulas: [
          "Derivada da Soma, Produto e Quociente",
          "Regra da Cadeia",
          "Derivada da Função Inversa",
          "Derivadas Sucessivas",
        ],
      },
      {
        nome: "Estudo da Variação das Funções",
        aulas: ["Máximos e Mínimos", "Crescimento, Decréscimo e Concavidade", "Ponto de Inflexão e Esboço de Gráficos"],
      },
      {
        nome: "Noções de Cálculo Integral",
        aulas: [
          "Introdução e Cálculo de Área",
          "Integral Definida",
          "Técnicas Básicas de Integração",
          "Aplicação: Cálculo de Volumes",
        ],
      },
    ],
  },
];
