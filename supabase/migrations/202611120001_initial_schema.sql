-- PostgreSQL / Supabase. Server-only data; existing application authentication is retained.
BEGIN;
CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC, anon, authenticated;

CREATE TABLE app_private."users" (
  "nome" text NOT NULL,
  "email" text NOT NULL,
  "senha" text DEFAULT NULL,
  "plano" text DEFAULT 'free' CHECK ("plano" IN ('free', 'premium')),
  "plan" text DEFAULT 'free' CHECK ("plan" IN ('free', 'mensal', 'anual')),
  "planActive" boolean DEFAULT 'false',
  "planExpiresAt" timestamptz DEFAULT NULL,
  "progresso_total" double precision DEFAULT '0',
  "provider" text DEFAULT 'local' CHECK ("provider" IN ('local', 'google', 'apple')),
  "providerId" text DEFAULT NULL,
  "avatar" text DEFAULT NULL,
  "asaasCustomerId" text DEFAULT NULL,
  "cpf" text DEFAULT NULL,
  "assinaturaStatus" text DEFAULT NULL CHECK ("assinaturaStatus" IN ('ativa', 'cancelada', 'expirada')),
  "assinaturaExpira" timestamptz DEFAULT NULL,
  "dataCompra" timestamptz DEFAULT NULL,
  "streakAtual" double precision DEFAULT '0',
  "streakMaximo" double precision DEFAULT '0',
  "ultimaAtividade" timestamptz DEFAULT NULL,
  "ultimoAcesso" timestamptz DEFAULT NULL,
  "emailBoasVindasEnviado" boolean DEFAULT 'false',
  "emailInatividadeEnviado" boolean DEFAULT 'false',
  "avisoVencimentoPara" timestamptz DEFAULT NULL,
  "emailNotifications" boolean DEFAULT 'true',
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("email")
);
ALTER TABLE app_private."users" ENABLE ROW LEVEL SECURITY;

CREATE TABLE app_private."conteudos" (
  "nome" text NOT NULL,
  "categoria" text NOT NULL,
  "tipoAcesso" text DEFAULT 'premium' CHECK ("tipoAcesso" IN ('free', 'premium')),
  "moduloVolume" double precision DEFAULT NULL,
  "moduloPaiId" text DEFAULT NULL,
  "ordem" double precision DEFAULT NULL,
  "descricao" text DEFAULT '',
  "icone" text DEFAULT '📚',
  "totalAulas" double precision DEFAULT '0',
  "aulasGratuitas" double precision DEFAULT '2',
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."conteudos" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."conteudos" ("moduloPaiId");

CREATE TABLE app_private."aulas" (
  "titulo" text NOT NULL,
  "descricao" text DEFAULT '',
  "video_url" text DEFAULT '',
  "duracao" text DEFAULT '0:00',
  "conteudo_id" text NOT NULL,
  "ordem" double precision NOT NULL,
  "ordemGlobal" double precision DEFAULT NULL,
  "tipo" text DEFAULT 'premium' CHECK ("tipo" IN ('free', 'premium')),
  "materialPdf" text DEFAULT '',
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."aulas" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."aulas" ("conteudo_id");

CREATE TABLE app_private."progressos" (
  "user_id" text NOT NULL,
  "aula_id" text NOT NULL,
  "concluido" boolean DEFAULT 'false',
  "data_conclusao" timestamptz,
  "ultimo_acesso" timestamptz,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("user_id", "aula_id")
);
ALTER TABLE app_private."progressos" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."progressos" ("user_id");

CREATE TABLE app_private."assinaturas" (
  "user_id" text NOT NULL,
  "plano" text NOT NULL CHECK ("plano" IN ('mensal', 'anual')),
  "status" text DEFAULT 'ativa' CHECK ("status" IN ('ativa', 'cancelada', 'expirada')),
  "gateway" text NOT NULL CHECK ("gateway" IN ('asaas')),
  "gatewaySubscriptionId" text,
  "valor" double precision NOT NULL,
  "inicio" timestamptz DEFAULT now(),
  "expira" timestamptz NOT NULL,
  "canceladaEm" timestamptz DEFAULT NULL,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("gatewaySubscriptionId")
);
ALTER TABLE app_private."assinaturas" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."assinaturas" ("user_id");

CREATE TABLE app_private."payments" (
  "user_id" text NOT NULL,
  "gateway" text DEFAULT 'asaas' CHECK ("gateway" IN ('asaas')),
  "paymentId" text NOT NULL,
  "subscriptionId" text,
  "amount" double precision NOT NULL,
  "status" text NOT NULL,
  "billingType" text,
  "dueDate" timestamptz,
  "paymentDate" timestamptz,
  "reciboEnviadoEm" timestamptz DEFAULT NULL,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("paymentId")
);
ALTER TABLE app_private."payments" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."payments" ("user_id");

CREATE TABLE app_private."feedbacks" (
  "user_id" text NOT NULL,
  "rating" double precision NOT NULL CHECK ("rating" >= 1) CHECK ("rating" <= 5),
  "likes_platform" text NOT NULL CHECK ("likes_platform" IN ('Sim', 'Mais ou menos', 'Não')),
  "progress_feeling" text NOT NULL CHECK ("progress_feeling" IN ('Estou evoluindo bem', 'Estou evoluindo aos poucos', 'Estou com dificuldade', 'Ainda não comecei')),
  "comment" text DEFAULT '',
  "suggestion" text DEFAULT '',
  "requested_content" text DEFAULT '',
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("user_id")
);
ALTER TABLE app_private."feedbacks" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."feedbacks" ("user_id");

CREATE TABLE app_private."exercicios" (
  "titulo" text NOT NULL,
  "conteudo_id" text NOT NULL,
  "dificuldade" text DEFAULT NULL CHECK ("dificuldade" IN ('Fácil', 'Médio', 'Difícil')),
  "tipoAcesso" text DEFAULT 'premium' CHECK ("tipoAcesso" IN ('free', 'premium')),
  "questoes" jsonb DEFAULT '[]'::jsonb,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."exercicios" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."exercicios" ("conteudo_id");

CREATE TABLE app_private."exerciciorespostas" (
  "user_id" text NOT NULL,
  "exercicio_id" text NOT NULL,
  "questaoIndex" double precision NOT NULL,
  "alternativaMarcada" text NOT NULL,
  "correta" boolean NOT NULL,
  "erros" double precision DEFAULT '0',
  "acertosSeguidos" double precision DEFAULT '0',
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("user_id", "exercicio_id", "questaoIndex")
);
ALTER TABLE app_private."exerciciorespostas" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."exerciciorespostas" ("user_id");
CREATE INDEX ON app_private."exerciciorespostas" ("exercicio_id");

CREATE TABLE app_private."planoestudos" (
  "user_id" text NOT NULL,
  "vestibulares" jsonb DEFAULT '[]'::jsonb,
  "perfis" jsonb DEFAULT '[]'::jsonb,
  "dataProva" timestamptz NOT NULL,
  "horasSemana" double precision NOT NULL,
  "diasSemana" jsonb DEFAULT '[]'::jsonb,
  "inicio" timestamptz NOT NULL,
  "semanas" jsonb DEFAULT '[]'::jsonb,
  "foraDoPlano" jsonb DEFAULT '[]'::jsonb,
  "aulasNoPlano" double precision DEFAULT '0',
  "aulasTotal" double precision DEFAULT '0',
  "lembreteEnviadoEm" text DEFAULT NULL,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("user_id")
);
ALTER TABLE app_private."planoestudos" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."planoestudos" ("user_id");

CREATE TABLE app_private."adminstaffs" (
  "nome" text NOT NULL,
  "email" text NOT NULL,
  "cargo" text NOT NULL CHECK ("cargo" IN ('dono', 'financeiro', 'conteudo', 'suporte', 'leitura')),
  "senhaHash" text DEFAULT NULL,
  "ativo" boolean DEFAULT 'true',
  "sv" double precision DEFAULT '0',
  "totpSecret" text DEFAULT NULL,
  "totpPendente" text DEFAULT NULL,
  "totpAtivo" boolean DEFAULT 'false',
  "totpUltimoPasso" double precision DEFAULT '0',
  "tentativas" double precision DEFAULT '0',
  "bloqueadoAte" timestamptz DEFAULT NULL,
  "conviteHash" text DEFAULT NULL,
  "conviteExpira" timestamptz DEFAULT NULL,
  "ultimoLogin" timestamptz DEFAULT NULL,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("email")
);
ALTER TABLE app_private."adminstaffs" ENABLE ROW LEVEL SECURITY;

CREATE TABLE app_private."adminatividades" (
  "staffId" text DEFAULT NULL,
  "nome" text DEFAULT '',
  "cargo" text DEFAULT '',
  "acao" text NOT NULL,
  "detalhe" text DEFAULT '',
  "ip" text DEFAULT '',
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."adminatividades" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."adminatividades" ("staffId");

CREATE TABLE app_private."passwordresettokens" (
  "userId" text NOT NULL,
  "tokenHash" text NOT NULL,
  "type" text DEFAULT 'forgot_password' CHECK ("type" IN ('forgot_password', 'change_password')),
  "used" boolean DEFAULT 'false',
  "expiresAt" timestamptz NOT NULL,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."passwordresettokens" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."passwordresettokens" ("userId");

CREATE TABLE app_private."appnotifications" (
  "titulo" text NOT NULL,
  "mensagem" text NOT NULL,
  "tipo" text DEFAULT 'sistema' CHECK ("tipo" IN ('sistema', 'conteudo', 'boas_vindas', 'manutencao')),
  "link" text DEFAULT NULL,
  "targetUserId" text DEFAULT NULL,
  "criadoPor" text DEFAULT 'Sistema',
  "totalDestinatarios" double precision DEFAULT '0',
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."appnotifications" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."appnotifications" ("targetUserId");

CREATE TABLE app_private."notificationreads" (
  "userId" text NOT NULL,
  "notificationId" text NOT NULL,
  "readAt" timestamptz DEFAULT now(),
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("userId", "notificationId")
);
ALTER TABLE app_private."notificationreads" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."notificationreads" ("userId");
CREATE INDEX ON app_private."notificationreads" ("notificationId");

CREATE TABLE app_private."notificationdismisseds" (
  "userId" text NOT NULL,
  "notificationId" text NOT NULL,
  "dismissedAt" timestamptz DEFAULT now(),
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now(),
  UNIQUE ("userId", "notificationId")
);
ALTER TABLE app_private."notificationdismisseds" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."notificationdismisseds" ("userId");
CREATE INDEX ON app_private."notificationdismisseds" ("notificationId");

CREATE TABLE app_private."simulados" (
  "seedId" text DEFAULT NULL,
  "titulo" text NOT NULL,
  "descricao" text DEFAULT '',
  "tempoLimiteMinutos" double precision DEFAULT '50' NOT NULL,
  "tipoAcesso" text DEFAULT 'premium' CHECK ("tipoAcesso" IN ('free', 'premium')),
  "dificuldade" text DEFAULT 'Médio' CHECK ("dificuldade" IN ('Fácil', 'Médio', 'Difícil')),
  "tags" jsonb DEFAULT '[]'::jsonb,
  "questoes" jsonb DEFAULT '[]'::jsonb,
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."simulados" ENABLE ROW LEVEL SECURITY;

CREATE TABLE app_private."simuladotentativas" (
  "simulado_id" text NOT NULL,
  "user_id" text NOT NULL,
  "acertos" double precision DEFAULT '0' NOT NULL,
  "totalQuestoes" double precision NOT NULL,
  "percentual" double precision DEFAULT '0' NOT NULL,
  "tempoGastoSegundos" double precision DEFAULT '0' NOT NULL,
  "respostas" jsonb DEFAULT '[]'::jsonb,
  "concluidoEm" timestamptz DEFAULT now(),
  "_id" text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  "createdAt" timestamptz DEFAULT now(),
  "updatedAt" timestamptz DEFAULT now()
);
ALTER TABLE app_private."simuladotentativas" ENABLE ROW LEVEL SECURITY;
CREATE INDEX ON app_private."simuladotentativas" ("simulado_id");
CREATE INDEX ON app_private."simuladotentativas" ("user_id");

-- Relacionamentos mantêm integridade e removem dados dependentes ao excluir uma conta.
ALTER TABLE app_private."conteudos" ADD FOREIGN KEY ("moduloPaiId") REFERENCES app_private."conteudos" ("_id") ON DELETE SET NULL;
ALTER TABLE app_private."aulas" ADD FOREIGN KEY ("conteudo_id") REFERENCES app_private."conteudos" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."progressos" ADD FOREIGN KEY ("user_id") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."assinaturas" ADD FOREIGN KEY ("user_id") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."payments" ADD FOREIGN KEY ("user_id") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."feedbacks" ADD FOREIGN KEY ("user_id") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."exercicios" ADD FOREIGN KEY ("conteudo_id") REFERENCES app_private."conteudos" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."exerciciorespostas" ADD FOREIGN KEY ("user_id") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."exerciciorespostas" ADD FOREIGN KEY ("exercicio_id") REFERENCES app_private."exercicios" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."planoestudos" ADD FOREIGN KEY ("user_id") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."adminatividades" ADD FOREIGN KEY ("staffId") REFERENCES app_private."adminstaffs" ("_id") ON DELETE SET NULL;
ALTER TABLE app_private."passwordresettokens" ADD FOREIGN KEY ("userId") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."appnotifications" ADD FOREIGN KEY ("targetUserId") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."notificationreads" ADD FOREIGN KEY ("userId") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."notificationreads" ADD FOREIGN KEY ("notificationId") REFERENCES app_private."appnotifications" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."notificationdismisseds" ADD FOREIGN KEY ("userId") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."notificationdismisseds" ADD FOREIGN KEY ("notificationId") REFERENCES app_private."appnotifications" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."simuladotentativas" ADD FOREIGN KEY ("simulado_id") REFERENCES app_private."simulados" ("_id") ON DELETE CASCADE;
ALTER TABLE app_private."simuladotentativas" ADD FOREIGN KEY ("user_id") REFERENCES app_private."users" ("_id") ON DELETE CASCADE;
CREATE INDEX ON app_private.appnotifications ("createdAt" DESC);
CREATE INDEX ON app_private.adminatividades ("createdAt" DESC);
CREATE INDEX ON app_private.passwordresettokens ("expiresAt");

REVOKE ALL ON ALL TABLES IN SCHEMA app_private FROM PUBLIC, anon, authenticated;
COMMIT;
