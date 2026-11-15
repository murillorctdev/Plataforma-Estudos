# Configurar o Supabase

Este projeto usa o **PostgreSQL do Supabase**, acessado exclusivamente pelas APIs Next.js. O login atual da aplicação (JWT, senhas com hash, login Google e equipe administrativa com 2FA) foi preservado. Não há integração com Supabase Auth nesta migração.

## Criar o projeto

1. Crie uma organização no painel do Supabase (por exemplo, `Lumora`).
2. Crie um projeto separado, por exemplo `plataforma-cursos`, e guarde a senha do banco.
3. Escolha a região próxima aos usuários e ao servidor que hospedará a aplicação.
4. Aguarde o projeto ficar disponível.

## Criar as tabelas

No **SQL Editor** do projeto novo, execute o conteúdo de:

`supabase/migrations/202611120001_initial_schema.sql`

A migration cria 18 tabelas no esquema `app_private`, com restrições de unicidade, relacionamentos e RLS habilitado. Não adicione esse esquema aos esquemas expostos pela Data API. `anon` e `authenticated` não têm permissão de acesso. As autorizações de aluno e administrador continuam nas rotas do servidor.

Execute a migration **uma vez, em um banco novo**. Ela não apaga nem importa dados da Plasma, não cria cursos de exemplo e não cria uma conta de administrador. Os dados da aplicação aparecem no Table Editor selecionando o esquema `app_private`.

## Configurar a conexão local

Em **Connect**, selecione **Transaction pooler**, copie a URI PostgreSQL e substitua o marcador da senha pela senha do banco, codificada para uso em URL. Use a URI exata fornecida pelo painel (incluindo host, usuário, referência do projeto e porta).

No `.env.local`:

```dotenv
DATABASE_URL=postgresql://postgres.REFERENCIA:SENHA_CODIFICADA@HOST_DO_POOLER:6543/postgres
JWT_SECRET=SEGREDO_ALEATORIO_EXCLUSIVO_DESTE_PROJETO
NEXT_PUBLIC_URL=http://localhost:3001
NEXTAUTH_URL=http://localhost:3001
```

O arquivo local já foi preparado e recebeu um segredo JWT aleatório. Preencha apenas a conexão, preservando os demais valores. Não publique `.env.local`, não envie a senha no chat e não use `NEXT_PUBLIC_` em `DATABASE_URL` ou `JWT_SECRET`.

Não são necessárias chaves `anon`, `publishable`, `secret` ou `service_role` para esta integração por PostgreSQL. O driver utiliza TLS, desabilita prepared statements para compatibilidade com o transaction pooler e mantém no máximo cinco conexões por processo.

Valide e reinicie o servidor:

```bash
npm run db:check
npm run dev
```

Se já houver um servidor deste projeto rodando, encerre-o com `Ctrl+C` antes de iniciar novamente. Acesse `http://localhost:3001`.

## Verificação e limites

```bash
npm run test:database
npm run test:site
npx tsc --noEmit
```

Os testes de banco executam a migration e as consultas em PostgreSQL local via PGlite, sem acessar dados externos. A conexão remota, os limites do plano e a configuração do pooler só podem ser validados depois de preencher `DATABASE_URL`.

Os repositórios em `src/lib/db` substituem o Mongoose. Os nomes dos campos e os identificadores textuais de 24 caracteres foram mantidos para compatibilidade com as APIs e URLs existentes. Campos estruturados como questões e planos de estudo usam JSONB; relatórios usam SQL. As atualizações com inserção condicional são transacionais; um bloqueio por tabela serializa essas operações para evitar duplicação e disputa por recibos. Esse bloqueio pode precisar ser refinado se o volume de gravações crescer.

Esta migração prepara uma instalação independente. A aplicação ainda não oferece isolamento de múltiplos professores/organizações dentro de um mesmo projeto Supabase. As telas, integrações comerciais e conteúdos herdados da Plasma ainda precisam de adaptação ao novo produto.

Tokens de recuperação continuam sujeitos à validade verificada nas APIs. PostgreSQL não faz a remoção automática pelo índice TTL que existia no MongoDB; registros expirados podem ser removidos por uma rotina de retenção posterior.

Referências oficiais: [conexão PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres), [proteção da Data API](https://supabase.com/docs/guides/api/securing-your-api).

## Atualização de pagamentos

Antes do deploy, aplique a migration `supabase/migrations/202611150001_payment_idempotency.sql` após a inicial. Ela adiciona a tabela privada de eventos (19 tabelas no total). Consulte [preparação para produção](PRODUCAO.md) para a ordem de publicação e os limites atuais.
