# Preparação para produção

## Banco e publicação

Antes de publicar a versão com deduplicação dos pagamentos, aplique uma vez
`supabase/migrations/202611150001_payment_idempotency.sql` no banco existente.
Em uma instalação nova, execute primeiro a migration inicial e depois esta.
A migration acrescenta o vencimento concedido por pagamento e uma tabela privada
de eventos processados. Os períodos existentes são preservados no preenchimento inicial.
Faça backup antes da atualização e valide primeiro em um ambiente separado.

O webhook só confirma processamento depois de gravar o evento e as alterações de
acesso na mesma transação. Repetições de CONFIRMED/RECEIVED não concedem um novo
período. Se o cliente ou a assinatura ainda não estiverem cadastrados, retorna erro
para permitir nova tentativa. Cancelamento recebe `subscription.id`, mantendo o
acesso pago. Estorno de um pagamento antigo não remove um período posterior.

Referência: [idempotência do Asaas](https://docs.asaas.com/docs/como-implementar-idempotencia-em-webhooks).

## Homologação das integrações

- Copie `.env.example` para `.env.local` e configure os valores no ambiente de hospedagem.
- Mantenha `ASAAS_ENV=sandbox` durante a homologação. O modo demonstração em
  `src/config/site.ts` continua ativo; só desative para testar checkout em ambiente
  separado, com credenciais de sandbox, antes de liberar cobranças reais.
- Configure o webhook com um token exclusivo e os eventos PAYMENT_CONFIRMED,
  PAYMENT_RECEIVED, PAYMENT_OVERDUE, PAYMENT_REFUNDED,
  PAYMENT_CHARGEBACK_REQUESTED e SUBSCRIPTION_DELETED.
- Valide pagamento, repetição do mesmo evento, confirmação seguida de recebimento,
  estorno, cancelamento e renovação. Não use pagamentos reais para esse teste.
- Configure remetente verificado no `RESEND_FROM_EMAIL` e teste recuperação de senha
  e recibos. Configure as origens do Google OAuth para o domínio de cada ambiente.

## Verificações e limites

O workflow `.github/workflows/ci.yml` instala dependências, testa APIs e banco,
gera o build e verifica os tipos. Usa apenas segredo fictício e banco local PGlite.
Ele não comprova que as integrações remotas estejam configuradas.

Ainda precisam de implementação: reconciliação de reversão de chargeback,
fila persistente para entrega de recibos (a entrega de e-mail não participa da
transação), limite de tentativas compartilhado entre instâncias e monitoramento
operacional. O primeiro processamento mantém a política atual de conceder 31 ou
365 dias; mudar para períodos contratuais do gateway exige uma regra específica.
Antes da abertura ao público, testar restauração de backup e a jornada no celular.
