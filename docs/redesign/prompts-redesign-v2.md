# Seu Cursinho · prompts do redesign (v2, a partir das telas aprovadas)

08/12/2026. Substitui a v1. A etapa 0 (fundação: fontes, 4 temas, tema por aluno, contraste) **já foi feita** no terminal.

## Como usar
1. Copie `telas-novas.html` para `C:\dev\Plataforma-Estudos\docs\redesign\telas-novas.html`. Ela é a referência visual de todas as telas. Cada tela tem uma âncora (ex.: `#home-aluno`) e os prompts citam essa âncora.
2. Trabalhe na branch `redesign/caderno-vivo`. Cole um prompt por vez e confira o resultado antes do próximo. Cada prompt termina com commit por assunto e push, sem merge na main.
3. O banco é **Neon** (Postgres, schema `app_private`), com JWT próprio. Não use Supabase nem RLS por `auth.uid()`. A segurança "só o próprio aluno" vem de rotas que pegam o id do token, nunca da requisição. As migrações vão em `supabase/migrations/` e são testadas primeiro num branch de banco do Neon.

## Regra comum (já vai embutida em cada prompt)
O bloco abaixo se repete no começo de todo prompt, para não depender de memória:

> Referência visual: docs/redesign/telas-novas.html (abra no plugin Playwright, nos 4 temas). Use só os tokens e utilitários da fundação (--paper/--sheet/--ink/--pen/--marker, cores de área, .marca-texto, .pauta, .num). Títulos em Bricolage Grotesque peso 500–600 (nada de 700+), texto em Instrument Sans, números em JetBrains Mono tabular. Rótulos em caixa normal, sem caixa alta espaçada, sem emoji, sem gradiente ou brilho, sem exclamação. Ícones de um só conjunto, 18px, traço 1.6. Marca-texto no máximo uma vez por tela. Mantenha rotas, dados e regras de negócio; troque só a interface, salvo quando o prompt pedir dado novo. Banco: Neon, id do aluno sempre do token.

---

## Prompt 1 · Componentes base

```
[REGRA COMUM, cole o bloco acima]

Crie em src/components/ui/ os componentes que aparecem em docs/redesign/telas-novas.html, seguindo a skill vercel-composition-patterns (componentes compostos, sem enxurrada de props booleanas):
Button (primário, secundário, fantasma, perigo; sm/md/lg; mínimo 40px de altura, 44px no celular; estado carregando), Card (+ Card.Header/Body/Footer, variante flat), Chip (com ponto de cor de área, estado ativo), Tag (neutra, ok, erro, aviso), ProgressBar (normal e marca-texto), ProgressRing (anel da meta com número mono no centro), Checklist/CheckItem (label com a linha inteira clicável, caixa à esquerda alinhada à 1ª linha, mínimo 24x24), OptionRow (alternativa de questão: letra mono, estados selecionada/certa/errada/riscada), StreakPill, XPPill, Sticker (adesivo com leve rotação e versão bloqueada tracejada), Callout (traço de marca-texto à esquerda), Kbd, Tabs, Modal (foco preso, Esc fecha), Toast, Skeleton, EmptyState, Table (cabeçalho discreto, linha selecionada).
Crie /dev/ui (só em desenvolvimento) com todos eles nos 4 temas. Troque os botões, cartões e badges antigos das telas pelos novos, sem mexer em layout ainda.
Rode a skill unslop nos componentes e a web-design-guidelines (contraste, foco visível, alvos de toque). Confira /dev/ui no Playwright em 1440px e 390px. Commit e push na branch.
```

## Prompt 2 · Casca do app (navegação)

```
[REGRA COMUM]

Implemente a casca da área do aluno conforme #home-aluno e #questao em docs/redesign/telas-novas.html:
- Desktop: barra lateral de 232px (logo, Início, Aulas, Questões, Simulados, Plano, Caderno de erros, Desempenho; seção "Sua conta" com Conquistas, Configurações, Ajuda; aluno no rodapé). Item ativo = fundo levemente diferente + traço de marca-texto de 4px na borda esquerda.
- Topo de 60px: busca global com atalho Ctrl K (aula, questão, assunto, usando a /api/search existente), ofensiva (StreakPill), XP (XPPill), sino de avisos.
- Celular (#home-aluno, versão 390px): topo simples com logo e ofensiva, barra inferior com Início, Aulas, Questões, Plano, Perfil, respeitando safe-area.
- Remova as duas faixas fixas do topo ("plano gratuito" e "Demonstração…"). O aviso de plano grátis passa a aparecer só no contexto (prompt 11).
- Modo prova (simulado em andamento) usa uma casca sem barra lateral (#simulado-prova).
Mantenha autenticação e rotas. Siga vercel-react-best-practices (layout como Server Component, só o menu e a busca como client). Teste navegação só por teclado e no Playwright em 1440, 768 e 390px. Commit e push.
```

## Prompt 3 · Site público

```
[REGRA COMUM]

Redesenhe as páginas públicas conforme docs/redesign/telas-novas.html: #home (/), #sobre (/sobre), #disc (catálogo), #disc-slug (/disciplinas/[slug]), #ajuda (/ajuda). Topo público: logo, Disciplinas, Como funciona, Professores, Planos, Ajuda, "Entrar" como link e "Começar grátis" como único botão.
Página inicial (segue a original: apresentação e depois disciplinas):
- Hero dividido: à esquerda o selo "ENEM 2027 · faltam N dias" (calcular a data), título com UMA palavra em .marca-texto, subtítulo, botão "Montar meu plano grátis" e link "Ver as disciplinas". À direita, o cartão "Hoje" renderizado com os componentes reais (ProgressRing + Checklist) com dados de exemplo, levemente inclinado, e um Sticker colado.
- "Escolha por onde começar" com as 5 áreas (ponto de cor + descrição). "Como funciona" em 3 colunas numeradas em mono, com traço em cima.
- Números de prova social só se vierem do banco; sem número inventado.
Professores com foto real (deixe espaço da foto se ainda não tiver). Disciplina: índice numerado de módulos, aulas grátis marcadas e a 1ª aula grátis em destaque à direita.
Passe a skill unslop, confira no Playwright desktop e celular e rode o Lighthouse (next/image, fontes sem layout shift). Commit e push.
```

## Prompt 4 · Entrar, criar conta e senha

```
[REGRA COMUM]

Redesenhe conforme #login, #cadastro e #esqueci em docs/redesign/telas-novas.html: /login, criação de conta, /esqueci-minha-senha e /redefinir-senha.
- Login dividido: formulário à esquerda (e-mail, senha com mostrar/ocultar, esqueci a senha, Entrar, Google, criar conta); à direita um trecho de caderno com .pauta, uma anotação de matemática com marca-texto e um Sticker. Nada do painel escuro com símbolos.
- Criar conta: nome, e-mail, senha com medidor de força. Objetivo e rotina vão para o onboarding (prompt 8).
- Recuperar senha: estado "enviado" na mesma tela, sem trocar de página.
Mensagens de erro específicas em português, autocomplete correto, labels ligados aos campos. Verifique com a web-design-guidelines e no Playwright. Commit e push.
```

## Prompt 5 · Home do aluno

```
[REGRA COMUM]

Redesenhe /area-do-aluno e /dashboard conforme #home-aluno em docs/redesign/telas-novas.html (desktop e 390px).
1. Título de contexto: data por extenso + "Seu dia de estudo" (sem "Olá, Ana!"). Botão "Continuar de onde parei".
2. Cartão "Hoje" (2/3 da largura): ProgressRing da meta diária (minutos do dia / meta), frase do que falta, e as tarefas do plano de hoje em Checklist com XP de cada uma. Marcar tarefa atualiza com estado otimista.
3. Coluna direita: "Revisão do dia" (quantas vencem hoje, botão Revisar agora) e "Continue de onde parou" (miniatura, barra e tempo em mono).
4. Linha de baixo em 3 colunas: acerto por área (barras neutras com ponto de cor), adesivos recentes + próximo nível, último aviso do admin.
Estado de aluno novo: sem plano, mostrar o convite para o onboarding (#onboard). Esqueleto de carregamento no formato final (#vazio).
Busque tudo no servidor com Promise.all e passe só o necessário para os componentes cliente (vercel-react-best-practices). Se faltar dado (ex.: meta diária, minutos estudados), crie a coluna/tabela em app_private com migração e uma rota que usa o id do token. Teste no Playwright nos 4 temas, logado com um aluno de teste. Commit e push.
```

## Prompt 6 · Aulas

```
[REGRA COMUM]

Redesenhe a área de aulas conforme #cursos, #modulo, #aula, #aula-fim e #mapa-materias em docs/redesign/telas-novas.html (CoursesPage, ModulosDaAreaPage, ModuleDetailPage, TelaDeAulasPage, ConteudoPage, MapaDeMateriasPage).
- Lista: cartões por disciplina com ponto de área, % em mono, barra e "Próxima: …" + Continuar. Filtros Todas / Em andamento / Não iniciadas.
- Módulo: sumário numerado, concluídas com check e texto apagado, a atual com fundo azul suave e título em marca-texto, bloqueadas com cadeado; progresso "4 de 9".
- Aula: vídeo grande com barra de progresso; abaixo título, "Concluir aula", abas Resumo | Anotações | Questões da aula | Materiais. Anotações em .pauta, salvas sozinhas por aluno e aula, com o minuto do vídeo clicável (tabela nova em app_private + rota com id do token). Coluna direita: capítulos com minuto, cartão "Fixe em 3 questões" e a próxima aula. No celular o vídeo fica no topo.
- Aula concluída (#aula-fim): modal com Sticker, +20 XP animando só o número, "Fazer as 3 questões" e "Ir para a próxima aula".
- Mapa de matérias: árvore expansível com % e barra por tópico e "dominado" nos subtópicos.
Atalhos: espaço, J/L, N para nova anotação. Respeite prefers-reduced-motion. unslop + web-design-guidelines + Playwright desktop e celular. Commit e push.
```

## Prompt 7 · Questões

```
[REGRA COMUM]

Redesenhe a prática conforme #exercicios, #questao e #sessao-fim em docs/redesign/telas-novas.html (ExercisesPage, QuestoesDaAreaPage, ExerciseModuleDetailPage, ExerciseResolutionPage, SessaoMistaPage, ExerciseCard).
- Escolher: 3 atalhos (Sessão rápida do plano, Refazer meus erros, Mista ENEM); "Montar uma lista" com área, assunto, dificuldade e prova, mostrando quantas questões existem e quantas o aluno já fez; % de acerto por assunto.
- Resolver: barra da sessão, cronômetro e "4 / 10" em mono, uma questão por tela. Enunciado com 62–70 caracteres por linha. Alternativas como OptionRow com a linha inteira clicável, teclas A–E, Enter confirma, botão direito risca. Antes de confirmar, nível de certeza (Chutei / Acho / Certeza). Depois de confirmar: certa em verde, marcada errada em vermelho, cartão com a explicação, "Por que as outras estão erradas", "Mandar para o caderno de erros", "Ver a aula" e "Próxima questão (Enter)". No celular, a certeza fica acima do Confirmar.
- Fim da sessão: acertos grandes em mono, tempo médio, XP, faixa de acertos e erros questão a questão, assuntos para treinar (Ver aula / Treinar 5), adesivo novo se houver e barra do nível.
Guarde a certeza junto com a resposta (coluna nova + migração) para a revisão espaçada. XP calculado só no servidor. Teste o fluxo completo só por teclado e no celular. Commit e push.
```

## Prompt 8 · Plano de estudo e onboarding

```
[REGRA COMUM]

Redesenhe o plano conforme #onboard, #plano e #plano-rev em docs/redesign/telas-novas.html (PlanoOnboarding, PlanoEstudo, RitmoDoPlano; rotas /plano, /cursos/plano, /cursos/plano/novo, /cursos/plano/revisao).
- Onboarding em 4 passos, um por tela: prova e data, tempo por dia, dias da semana, áreas fortes e fracas (ou diagnóstico de 10 questões). Barra de passos, Voltar e Continuar, opções como linhas inteiras clicáveis.
- Semana: 7 colunas, hoje com borda azul, tarefas com ponto de área e minutos em mono, feitas riscadas, domingo de folga. Trocar para visão Lista. "ENEM 2027 · faltam N dias · 1h por dia". Arrastar tarefa entre dias, com alternativa por menu e teclado.
- Atraso: em vez de vermelho, um Callout "2 tarefas de ontem ficaram para trás" com "Redistribuir na semana".
- Celular: faixa de dias no topo e checklist do dia.
- Ritmo: barras planejado x feito das últimas 4 semanas e sugestões de ajuste aplicáveis.
Estado otimista ao marcar ou mover (vercel-react-best-practices). Playwright desktop e celular. Commit e push.
```

## Prompt 9 · Caderno de erros e desempenho

```
[REGRA COMUM]

Redesenhe conforme #caderno e #desempenho em docs/redesign/telas-novas.html (CadernoDeErrosPage, sessão do caderno, MapaDeDesempenhoPage).
- Caderno: título e explicação da regra (sai depois de 2 acertos seguidos), "Refazer N erros", 4 números (A revisar, Vencem hoje, Revisados, Dominados), filtros por área e cartões em .pauta com origem, enunciado curto, "Você: C" e "Certa: B", a anotação do aluno ("por que errei", editável) num Callout e o status.
- Desempenho: um gráfico principal (acerto por semana, linha azul com a média do plano tracejada e a variação "+9 pts vs 4 semanas atrás"), o ponto mais fraco ao lado com Ver aula / Treinar 10, e o mapa de assuntos x semanas com legenda em texto.
Use a skill dataviz para os gráficos. A cor nunca pode ser a única informação. Commit e push.
```

## Prompt 10 · Simulados

```
[REGRA COMUM]

Redesenhe conforme #simulados, #simulado-prova e #simulado-res em docs/redesign/telas-novas.html (SimuladosPage, simulado personalizado, SimuladoResolutionPage).
- Lista: simulados com conteúdo, questões e tempo em mono, Começar ou data de liberação; à direita a evolução das notas.
- Prova: casca sem barra lateral, sem XP nem ofensiva. Topo com nome, "Salvo agora", cronômetro, Pausar e Entregar. Questão com 5 alternativas, "Marcar para revisar", Anterior e Próxima. Cartão-resposta lateral em grade (respondida, marcada, atual) com contagem; no celular vira gaveta. Salve a cada clique e aguente recarregar a página.
- Resultado: nota estimada grande e variação, acertos por área, tempo por questão em barras (a mais demorada em destaque), assuntos para recuperar e "Criar plano de recuperação", que manda os assuntos para o plano.
Teste recarregar no meio da prova e o cartão-resposta no celular. Commit e push.
```

## Prompt 11 · Gamificação, conquistas e limite do plano grátis

```
[REGRA COMUM]

Implemente conforme #conquistas e #upgrade em docs/redesign/telas-novas.html.
- Banco (Neon, app_private, migrações testadas num branch do Neon): xp_events, achievements, user_achievements, congelamento semanal da ofensiva (usar streakAtual/streakMaximo que já existem). Todo cálculo no servidor, com o id do token.
- XP: aula 20, questão certa 5 (10 se "Certeza" e certa), revisão do dia 30, simulado 100. Níveis: Calouro, Vestibulando, Focado, Aprovado, Veterano.
- Tela de conquistas (rota nova no perfil): nível com barra, ofensiva com recorde e congelamento, calendário do mês, ranking da turma desligado por padrão (aluno escolhe participar com apelido) e caderno de adesivos com 15 adesivos, os bloqueados tracejados. Proponha a lista dos 15.
- Celebração curta (<600ms) só ao subir de nível ou ganhar adesivo; nada no tema Foco nem com reduzir animações.
- UpgradeModal: aparece só ao bater num limite e diz o motivo ("Você fez as 20 questões de hoje"), o que libera ali e "Volto amanhã".
Rode /security-review no final (pontuação e banco). Commit e push.
```

## Prompt 12 · Planos e checkout

```
[REGRA COMUM]

Redesenhe conforme #planos e #checkout em docs/redesign/telas-novas.html (PlansPage, /planos, /checkout, PainelPagamento).
- Planos: alternador Mensal / Anual com a economia em reais; 3 cartões (Grátis, Completo em destaque com borda azul, Com correção) com preço em mono, frase do total anual e lista com check; "Comparar tudo" recolhível. Preços sempre de src/lib/precos.ts; nada de "Valores a definir" nem selo inventado.
- Checkout em 2 colunas: CPF, abas Pix / Cartão, QR Pix com copiar código e tempo para expirar; à direita o resumo e o botão "Pagar · R$ X". Garantia de reembolso como texto pequeno.
Não mude a integração com o Asaas, só a interface. Playwright desktop e celular e /security-review. Commit e push.
```

## Prompt 13 · Configurações

```
[REGRA COMUM]

Redesenhe /configuracoes (SettingsPage) conforme #config em docs/redesign/telas-novas.html: menu lateral (Perfil, Aparência, Metas e avisos, Privacidade, Assinatura, Segurança). Em Aparência: cartões com prévia em miniatura dos 4 temas (usando o ThemeProvider e a /api/user/theme da fundação), "Seguir o tema do sistema", tamanho do texto em 3 níveis e "Reduzir animações". Mantenha excluir conta, exportar dados e e-mails. web-design-guidelines nos formulários e Playwright. Commit e push.
```

## Prompt 14 · Admin

```
[REGRA COMUM]

Redesenhe o admin (src/app/admin e AdminShell) conforme #adm-home até #adm-outros em docs/redesign/telas-novas.html. É mais denso e neutro, sem XP nem adesivos; mesma barra lateral com selo "Admin" e "Ver como aluno" no topo.
- Visão geral: título com o mês, períodos 7/30/90 dias, 4 números com a comparação do mês anterior, um gráfico principal (ativos por dia) e "Em risco" (7+ dias sem estudar) com "Mandar lembrete".
- Alunos: busca, chips (Todos, Completo, Grátis, Em risco), tabela com plano, ofensiva, acerto e último acesso, exportar CSV. Ficha do aluno com 4 números, acerto por área, atividade, Enviar aviso e Estender acesso.
- Aulas: módulos à esquerda, tabela de aulas com duração, acesso e status. Questões: formulário + prévia ao vivo como o aluno vê, explicação por alternativa errada obrigatória.
- Simulados, Avisos (público + prévia do cartão na home, publicar ou agendar), Financeiro (valores em mono, status pago, aguardando Pix e cancelado), Equipe, Avaliações, Atividade, Segurança e Convite no mesmo padrão de tabela.
Use a skill dataviz nos gráficos. Confira as permissões de admin nas rotas (adminPermissoes) e rode /security-review. Commit e push.
```

## Prompt 15 · Faxina final

```
Etapa final do redesign "Caderno vivo" do Seu Cursinho (branch redesign/caderno-vivo):
1. Remova os apelidos legados (--accent, --bg, --surface, --red, --green, --blue etc.) e o CSS morto. Busque #C9A227, #A8791A, #10121A, Syne, Space Grotesk, IBM Plex Mono e DM Sans: precisa dar zero.
2. Passe os e-mails (src/lib/emails) para a nova identidade (fundo claro, azul --pen, fontes com fallback seguro para e-mail).
3. Rode a skill unslop em todas as telas e corrija o que ela apontar. Rode a web-design-guidelines (contraste AA nos 4 temas, foco visível, alvos de toque) e a vercel-react-best-practices (bundle, imagens, waterfalls).
4. No Playwright, percorra as 40 telas de docs/redesign/telas-novas.html comparando com a implementação, em 1440px e 390px, nos 4 temas, logado com um aluno de teste e com um admin de teste. Salve as pranchas em docs/redesign/prints/.
5. Compare um print do Odisley Matemática com o do Seu Cursinho e confirme que não se parecem.
6. Rode os testes (npm run test:site e test:database). Commit por assunto e push. Use a deploy-to-vercel para gerar um preview e me mande o link. Não faça merge na main.
```
