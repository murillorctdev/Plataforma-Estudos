# Seu Cursinho — demonstração multidisciplinar

Projeto independente destinado à venda e personalização por professores ou equipes. Inclui uma vitrine multidisciplinar, perfis de professores editáveis e amostras interativas identificadas como demonstração.

O nome técnico é `plataforma-cursos`. A marca provisória é **Seu Cursinho**. Edite `src/config/site.ts` para personalizar marca, cores, disciplinas, professores e contatos. Veja o [guia de personalização](docs/PERSONALIZACAO.md).

## Tecnologia

- Next.js 16, React e TypeScript.
- PostgreSQL no Supabase, acessado pelas APIs do servidor.
- Autenticação própria com JWT; Supabase Auth ainda não é utilizado.

## Iniciar localmente

1. Instale as dependências com `npm ci`.
2. Copie `.env.example` para `.env.local` caso o arquivo local ainda não exista.
3. Siga o [guia do Supabase](docs/SUPABASE.md) para criar as tabelas e configurar `DATABASE_URL` e `JWT_SECRET`.
4. Execute `npm run db:check` para verificar a conexão e as tabelas.
5. Execute `npm run dev` e acesse **http://localhost:3001**.

A porta 3001 é própria deste projeto. Se já houver um servidor rodando nela, encerre a instância anterior com Ctrl+C antes de abrir outra.

## Banco de dados

A migration inicial está em [supabase/migrations/202611120001_initial_schema.sql](supabase/migrations/202611120001_initial_schema.sql).

O esquema `app_private` contém 18 tabelas com acesso exclusivo pelo servidor. Não são necessários MongoDB ou Mongoose. A migration parte de um banco vazio e não importa dados da Plasma.

## Verificações

`npm run test:database` testa a migration e os repositórios em PostgreSQL via PGlite.

`npm run test:site` executa as regressões das APIs existentes.

`npx tsc --noEmit` verifica os tipos; `npm run build` gera a aplicação de produção.

## Estado do produto

O catálogo, as páginas de disciplinas e a área de exercícios são multidisciplinares. As aulas e exercícios publicados são consultados no Supabase. Trilhas, professores e questões de exemplo são claramente identificados. O modo de demonstração bloqueia novas cobranças.

Os mapas detalhados, simulados e o motor de plano de estudos mantêm o currículo de Matemática existente e são identificados nesse contexto; expandi-los exige conteúdo e regras adicionais. Login, área do aluno e acesso às aulas foram preservados.

Cada instalação usa seu próprio banco e suas credenciais. Isolamento de vários professores dentro de uma mesma instalação ainda não foi implementado. Pagamentos, e-mails e OAuth precisam de contas e credenciais próprias antes de uso.

## Atualização de pagamentos

Antes do deploy, aplique a migration `supabase/migrations/202611150001_payment_idempotency.sql` após a inicial. Ela adiciona a tabela privada de eventos (19 tabelas no total). Consulte [preparação para produção](docs/PRODUCAO.md) para a ordem de publicação e os limites atuais.
