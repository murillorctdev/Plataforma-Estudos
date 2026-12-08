-- Tema visual escolhido pelo aluno (caderno, lousa, madrugada, foco ou sistema).
-- NULL = nunca escolheu: o site usa o padrão (caderno) ou o que estiver no localStorage.
--
-- Segurança: o banco é Neon e a autenticação é JWT próprio, sem auth.uid(); o schema
-- app_private já é fechado para anon/authenticated e a tabela tem RLS ligada sem
-- política nenhuma. Só o servidor lê/grava, e a rota /api/user/theme filtra sempre
-- pelo _id do token. Uma política "auth.uid() = _id" não funcionaria aqui.
BEGIN;
ALTER TABLE app_private."users"
  ADD COLUMN IF NOT EXISTS "theme" text DEFAULT NULL;
ALTER TABLE app_private."users"
  DROP CONSTRAINT IF EXISTS users_theme_check;
ALTER TABLE app_private."users"
  ADD CONSTRAINT users_theme_check
  CHECK ("theme" IS NULL OR "theme" IN ('caderno', 'lousa', 'madrugada', 'foco', 'sistema'));
COMMIT;
