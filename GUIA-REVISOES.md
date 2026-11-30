# Guia de revisões com Claude Code (Lumora Web)

Abra o Claude Code na pasta deste projeto (`cd` até a pasta e depois `claude`) e peça em português, citando a skill ou o plugin pelo nome.

## Revisões com skills

- **Design e acessibilidade:** `Use a skill web-design-guidelines para revisar as páginas em src/app`
- **Performance React/Next.js:** `Use a skill vercel-react-best-practices para revisar o projeto e listar o que deixa o site lento, do mais grave ao menos grave`
- **Organização dos componentes:** `Use a skill vercel-composition-patterns para revisar os componentes em src/components`
- **Visual com cara de IA:** `/unslop na página inicial`

Ajuste as pastas (`src/app`, `src/components`) para a estrutura deste projeto.

## Plugins

- **Segurança:** o Security Guidance roda sozinho e avisa enquanto o Claude edita. Para uma revisão completa: `/security-review`
- **Supabase:** `Use o Supabase para revisar as políticas RLS de todas as tabelas e apontar as que estão abertas`
- **Playwright:** `Rode o site com npm run dev e use o Playwright para testar o formulário de contato e a versão mobile`
- **Context7:** `Use o Context7 para conferir se este código segue a versão atual do Next.js`
- **Deploy:** `Faça um deploy de preview na Vercel`

## Dicas

- Se você só disser "revise o design", o Claude costuma escolher a skill certa sozinho, mas citar o nome garante.
- Para ver o que está ativo: `/plugin` e `/skills` dentro do Claude Code.

## O que está instalado

- Plugins (marketplace oficial): security-guidance, supabase, playwright, context7
- Skills da Vercel: vercel-react-best-practices, web-design-guidelines, vercel-composition-patterns, deploy-to-vercel
- Skill de design: unslop
