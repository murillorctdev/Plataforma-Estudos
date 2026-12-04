/**
 * Módulos de demonstração: 10 módulos por disciplina, cada um com 2 aulas
 * exemplares em vídeo do YouTube (amostra provisória, trocar antes de vender).
 * - `categoria` precisa estar em `disciplines[].categories` (src/config/site.ts).
 * - `busca` é o termo usado por `npm run demo:videos`; o vídeo fica em modulosDemo.videos.json.
 * - `npm run seed:demo` cadastra tudo no banco (idempotente).
 */
export interface AulaDemo { titulo: string; busca: string }
export interface ModuloDemo { nome: string; descricao: string; aulas: [AulaDemo, AulaDemo]; categoria?: string }
export interface DisciplinaDemo { slug: string; categoria: string; icone: string; modulos: ModuloDemo[] }

const m = (nome: string, descricao: string, a1: string, a2: string, ctx: string, categoria?: string): ModuloDemo => ({
  nome, descricao, ...(categoria ? { categoria } : {}),
  aulas: [{ titulo: a1, busca: `${a1} ${ctx} aula` }, { titulo: a2, busca: `${a2} ${ctx} aula` }],
});

export const MODULOS_DEMO: DisciplinaDemo[] = [
  { slug: 'matematica', categoria: 'Matemática', icone: '∑', modulos: [
    m('Razão, proporção e porcentagem', 'A matemática do dia a dia, a mais cobrada no ENEM', 'Razão e proporção', 'Porcentagem', 'matemática ENEM'),
    m('Funções', 'Ler, montar e interpretar gráficos', 'Função afim', 'Função quadrática', 'matemática'),
    m('Exponencial e logaritmo', 'Crescimento, juros e escalas', 'Função exponencial', 'Logaritmo', 'matemática'),
    m('Progressões', 'Sequências e padrões numéricos', 'Progressão aritmética', 'Progressão geométrica', 'matemática'),
    m('Geometria plana', 'Áreas, perímetros e semelhança', 'Áreas de figuras planas', 'Semelhança de triângulos', 'matemática'),
    m('Geometria espacial', 'Volumes e sólidos', 'Prismas e cilindros', 'Pirâmides, cones e esferas', 'matemática'),
    m('Trigonometria', 'Triângulos e ciclo trigonométrico', 'Trigonometria no triângulo retângulo', 'Ciclo trigonométrico', 'matemática'),
    m('Análise combinatória', 'Contar sem listar tudo', 'Princípio fundamental da contagem', 'Arranjo e combinação', 'matemática'),
    m('Probabilidade', 'Chances e eventos', 'Probabilidade introdução', 'Probabilidade condicional', 'matemática ENEM'),
    m('Estatística', 'Média, moda, mediana e gráficos', 'Média moda e mediana', 'Desvio padrão', 'matemática ENEM'),
  ]},
  { slug: 'portugues', categoria: 'Português', icone: 'Aa', modulos: [
    m('Interpretação de texto', 'Ler com estratégia', 'Interpretação de texto', 'Inferência e pressupostos', 'português ENEM'),
    m('Gêneros textuais', 'Reconhecer a função de cada texto', 'Gêneros textuais', 'Tipos textuais', 'português'),
    m('Funções da linguagem', 'Para que serve cada mensagem', 'Funções da linguagem', 'Elementos da comunicação', 'português ENEM'),
    m('Variação linguística', 'Norma, contexto e preconceito linguístico', 'Variação linguística', 'Norma culta e preconceito linguístico', 'português ENEM'),
    m('Figuras de linguagem', 'Sentido figurado e efeitos', 'Figuras de linguagem', 'Metáfora e metonímia', 'português'),
    m('Classes de palavras', 'A base da gramática', 'Classes gramaticais', 'Pronomes', 'português'),
    m('Sintaxe', 'Como a frase se organiza', 'Termos essenciais da oração', 'Orações subordinadas', 'português'),
    m('Concordância e regência', 'Combinar as palavras certo', 'Concordância verbal', 'Regência e crase', 'português'),
    m('Pontuação e coesão', 'Ligar ideias com clareza', 'Uso da vírgula', 'Coesão e coerência', 'português'),
    m('Literatura brasileira', 'Escolas literárias para o vestibular', 'Romantismo', 'Modernismo', 'literatura brasileira'),
  ]},
  { slug: 'redacao', categoria: 'Redação', icone: '✎', modulos: [
    m('A redação do ENEM', 'Como a prova funciona', 'Como funciona a redação do ENEM', 'Texto dissertativo argumentativo', 'redação ENEM'),
    m('As cinco competências', 'O que o corretor avalia', 'Competências da redação ENEM', 'Competência 1 norma culta', 'redação'),
    m('Tema e tese', 'Entender o tema e se posicionar', 'Como interpretar o tema da redação', 'Como fazer a tese', 'redação ENEM'),
    m('Introdução', 'Começar bem', 'Como fazer a introdução', 'Introdução com repertório', 'redação ENEM'),
    m('Desenvolvimento', 'Argumentar com profundidade', 'Como fazer o desenvolvimento', 'Tipos de argumento', 'redação ENEM'),
    m('Repertório sociocultural', 'Citações e dados que valem nota', 'Repertório sociocultural', 'Repertório coringa', 'redação ENEM'),
    m('Coesão', 'Conectivos e progressão', 'Conectivos na redação', 'Coesão competência 4', 'redação ENEM'),
    m('Proposta de intervenção', 'Os cinco elementos', 'Proposta de intervenção', 'Proposta de intervenção completa exemplo', 'redação ENEM'),
    m('Conclusão e revisão', 'Fechar o texto e revisar', 'Como fazer a conclusão', 'Erros comuns na redação', 'redação ENEM'),
    m('Redações nota 1000', 'Analisar textos modelo', 'Redação nota 1000 análise', 'Como estudar redação', 'ENEM'),
  ]},
  { slug: 'historia', categoria: 'História', icone: '⌛', modulos: [
    m('Antiguidade', 'Grécia e Roma', 'Grécia antiga', 'Roma antiga', 'história'),
    m('Idade Média', 'Feudalismo e Igreja', 'Feudalismo', 'Cruzadas', 'história'),
    m('Idade Moderna', 'Renascimento, Reformas e Absolutismo', 'Renascimento', 'Reforma protestante', 'história'),
    m('Brasil Colônia', 'Da chegada portuguesa ao ouro', 'Brasil colônia', 'Ciclo do ouro', 'história do Brasil'),
    m('Revoluções', 'Iluminismo, Revolução Francesa e Industrial', 'Revolução Francesa', 'Revolução Industrial', 'história'),
    m('Brasil Império', 'Independência, reinados e abolição', 'Independência do Brasil', 'Segundo reinado', 'história do Brasil'),
    m('República Velha', 'Coronelismo e revoltas', 'República velha', 'Revolta de Canudos', 'história do Brasil'),
    m('Guerras mundiais', 'O século XX em conflito', 'Primeira guerra mundial', 'Segunda guerra mundial', 'história'),
    m('Era Vargas e ditadura', 'Estado Novo e regime militar', 'Era Vargas', 'Ditadura militar no Brasil', 'história do Brasil'),
    m('Guerra Fria', 'O mundo bipolar', 'Guerra fria', 'Fim da URSS', 'história'),
  ]},
  { slug: 'geografia', categoria: 'Geografia', icone: '◎', modulos: [
    m('Cartografia', 'Mapas, escalas e projeções', 'Escala cartográfica', 'Projeções cartográficas', 'geografia'),
    m('Geologia e relevo', 'A estrutura da Terra', 'Estrutura geológica', 'Formas de relevo', 'geografia'),
    m('Clima', 'Tipos de clima e fenômenos', 'Climatologia', 'Fenômenos climáticos El Niño', 'geografia'),
    m('Biomas brasileiros', 'Vegetação e conservação', 'Biomas brasileiros', 'Domínios morfoclimáticos', 'geografia'),
    m('Hidrografia', 'Bacias e recursos hídricos', 'Hidrografia do Brasil', 'Crise hídrica', 'geografia'),
    m('População', 'Demografia e migrações', 'Demografia', 'Migrações', 'geografia'),
    m('Urbanização', 'Cidades e seus problemas', 'Urbanização brasileira', 'Problemas urbanos', 'geografia ENEM'),
    m('Agropecuária', 'Campo, agronegócio e conflitos', 'Agropecuária no Brasil', 'Questão agrária', 'geografia'),
    m('Indústria e energia', 'Matriz energética e industrialização', 'Industrialização brasileira', 'Fontes de energia', 'geografia'),
    m('Geopolítica', 'Globalização e conflitos atuais', 'Globalização', 'Geopolítica mundial', 'geografia'),
  ]},
  { slug: 'biologia', categoria: 'Biologia', icone: '❧', modulos: [
    m('Citologia', 'A célula e suas organelas', 'Citologia organelas', 'Membrana plasmática', 'biologia'),
    m('Metabolismo energético', 'Respiração e fotossíntese', 'Respiração celular', 'Fotossíntese', 'biologia'),
    m('Divisão celular', 'Mitose e meiose', 'Mitose', 'Meiose', 'biologia'),
    m('Genética', 'Herança e leis de Mendel', 'Primeira lei de Mendel', 'Segunda lei de Mendel', 'biologia'),
    m('Evolução', 'Teorias e evidências', 'Teorias da evolução', 'Seleção natural', 'biologia'),
    m('Ecologia', 'Relações e ciclos', 'Cadeia alimentar', 'Ciclos biogeoquímicos', 'biologia'),
    m('Fisiologia humana', 'Como o corpo funciona', 'Sistema digestório', 'Sistema circulatório', 'biologia'),
    m('Botânica', 'Plantas e suas estruturas', 'Botânica introdução', 'Fisiologia vegetal', 'biologia'),
    m('Zoologia', 'Diversidade animal', 'Zoologia invertebrados', 'Zoologia vertebrados', 'biologia'),
    m('Microbiologia e saúde', 'Vírus, bactérias e doenças', 'Vírus', 'Bactérias', 'biologia'),
  ]},
  { slug: 'fisica', categoria: 'Física', icone: '↗', modulos: [
    m('Cinemática', 'Descrever o movimento', 'Movimento uniforme', 'Movimento uniformemente variado', 'física'),
    m('Leis de Newton', 'Forças e movimento', 'Leis de Newton', 'Força de atrito', 'física'),
    m('Energia e trabalho', 'Conservação da energia', 'Trabalho e potência', 'Conservação da energia mecânica', 'física'),
    m('Quantidade de movimento', 'Impulso e colisões', 'Impulso e quantidade de movimento', 'Colisões', 'física'),
    m('Hidrostática', 'Pressão e empuxo', 'Pressão hidrostática', 'Empuxo', 'física'),
    m('Termologia', 'Calor e temperatura', 'Calorimetria', 'Dilatação térmica', 'física'),
    m('Óptica', 'Luz, espelhos e lentes', 'Óptica geométrica', 'Lentes esféricas', 'física'),
    m('Ondulatória', 'Ondas e som', 'Ondas', 'Acústica', 'física'),
    m('Eletrodinâmica', 'Corrente e circuitos', 'Corrente elétrica', 'Leis de Ohm', 'física'),
    m('Eletromagnetismo', 'Campo magnético e indução', 'Campo magnético', 'Indução eletromagnética', 'física'),
  ]},
  { slug: 'quimica', categoria: 'Química', icone: '⚗', modulos: [
    m('Atomística', 'Modelos atômicos e estrutura', 'Modelos atômicos', 'Distribuição eletrônica', 'química'),
    m('Tabela periódica', 'Organização e propriedades', 'Tabela periódica', 'Propriedades periódicas', 'química'),
    m('Ligações químicas', 'Como os átomos se unem', 'Ligações químicas', 'Geometria molecular', 'química'),
    m('Funções inorgânicas', 'Ácidos, bases, sais e óxidos', 'Ácidos e bases', 'Sais e óxidos', 'química'),
    m('Estequiometria', 'Cálculos químicos', 'Mol e massa molar', 'Estequiometria', 'química'),
    m('Soluções', 'Concentração e diluição', 'Concentração de soluções', 'Diluição e mistura de soluções', 'química'),
    m('Termoquímica', 'Energia nas reações', 'Termoquímica entalpia', 'Lei de Hess', 'química'),
    m('Cinética e equilíbrio', 'Velocidade e equilíbrio químico', 'Cinética química', 'Equilíbrio químico', 'química'),
    m('Eletroquímica', 'Pilhas e eletrólise', 'Pilhas eletroquímica', 'Eletrólise', 'química'),
    m('Química orgânica', 'Cadeias e funções orgânicas', 'Introdução à química orgânica', 'Funções orgânicas', 'química'),
  ]},
  { slug: 'outras-materias', categoria: 'Atualidades', icone: '+', modulos: [
    m('Inglês: leitura para o ENEM', 'Estratégias de leitura em inglês', 'Interpretação de texto em inglês', 'Cognatos e falsos cognatos', 'inglês ENEM', 'Inglês'),
    m('Inglês: gramática essencial', 'Tempos verbais mais cobrados', 'Simple present', 'Simple past', 'inglês', 'Inglês'),
    m('Espanhol: leitura para o ENEM', 'Estratégias de leitura em espanhol', 'Interpretação de texto em espanhol', 'Falsos amigos espanhol', 'espanhol ENEM', 'Espanhol'),
    m('Filosofia antiga', 'Pré-socráticos, Sócrates, Platão e Aristóteles', 'Sócrates e Platão', 'Aristóteles', 'filosofia', 'Filosofia'),
    m('Filosofia moderna', 'Racionalismo, empirismo e Kant', 'Descartes racionalismo', 'Empirismo', 'filosofia', 'Filosofia'),
    m('Ética e política', 'Contratualistas e ética', 'Contratualistas Hobbes Locke Rousseau', 'Ética', 'filosofia', 'Filosofia'),
    m('Clássicos da sociologia', 'Durkheim, Weber e Marx', 'Durkheim', 'Max Weber', 'sociologia', 'Sociologia'),
    m('Cultura e sociedade', 'Cultura, identidade e indústria cultural', 'Cultura e ideologia', 'Indústria cultural', 'sociologia', 'Sociologia'),
    m('Cidadania e movimentos sociais', 'Direitos e participação', 'Cidadania', 'Movimentos sociais', 'sociologia', 'Sociologia'),
    m('Atualidades', 'Temas do momento para a prova', 'Atualidades para o ENEM', 'Meio ambiente e sustentabilidade', 'atualidades'),
  ]},
];
