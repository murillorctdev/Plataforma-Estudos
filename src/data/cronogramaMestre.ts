/**
 * Cronograma mestre do Plano de Estudos (72 tópicos de Matemática).
 *
 * Cada vestibular usa os tópicos marcados com a sua letra, na ordem desta lista:
 *   E = ENEM · F = FUVEST · C = UNICAMP · N = UNESP · P = UFPR · G = UFRGS · T = UTFPR
 * `obr` = obrigatório para a banca · `opc` = opcional para a banca · ausente = não entra.
 *
 * As aulas são apontadas por [nome do conteúdo, título da aula] (como em data/curriculo.ts);
 * os IDs reais saem do banco na hora de gerar o plano.
 *   `aulas` = centrais (obrigatórias no dia) · `aprofundamento` = opcionais do mesmo dia.
 * Tópico sem aula no site fica como "conteúdo em produção" (`aulas` vazio).
 * `parcial` = parte do tema que ainda não tem aula própria (só para o relatório/aviso).
 */

export type Banca = "E" | "F" | "C" | "N" | "P" | "G" | "T";
export type RefAula = [conteudo: string, aula: string];
export type TipoTopico = "conteudo" | "segunda-fase" | "simulado" | "correcao";

export interface TopicoMestre {
  n: number;
  titulo: string;
  bloco: string;
  obr: string;
  opc?: string;
  tipo?: TipoTopico;
  aulas: RefAula[];
  aprofundamento?: RefAula[];
  parcial?: string;
}

const MB = "Matemática Básica";
const TODAS = "EFCNPGT";

export const CRONOGRAMA_MESTRE: TopicoMestre[] = [
  // ── Bloco 1 — Matemática Básica
  {
    n: 1, bloco: "Matemática Básica", titulo: "Conjuntos numéricos, operações básicas, frações e decimais", obr: TODAS,
    aulas: [[MB, "Operações com Números Inteiros"], [MB, "Frações e Números Decimais"], ["Resumo dos Conjuntos Numéricos", "Resumo dos Conjuntos Numéricos"]],
    aprofundamento: [["Números Naturais", "Números Naturais"], ["Números Inteiros", "Números Inteiros"], ["Números Racionais", "Números Racionais"], ["Números Reais", "Números Reais"]],
  },
  {
    n: 2, bloco: "Matemática Básica", titulo: "Múltiplos e divisores, números primos, divisibilidade, MMC e MDC", obr: TODAS,
    aulas: [[MB, "Múltiplos e Divisores"], [MB, "MMC e MDC"]],
  },
  {
    n: 3, bloco: "Matemática Básica", titulo: "Potenciação, radiciação, notação científica e arredondamento", obr: TODAS,
    aulas: [["Potências e Raízes", "Potência de Expoente Natural e Inteiro Negativo"], ["Potências e Raízes", "Propriedades das Potências"], ["Potências e Raízes", "Raiz Enésima Aritmética"]],
    aprofundamento: [["Potências e Raízes", "Potência de Expoente Racional e Irracional"]],
    parcial: "notação científica e arredondamento",
  },
  {
    n: 4, bloco: "Matemática Básica", titulo: "Produtos notáveis, fatoração, equações do 1º e 2º grau e sistemas 2×2 (problemas)", obr: TODAS,
    aulas: [
      ["Produtos Notáveis", "Quadrado da Soma de Dois Termos"], ["Produtos Notáveis", "Produto da Soma pela Diferença"],
      ["Fatoração", "Fator Comum em Evidência"], ["Fatoração", "Diferença de Dois Quadrados"], ["Fatoração", "Trinômio Quadrado Perfeito"],
      ["Equações do 1º Grau", "Resolução de Equações do 1º Grau"], ["Equações do 1º Grau", "Problemas do 1º Grau"],
      ["Equações do 2º Grau", "Fórmula de Bhaskara"], ["Equações do 2º Grau", "Problemas do 2º Grau"],
    ],
    aprofundamento: [
      ["Produtos Notáveis", "Quadrado da Diferença de Dois Termos"], ["Produtos Notáveis", "Cubo da Soma e da Diferença"], ["Produtos Notáveis", "Aplicações dos Produtos Notáveis"],
      ["Fatoração", "Fatoração por Agrupamento"], ["Fatoração", "Soma e Diferença de Cubos"], ["Fatoração", "Fatoração do Trinômio do 2º Grau"], ["Fatoração", "Aplicações da Fatoração"],
      ["Equações do 1º Grau", "Conceito de Equação"], ["Equações do 1º Grau", "Equações com Parênteses e Frações"], ["Equações do 1º Grau", "Equações Literais"], ["Equações do 1º Grau", "Aplicações Práticas"],
      ["Equações do 2º Grau", "Forma Geral da Equação do 2º Grau"], ["Equações do 2º Grau", "Discriminante e Natureza das Raízes"], ["Equações do 2º Grau", "Equações Incompletas"],
      ["Equações do 2º Grau", "Equações Biquadradas"], ["Equações do 2º Grau", "Aplicações no ENEM"],
    ],
    parcial: "sistemas 2×2",
  },
  { n: 5, bloco: "Matemática Básica", titulo: "Razão, proporção, grandezas direta e inversamente proporcionais", obr: TODAS, aulas: [[MB, "Razão e Proporção"], [MB, "Grandezas Proporcionais"]] },
  { n: 6, bloco: "Matemática Básica", titulo: "Regra de três simples e composta", obr: TODAS, aulas: [[MB, "Regra de Três Simples e Composta"]] },
  { n: 7, bloco: "Matemática Básica", titulo: "Escalas, plantas baixas, conversão de unidades (comprimento, área, volume, capacidade, tempo)", obr: TODAS, aulas: [[MB, "Escalas e Conversão de Unidades"]] },

  // ── Bloco 2 — Porcentagem e Matemática Financeira
  { n: 8, bloco: "Porcentagem e Matemática Financeira", titulo: "Porcentagem e variações percentuais", obr: TODAS, aulas: [[MB, "Porcentagem"]] },
  { n: 9, bloco: "Porcentagem e Matemática Financeira", titulo: "Aumentos e descontos sucessivos", obr: TODAS, aulas: [[MB, "Aumentos e Descontos Sucessivos"]] },
  { n: 10, bloco: "Porcentagem e Matemática Financeira", titulo: "Juros simples e juros compostos", obr: TODAS, aulas: [[MB, "Juros Simples e Compostos"]] },

  // ── Bloco 3 — Estatística
  {
    n: 11, bloco: "Estatística", titulo: "Leitura de tabelas e gráficos (barras, linhas, setores, histograma, infográficos)", obr: TODAS,
    aulas: [["Estatística", "Dados e Tabelas Estatísticas"], ["Estatística", "Gráficos Estatísticos"], ["Estatística", "Interpretação de Gráficos e Aplicações no ENEM"]],
  },
  { n: 12, bloco: "Estatística", titulo: "Média aritmética e ponderada, moda e mediana", obr: TODAS, aulas: [["Estatística", "Medida de Tendência Central: Média"], ["Estatística", "Mediana e Moda"]] },
  {
    n: 13, bloco: "Estatística", titulo: "Dispersão: amplitude, variância e desvio padrão", obr: TODAS,
    aulas: [["Estatística", "Medidas de Dispersão: Desvio Médio"], ["Estatística", "Variância"], ["Estatística", "Desvio Padrão"]],
  },

  // ── Bloco 4 — Conjuntos e Lógica
  {
    n: 14, bloco: "Conjuntos e Lógica", titulo: "Teoria dos conjuntos: operações e diagrama de Venn", obr: TODAS,
    aulas: [["Conjuntos", "Conjunto, Elemento e Pertinência"], ["Conjuntos", "Subconjuntos e Conjunto das Partes"], ["Conjuntos", "Reunião, Interseção e Diferença de Conjuntos"], ["Conjuntos", "Complementar de um Conjunto"]],
  },
  {
    n: 15, bloco: "Conjuntos e Lógica", titulo: "Intervalos reais e inequações simultâneas", obr: TODAS,
    aulas: [["Intervalos Reais", "Intervalos Reais"], ["Inequações", "Sistemas de Inequações do 1º Grau"]],
  },
  {
    n: 16, bloco: "Conjuntos e Lógica", titulo: "Noções de lógica: proposições, conectivos, negação e implicação", obr: "FCNP", opc: "G",
    aulas: [["Noções de Lógica", "Proposições e Conectivos (E, OU)"], ["Noções de Lógica", "Condicionais e Bicondicionais"], ["Noções de Lógica", "Negação de Proposições"]],
    aprofundamento: [["Noções de Lógica", "Tautologias e Proposições Logicamente Falsas"], ["Noções de Lógica", "Sentenças Abertas e Quantificadores"]],
  },

  // ── Bloco 5 — Combinatória e Probabilidade
  { n: 17, bloco: "Combinatória e Probabilidade", titulo: "Princípio fundamental da contagem e fatorial", obr: TODAS, aulas: [["Princípios de Contagem", "Princípio Fundamental da Contagem"]], parcial: "fatorial" },
  { n: 18, bloco: "Combinatória e Probabilidade", titulo: "Permutação simples, com repetição e circular", obr: TODAS, aulas: [["Princípios de Contagem", "Permutações com Elementos Repetidos"]], parcial: "permutação circular" },
  { n: 19, bloco: "Combinatória e Probabilidade", titulo: "Arranjos e combinações", obr: TODAS, aulas: [["Princípios de Contagem", "Arranjos e Permutações"], ["Princípios de Contagem", "Combinações"]] },
  { n: 20, bloco: "Combinatória e Probabilidade", titulo: "Combinatória com restrições e agrupamentos", obr: TODAS, aulas: [["Princípios de Contagem", "Problemas com Restrições e Agrupamentos"]] },
  { n: 21, bloco: "Combinatória e Probabilidade", titulo: "Binômio de Newton e triângulo de Pascal", obr: "FCNPGT", aulas: [["Binômio de Newton", "Teorema Binomial"], ["Binômio de Newton", "Triângulo de Pascal (ou de Tartaglia)"]] },
  { n: 22, bloco: "Combinatória e Probabilidade", titulo: "Probabilidade: espaço amostral, eventos e probabilidade simples", obr: TODAS, aulas: [["Probabilidade", "Espaço Amostral e Evento"], ["Probabilidade", "Cálculo de Probabilidades"]] },
  { n: 23, bloco: "Combinatória e Probabilidade", titulo: "União de eventos, complementar e eventos mutuamente exclusivos", obr: TODAS, aulas: [["Probabilidade", "União de Eventos e Evento Complementar"]] },
  { n: 24, bloco: "Combinatória e Probabilidade", titulo: "Probabilidade condicional e eventos independentes", obr: TODAS, aulas: [["Probabilidade", "Probabilidade Condicional"], ["Probabilidade", "Independência de Eventos"]] },
  { n: 25, bloco: "Combinatória e Probabilidade", titulo: "Probabilidade total e Teorema de Bayes", obr: "FCP", opc: "NGT", aulas: [["Probabilidade", "Probabilidade Total e Teorema de Bayes"]] },
  { n: 26, bloco: "Combinatória e Probabilidade", titulo: "Distribuição binomial e probabilidade geométrica", obr: TODAS, aulas: [["Probabilidade", "Distribuição Binomial e Probabilidade Geométrica"]] },

  // ── Bloco 6 — Funções
  {
    n: 27, bloco: "Funções", titulo: "Teoria geral: domínio, contradomínio, imagem e leitura de gráficos", obr: TODAS,
    aulas: [["Introdução às Funções", "Conceito e Definição de Função"], ["Introdução às Funções", "Notação das Funções"], ["Introdução às Funções", "Domínio e Imagem de uma Função"]],
    aprofundamento: [["Introdução às Funções", "Funções Iguais"], ["Relações", "Par Ordenado e Representação Gráfica"], ["Relações", "Produto Cartesiano"], ["Relações", "Relação Binária"], ["Relações", "Domínio, Imagem e Relação Inversa"], ["Relações", "Propriedades das Relações"]],
  },
  {
    n: 28, bloco: "Funções", titulo: "Função afim: coeficientes, taxa de variação, zero e gráfico", obr: TODAS,
    aulas: [["Função Constante e Afim", "Função Afim: Definição e Gráfico"], ["Função Constante e Afim", "Coeficientes e Zero da Função Afim"], ["Função Constante e Afim", "Crescimento e Decrescimento"]],
    aprofundamento: [["Função Constante e Afim", "Função Constante e Função Identidade"]],
  },
  {
    n: 29, bloco: "Funções", titulo: "Sinal da função afim e inequações do 1º grau", obr: TODAS,
    aulas: [["Função Constante e Afim", "Estudo do Sinal da Função Afim"], ["Função Constante e Afim", "Inequações do 1º Grau (simples, simultâneas, produto e quociente)"]],
    aprofundamento: [["Inequações", "Inequações do 1º Grau"]],
  },
  {
    n: 30, bloco: "Funções", titulo: "Função quadrática: raízes, soma e produto, forma fatorada", obr: TODAS,
    aulas: [["Função Quadrática", "Definição e Gráfico"], ["Função Quadrática", "Concavidade e Forma Canônica"], ["Equações do 2º Grau", "Relações de Girard (Soma e Produto)"]],
  },
  { n: 31, bloco: "Funções", titulo: "Vértice, máximos e mínimos em problemas", obr: TODAS, aulas: [["Função Quadrática", "Zeros e Vértice da Parábola"], ["Função Quadrática", "Máximo, Mínimo e Imagem"]] },
  {
    n: 32, bloco: "Funções", titulo: "Sinal da quadrática, inequações do 2º grau, produto e quociente", obr: TODAS,
    aulas: [["Função Quadrática", "Estudo do Sinal e Inequação do 2º Grau"], ["Inequações", "Inequações Produto e Quociente"]],
    aprofundamento: [["Função Quadrática", "Comparação de um Número com as Raízes da Equação do 2º Grau"], ["Inequações", "Inequações do 2º Grau"], ["Inequações", "Estudo do Sinal"], ["Inequações", "Aplicações de Inequações"]],
  },
  {
    n: 33, bloco: "Funções", titulo: "Injetora, sobrejetora, bijetora, paridade, composta e inversa", obr: "FCNPGT", opc: "E",
    aulas: [["Função Composta e Inversa", "Função Composta"], ["Função Composta e Inversa", "Funções Sobrejetora, Injetora e Bijetora"], ["Função Composta e Inversa", "Função Inversa"]],
    parcial: "paridade",
  },
  {
    n: 34, bloco: "Funções", titulo: "Função modular e funções definidas por várias sentenças", obr: "FCNPGT", opc: "E",
    aulas: [["Função Modular", "Módulo de um Número Real"], ["Função Modular", "Função Modular: Definição e Gráfico"], ["Função Modular", "Equações Modulares"]],
    aprofundamento: [["Função Modular", "Inequações Modulares"]],
    parcial: "funções definidas por várias sentenças",
  },
  { n: 35, bloco: "Funções", titulo: "Transformações de gráficos: translação, reflexão e dilatação", obr: "FCNP", opc: "EGT", aulas: [["Outras Funções Elementares", "Transformações de Gráficos (translação, reflexão e dilatação)"]] },

  // ── Bloco 7 — Exponencial e Logaritmo
  {
    n: 36, bloco: "Exponencial e Logaritmo", titulo: "Função exponencial: equações, inequações, crescimento e decaimento", obr: TODAS,
    aulas: [["Função Exponencial", "Definição e Propriedades"], ["Função Exponencial", "Gráfico da Função Exponencial"], ["Função Exponencial", "Equações Exponenciais"], ["Função Exponencial", "Inequações Exponenciais"]],
  },
  {
    n: 37, bloco: "Exponencial e Logaritmo", titulo: "Logaritmos: definição, condição de existência e propriedades", obr: TODAS,
    aulas: [["Logaritmos", "Conceito de Logaritmo e Antilogaritmo"], ["Logaritmos", "Consequências da Definição"], ["Logaritmos", "Propriedades dos Logaritmos"]],
  },
  {
    n: 38, bloco: "Exponencial e Logaritmo", titulo: "Mudança de base, equações e inequações logarítmicas", obr: "FCNPGT", opc: "E",
    aulas: [["Logaritmos", "Mudança de Base"], ["Equações e Inequações Logarítmicas", "Equações Logarítmicas"], ["Equações e Inequações Logarítmicas", "Inequações Logarítmicas"]],
  },
  {
    n: 39, bloco: "Exponencial e Logaritmo", titulo: "Função logarítmica e aplicações (pH, Richter, decibéis, meia-vida)", obr: TODAS,
    aulas: [["Função Logarítmica", "Definição, Propriedades e Gráfico"]],
    aprofundamento: [["Logaritmos Decimais", "Característica e Mantissa"], ["Logaritmos Decimais", "Regras da Característica"]],
    parcial: "aplicações (pH, Richter, decibéis, meia-vida)",
  },

  // ── Bloco 8 — Sequências
  {
    n: 40, bloco: "Sequências", titulo: "Sequências por lei de formação e recorrência; PA (termo geral, propriedades, soma)", obr: TODAS,
    aulas: [["Sequências", "Noções Iniciais e Lei de Formação"], ["Progressão Aritmética", "Definição e Classificação"], ["Progressão Aritmética", "Fórmula do Termo Geral e Interpolação Aritmética"], ["Progressão Aritmética", "Soma dos Termos de uma P.A."]],
    aprofundamento: [["Sequências", "Igualdade de Sequências"]],
  },
  {
    n: 41, bloco: "Sequências", titulo: "PG (termo geral, soma finita e infinita) e PA/PG combinadas", obr: TODAS,
    aulas: [["Progressão Geométrica", "Definição e Classificação"], ["Progressão Geométrica", "Fórmula do Termo Geral e Interpolação Geométrica"], ["Progressão Geométrica", "Produto e Soma dos Termos de uma P.G. Finita"], ["Progressão Geométrica", "Limite de uma Sequência e Soma da P.G. Infinita"]],
  },

  // ── Bloco 9 — Geometria Plana
  {
    n: 42, bloco: "Geometria Plana", titulo: "Ângulos, paralelismo, triângulos, congruência e pontos notáveis", obr: TODAS,
    aulas: [["Ângulos e Triângulos", "Ângulos e Retas Paralelas"], ["Ângulos e Triângulos", "Triângulos: Elementos e Classificação"], ["Ângulos e Triângulos", "Congruência de Triângulos"]],
    parcial: "pontos notáveis",
  },
  {
    n: 43, bloco: "Geometria Plana", titulo: "Semelhança de triângulos e polígonos, Teorema de Tales, relações métricas e Pitágoras", obr: TODAS,
    aulas: [["Ângulos e Triângulos", "Semelhança de Triângulos e Teorema de Tales"]],
    parcial: "relações métricas no triângulo retângulo e Pitágoras",
  },
  {
    n: 44, bloco: "Geometria Plana", titulo: "Trigonometria no triângulo retângulo, lei dos senos e lei dos cossenos", obr: TODAS,
    aulas: [
      ["Trigonometria no Triângulo Retângulo", "Razões Trigonométricas no Triângulo Retângulo"], ["Trigonometria no Triângulo Retângulo", "Razões Trigonométricas de Ângulos Notáveis (30°, 45°, 60°)"],
      ["Trigonometria em Triângulos Quaisquer", "Lei dos Senos"], ["Trigonometria em Triângulos Quaisquer", "Lei dos Cossenos"],
    ],
    aprofundamento: [
      ["Trigonometria no Triângulo Retângulo", "Revisão de Ângulos e Geometria Básica"], ["Trigonometria no Triângulo Retângulo", "Relações entre Seno, Cosseno, Tangente e Cotangente"],
      ["Trigonometria no Triângulo Retângulo", "Ângulos Complementares"], ["Trigonometria em Triângulos Quaisquer", "Resolução de Triângulos"],
    ],
  },
  {
    n: 45, bloco: "Geometria Plana", titulo: "Quadriláteros notáveis, polígonos regulares e seus ângulos", obr: TODAS,
    aulas: [["Polígonos e Quadriláteros", "Polígonos: Soma de Ângulos Internos e Externos"], ["Polígonos e Quadriláteros", "Quadriláteros Notáveis"]],
  },
  {
    n: 46, bloco: "Geometria Plana", titulo: "Circunferência: arcos, ângulos inscritos e centrais, potência de ponto, polígonos inscritos", obr: TODAS,
    aulas: [["Circunferência", "Elementos da Circunferência e do Círculo"], ["Circunferência", "Ângulos na Circunferência"], ["Circunferência", "Relações Métricas na Circunferência"]],
  },
  { n: 47, bloco: "Geometria Plana", titulo: "Áreas: triângulos, quadriláteros, hexágono, círculo, setor, coroa e figuras compostas", obr: TODAS, aulas: [["Áreas", "Áreas de Figuras Planas"]] },

  // ── Bloco 10 — Geometria Espacial
  { n: 48, bloco: "Geometria Espacial", titulo: "Geometria de posição, visão espacial, vistas e projeção ortogonal", obr: TODAS, aulas: [["Geometria de Posição", "Noções de Ponto, Reta e Plano"]], parcial: "vistas e projeção ortogonal" },
  { n: 49, bloco: "Geometria Espacial", titulo: "Poliedros, relação de Euler e planificação de sólidos", obr: TODAS, aulas: [["Poliedros", "Elementos e Relação de Euler"]], parcial: "planificação de sólidos" },
  { n: 50, bloco: "Geometria Espacial", titulo: "Prismas, paralelepípedos, cubos e cilindros (áreas, volumes e capacidade em litros)", obr: TODAS, aulas: [["Poliedros", "Prismas"], ["Corpos Redondos", "Cilindro"]] },
  { n: 51, bloco: "Geometria Espacial", titulo: "Pirâmides e cones", obr: TODAS, aulas: [["Poliedros", "Pirâmides"], ["Corpos Redondos", "Cone e Tronco de Cone"]] },
  { n: 52, bloco: "Geometria Espacial", titulo: "Esfera, troncos e semelhança de sólidos (razão de áreas e volumes)", obr: TODAS, aulas: [["Corpos Redondos", "Esfera"], ["Poliedros", "Troncos de Pirâmide"]], parcial: "semelhança de sólidos" },
  { n: 53, bloco: "Geometria Espacial", titulo: "Inscrição e circunscrição de sólidos", obr: "FCNPG", opc: "ET", aulas: [["Corpos Redondos", "Inscrição e Circunscrição de Sólidos"]] },

  // ── Bloco 11 — Trigonometria
  {
    n: 54, bloco: "Trigonometria", titulo: "Arcos, radianos, ciclo trigonométrico e redução ao 1º quadrante", obr: "FCNPGT", opc: "E",
    aulas: [
      ["Arcos, Ângulos e Ciclo Trigonométrico", "Arcos de Circunferência"], ["Arcos, Ângulos e Ciclo Trigonométrico", "Medidas de Arcos e de Ângulos (grau e radiano)"], ["Arcos, Ângulos e Ciclo Trigonométrico", "Ciclo Trigonométrico"],
      ["Razões Trigonométricas na Circunferência", "Noções Gerais, Seno e Cosseno"], ["Razões Trigonométricas na Circunferência", "Arcos Notáveis na Circunferência"], ["Razões Trigonométricas na Circunferência", "Redução ao 1º Quadrante"],
    ],
    aprofundamento: [["Razões Trigonométricas na Circunferência", "Tangente, Cotangente, Secante e Cossecante"]],
  },
  {
    n: 55, bloco: "Trigonometria", titulo: "Funções trigonométricas, gráficos e fenômenos periódicos", obr: TODAS,
    aulas: [["Funções Circulares", "Funções Periódicas e Noções Básicas"], ["Funções Circulares", "Função Seno e Função Cosseno"]],
    aprofundamento: [["Funções Circulares", "Função Tangente, Cotangente, Secante e Cossecante"], ["Funções Circulares", "Funções Pares e Ímpares"], ["Funções Circulares Inversas", "Função Arco-seno"], ["Funções Circulares Inversas", "Função Arco-cosseno"], ["Funções Circulares Inversas", "Função Arco-tangente"]],
  },
  {
    n: 56, bloco: "Trigonometria", titulo: "Operações com arcos: soma, diferença, arco duplo e identidades", obr: "FCNPGT",
    aulas: [["Razões Trigonométricas na Circunferência", "Relações Fundamentais da Trigonometria"], ["Transformações e Identidades", "Fórmulas de Adição"], ["Transformações e Identidades", "Fórmulas de Multiplicação (arco duplo/triplo)"]],
    aprofundamento: [["Transformações e Identidades", "Fórmulas de Divisão (arco metade) e Transformação em Produto"], ["Transformações e Identidades", "Demonstração de Identidades Trigonométricas"]],
  },
  {
    n: 57, bloco: "Trigonometria", titulo: "Equações e inequações trigonométricas", obr: "FCNPGT",
    aulas: [["Equações e Inequações Trigonométricas", "Equações Fundamentais (sen, cos, tg)"], ["Equações e Inequações Trigonométricas", "Equações Clássicas"], ["Equações e Inequações Trigonométricas", "Inequações de Seno, Cosseno e Tangente"]],
  },

  // ── Bloco 12 — Geometria Analítica
  {
    n: 58, bloco: "Geometria Analítica", titulo: "Ponto: distância, ponto médio, alinhamento e área por determinante", obr: "FCNPGT", opc: "E",
    aulas: [["Coordenadas Cartesianas no Plano", "Noções Básicas e Localização de Pontos"], ["Coordenadas Cartesianas no Plano", "Distância entre Dois Pontos"], ["Coordenadas Cartesianas no Plano", "Condição de Alinhamento de Três Pontos"], ["Distância de Ponto a Reta", "Área do Triângulo por Coordenadas"]],
    aprofundamento: [["Coordenadas Cartesianas no Plano", "Razão entre Segmentos Colineares e Coordenadas do Terceiro Ponto"]],
  },
  {
    n: 59, bloco: "Geometria Analítica", titulo: "Reta: equações, coeficiente angular, paralelismo e perpendicularidade", obr: "FCNPGT",
    aulas: [["Equação da Reta", "Equação Geral da Reta"], ["Equação da Reta", "Formas da Equação da Reta"], ["Teoria Angular da Reta", "Coeficiente Angular"], ["Teoria Angular da Reta", "Equação de uma Reta Dado um Ponto"], ["Teoria Angular da Reta", "Condições de Paralelismo e Perpendicularismo"]],
    aprofundamento: [["Equação da Reta", "Interseção e Posições Relativas de Duas Retas"], ["Equação da Reta", "Feixe de Retas Concorrentes e Paralelas"]],
  },
  {
    n: 60, bloco: "Geometria Analítica", titulo: "Distância de ponto a reta e ângulo entre retas", obr: "FCNPGT",
    aulas: [["Distância de Ponto a Reta", "Distância entre Ponto e Reta"], ["Teoria Angular da Reta", "Ângulo entre Duas Retas"]],
    aprofundamento: [["Distância de Ponto a Reta", "Bissetrizes dos Ângulos de Duas Retas"], ["Distância de Ponto a Reta", "Inequações do 1º Grau (semiplanos)"]],
  },
  {
    n: 61, bloco: "Geometria Analítica", titulo: "Circunferência: equações e posições relativas", obr: "FCNPGT",
    aulas: [["Circunferências", "Equação Reduzida e Normal"], ["Circunferências", "Reconhecimento da Equação da Circunferência"], ["Circunferências", "Posições entre Ponto e Circunferência"], ["Circunferências", "Posições entre Reta e Circunferência"], ["Circunferências", "Posições entre Duas Circunferências"]],
    aprofundamento: [["Problemas sobre Circunferências", "Problemas de Tangência"], ["Problemas sobre Circunferências", "Determinação de Circunferências"]],
  },
  {
    n: 62, bloco: "Geometria Analítica", titulo: "Cônicas: elipse, parábola e hipérbole", obr: "", opc: "FCPGT",
    aulas: [["Cônicas", "Elipse"], ["Cônicas", "Hipérbole"], ["Cônicas", "Parábola"]],
    aprofundamento: [["Cônicas", "Reconhecimento e Interseção de Cônicas"], ["Cônicas", "Tangentes a uma Cônica"]],
  },

  // ── Bloco 13 — Matrizes e Sistemas
  {
    n: 63, bloco: "Matrizes e Sistemas", titulo: "Matrizes: tipos, operações e inversa", obr: "FCNPGT",
    aulas: [["Matrizes", "Noção de Matriz e Matrizes Especiais"], ["Matrizes", "Igualdade e Adição de Matrizes"], ["Matrizes", "Produto de Número por Matriz"], ["Matrizes", "Produto de Matrizes"], ["Matrizes", "Matriz Transposta"], ["Matrizes", "Matrizes Inversíveis"]],
  },
  {
    n: 64, bloco: "Matrizes e Sistemas", titulo: "Determinantes", obr: "FCNPGT",
    aulas: [["Determinantes", "Definição de Determinante (ordem ≤ 3)"], ["Determinantes", "Teorema de Laplace"], ["Determinantes", "Propriedades dos Determinantes"]],
    aprofundamento: [["Determinantes", "Menor Complementar e Complemento Algébrico"], ["Determinantes", "Regra de Chió"], ["Determinantes", "Matriz de Vandermonde"]],
  },
  {
    n: 65, bloco: "Matrizes e Sistemas", titulo: "Sistemas lineares: escalonamento e discussão por parâmetros", obr: "FCNPGT",
    aulas: [["Sistemas Lineares", "Introdução aos Sistemas Lineares"], ["Sistemas Lineares", "Teorema de Cramer"], ["Sistemas Lineares", "Sistemas Escalonados"], ["Sistemas Lineares", "Sistemas Equivalentes e Escalonamento de um Sistema"]],
    aprofundamento: [["Sistemas Lineares", "Sistema Linear Homogêneo"], ["Sistemas Lineares", "Teorema de Rouché-Capelli (Característica de uma Matriz)"]],
  },

  // ── Bloco 14 — Complexos e Polinômios
  {
    n: 66, bloco: "Complexos e Polinômios", titulo: "Números complexos: forma algébrica e operações", obr: "FCPGT", opc: "N",
    aulas: [["Números Complexos", "Operações com Pares Ordenados"], ["Números Complexos", "Forma Algébrica"]],
    aprofundamento: [["Números Complexos (introdução)", "Números Complexos (introdução)"]],
  },
  {
    n: 67, bloco: "Complexos e Polinômios", titulo: "Complexos: forma trigonométrica e De Moivre", obr: "FCP", opc: "GT",
    aulas: [["Números Complexos", "Forma Trigonométrica"], ["Números Complexos", "Potenciação de Complexos"]],
    aprofundamento: [["Números Complexos", "Radiciação de Complexos"], ["Números Complexos", "Equações Binômias e Trinômias"]],
  },
  {
    n: 68, bloco: "Complexos e Polinômios", titulo: "Polinômios: operações, divisão, Briot-Ruffini e teorema do resto", obr: "FCPT", opc: "NG",
    aulas: [["Polinômios", "Definição e Igualdade de Polinômios"], ["Polinômios", "Operações com Polinômios"], ["Polinômios", "Divisão de Polinômios"], ["Polinômios", "Divisão por Binômios do 1º Grau"]],
    aprofundamento: [["Polinômios", "Grau de um Polinômio"]],
  },
  {
    n: 69, bloco: "Complexos e Polinômios", titulo: "Equações polinomiais: raízes, multiplicidade e relações de Girard", obr: "FCP", opc: "GT",
    aulas: [["Equações Polinomiais", "Definições e Número de Raízes"], ["Equações Polinomiais", "Multiplicidade de uma Raiz"], ["Equações Polinomiais", "Relações de Girard"]],
    aprofundamento: [["Equações Polinomiais", "Raízes Complexas e Raízes Reais"], ["Equações Polinomiais", "Raízes Racionais"]],
  },

  // ── Bloco 15 — Reta final
  { n: 70, bloco: "Reta final", titulo: "Prática de 2ª fase: resolução discursiva e justificativa", obr: "FCNP", tipo: "segunda-fase", aulas: [] },
  { n: 71, bloco: "Reta final", titulo: "Simulado completo da banca (prova anterior)", obr: TODAS, tipo: "simulado", aulas: [] },
  { n: 72, bloco: "Reta final", titulo: "Correção do simulado e revisão dos erros", obr: TODAS, tipo: "correcao", aulas: [] },
];

/** Situação do tópico para as bancas escolhidas: obrigatório em qualquer uma vence. */
export function situacaoDoTopico(t: TopicoMestre, bancas: Banca[]): "obr" | "opc" | null {
  if (bancas.some((b) => t.obr.includes(b))) return "obr";
  if (bancas.some((b) => t.opc?.includes(b))) return "opc";
  return null;
}
