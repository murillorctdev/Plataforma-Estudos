/** PERSONALIZAÇÃO: edite este arquivo para adaptar a demonstração ao comprador.
 * Não coloque senhas ou chaves aqui: esta configuração também é usada no navegador.
 */
export interface Discipline {
  slug: string;
  name: string;
  symbol: string;
  description: string;
  topics: string[];
  categories: string[];
}
export const siteConfig = {
  name: 'Seu Cursinho',
  tagline: 'Seu próximo capítulo começa aqui.',
  description: 'Um cursinho multidisciplinar para organizar suas aulas, praticar e acompanhar sua preparação para o ENEM, vestibulares e outras provas.',
  logo: '', // Caminho em /public, por exemplo /images/logo.svg. Vazio = símbolo de livro.
  demo: false, // Identifica amostras e desativa cobranças na demonstração comercial.
  defaultTheme: 'light' as 'light' | 'dark',
  colors: { primary: '#24675B', primaryHover: '#194F45', onPrimary: '#FFFFFF', darkPrimary: '#8CD5BD', darkOnPrimary: '#132D26', background: '#F8F9F6', ink: '#243831' },
  contacts: { email: '', whatsapp: '', instagram: '', youtube: '' },
  teachers: [
    { id: 'exatas', name: 'Nome do professor', discipline: 'Matemática e Física', photo: '', education: 'Adicione sua formação acadêmica', experience: 'Este espaço é reservado para apresentar sua trajetória e seu currículo' },
    { id: 'linguagens', name: 'Nome do professor', discipline: 'Português e Redação', photo: '', education: 'Adicione sua formação acadêmica', experience: 'Este espaço é reservado para apresentar sua trajetória e seu currículo' },
    { id: 'humanas', name: 'Nome do professor', discipline: 'História e Geografia', photo: '', education: 'Adicione sua formação acadêmica', experience: 'Este espaço é reservado para apresentar sua trajetória e seu currículo' },
    { id: 'natureza', name: 'Nome do professor', discipline: 'Biologia e Química', photo: '', education: 'Adicione sua formação acadêmica', experience: 'Este espaço é reservado para apresentar sua trajetória e seu currículo' },
  ],
};

export const disciplines: Discipline[] = [
  { slug: 'matematica', name: 'Matemática', symbol: '∑', description: 'Do raciocínio às soluções, um passo de cada vez.', topics: ['Números e proporções', 'Funções e gráficos', 'Geometria e probabilidade'], categories: ['Matemática', 'Fundamentos', 'Conjuntos e Números', 'Relações e Introdução às Funções', 'Funções Elementares', 'Função Exponencial e Logarítmica', 'Trigonometria', 'Sequências e Progressões', 'Matrizes e Determinantes', 'Sistemas Lineares', 'Análise Combinatória', 'Estatística e Probabilidade', 'Números Complexos', 'Polinômios e Equações', 'Geometria Plana', 'Geometria Espacial', 'Geometria Analítica', 'Cálculo', 'Álgebra'] },
  { slug: 'portugues', name: 'Português', symbol: 'Aa', description: 'Leia com atenção e compreenda além das palavras.', topics: ['Interpretação de textos', 'Gramática em contexto', 'Literatura e linguagem'], categories: ['Português', 'Literatura'] },
  { slug: 'redacao', name: 'Redação', symbol: '✎', description: 'Organize ideias e construa seus argumentos.', topics: ['Estrutura do texto', 'Argumentação e repertório', 'Coesão e revisão'], categories: ['Redação'] },
  { slug: 'historia', name: 'História', symbol: '⌛', description: 'Conecte acontecimentos e entenda o presente.', topics: ['História do Brasil', 'História geral', 'Cultura e sociedade'], categories: ['História'] },
  { slug: 'geografia', name: 'Geografia', symbol: '◎', description: 'Explore os espaços e as relações do mundo.', topics: ['Cartografia', 'Natureza e ambiente', 'Geopolítica e população'], categories: ['Geografia'] },
  { slug: 'biologia', name: 'Biologia', symbol: '❧', description: 'Descubra a vida, das células aos ecossistemas.', topics: ['Citologia e genética', 'Ecologia', 'Fisiologia humana'], categories: ['Biologia'] },
  { slug: 'fisica', name: 'Física', symbol: '↗', description: 'Entenda os fenômenos com conceitos e prática.', topics: ['Movimento e forças', 'Energia e eletricidade', 'Ondas e óptica'], categories: ['Física'] },
  { slug: 'quimica', name: 'Química', symbol: '⚗', description: 'Investigue a matéria e suas transformações.', topics: ['Estrutura da matéria', 'Reações químicas', 'Química orgânica'], categories: ['Química'] },
  { slug: 'outras-materias', name: 'Outras matérias', symbol: '+', description: 'Novos caminhos para ampliar sua preparação.', topics: ['Inglês e Espanhol', 'Filosofia e Sociologia', 'Atualidades'], categories: ['Inglês', 'Espanhol', 'Filosofia', 'Sociologia', 'Atualidades'] },
];

export const getDiscipline = (slug: string) => disciplines.find(d => d.slug === slug);
