# Personalizar o Seu Cursinho

O ponto de partida é **`src/config/site.ts`**. Ele alimenta a marca no menu, rodapé, login, metadados, e-mails e páginas internas, as cores dos temas, o catálogo de disciplinas e os perfis dos professores.

## Campos do comprador

| Campo | O que editar |
| --- | --- |
| `siteConfig.name` | Nome do cursinho |
| `tagline` e `description` | Frase de apresentação e descrição para metadados |
| `logo` | Caminho público do logotipo, como `/images/meu-logo.svg`; vazio usa o símbolo de livro |
| `colors` | Cores principal, hover, texto sobre o botão, fundo e variantes do tema escuro |
| `defaultTheme` | `light` ou `dark`, respeitando a escolha salva pelo usuário |
| `contacts` | E-mail, WhatsApp com DDI/DDD, URLs completas de Instagram e YouTube; campos vazios não viram links |
| `teachers` | Lista com qualquer quantidade de professores, inclusive apenas um |
| `disciplines` | Disciplinas, símbolos, descrições, tópicos de demonstração e categorias correspondentes no banco |
| `demo` | Mantém a identificação de demonstração, mostra amostras e bloqueia novas cobranças |

Os arquivos de imagem devem ficar em `public/`. Um arquivo `public/images/equipe/ana.jpg` é referenciado como `/images/equipe/ana.jpg`. Para cada professor, preencha `name`, `discipline`, `photo`, `education` e `experience`. Use apenas fotos e informações autorizadas. A grade se adapta à quantidade de pessoas.

Para trocar os ícones do navegador, substitua `src/app/icon.svg` e `src/app/apple-icon.png`. O ícone de livro atual é genérico. `public/logo.png` também foi atualizado para a identidade neutra.

## Acrescentar uma disciplina

Adicione um objeto a `disciplines` com `slug` único, `name`, `symbol`, `description`, `topics` e `categories`. A disciplina aparece automaticamente na página inicial, no catálogo, no filtro de exercícios, no sitemap e no cadastro administrativo de conteúdos. A rota `/disciplinas/slug` é criada dinamicamente.

As categorias precisam corresponder ao campo `categoria` dos conteúdos cadastrados. A página da disciplina mostra os cursos reais encontrados nessas categorias; os exercícios são relacionados pela categoria do curso. Não é necessário criar uma página manual para cada matéria.

As questões locais de exemplo ficam em `src/config/demo-exercises.ts`. Adicionar uma disciplina sem uma questão nesse arquivo mantém a listagem dos exercícios publicados, sem amostra local.

## Publicar conteúdo real

Use o painel administrativo para cadastrar os conteúdos, suas aulas, links de vídeo e materiais PDF. Os links da nova vitrine levam às rotas existentes de curso e exercício, preservando autenticação, controle de acesso e progresso. As demonstrações de tópicos e questões ficam no navegador e não criam registros fictícios no Supabase.

Os mapas detalhados de desempenho, simulados e o gerador de plano de estudos da base original ainda usam o currículo de Matemática. Esses recursos continuam disponíveis e são apresentados com esse contexto. A ampliação desses motores para outras disciplinas exige adaptar o currículo e as regras, além de cadastrar o conteúdo. A vitrine, o catálogo, as aulas e a listagem de exercícios aceitam as disciplinas configuradas.

## Da demonstração à instalação do comprador

1. Personalize a marca, os professores e os contatos.
2. Cadastre e revise os conteúdos reais, removendo ou substituindo as amostras.
3. Configure as credenciais próprias no `.env.local`, conforme `docs/SUPABASE.md`; configure `NEXT_PUBLIC_URL` com o domínio do comprador e cadastre seus retornos OAuth.
4. Revise os preços em `src/lib/precos.ts`, as condições comerciais na página de planos e os textos de e-mail. Só então configure o gateway e altere `demo` para `false` se desejar aceitar pagamentos.
5. Execute `npm run build`, `npm run test:site` e `npm run test:database`.

Desligar `demo` remove os avisos e as amostras, mas não transforma os textos reservados em perfis reais: revise `teachers` antes disso. O modo de demonstração bloqueia **novas cobranças** na API de checkout, sem modificar assinaturas existentes.

Cada comprador recebe uma instalação e um banco próprios. Esta personalização não cria isolamento entre várias equipes no mesmo banco. A mudança das chaves locais para o prefixo neutro `cursinho_` pode exigir novo login em navegadores que usaram a base anterior; contas e progresso persistidos no Supabase não são alterados.
