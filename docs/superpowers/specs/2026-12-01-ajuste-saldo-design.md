# Ajuste de saldo das contas correntes — design

Aprovado em 01/12/2026.

## Por quê
O saldo de uma conta (ex.: Carteira) deixa de bater com o dinheiro real (lançamento esquecido, mensagem perdida).
Hoje dá para corrigir editando o **saldo inicial**, mas isso obriga a calcular de cabeça "real − lançamentos".

## O que muda
- Na aba **Contas correntes**, o campo de saldo de cada conta passa a ser **"Saldo atual"**, para todos os usuários
  (admin ou não). Quem salva informa o saldo real de hoje; o sistema grava
  `saldo_inicial = informado − soma dos lançamentos da conta`, e o "Saldo atual" passa a mostrar o valor informado.
- Toda mudança efetiva de saldo grava uma linha na tabela nova `ajustes_saldo`
  (`conta_id`, `conta_corrente_id`, `em`, `saldo_antes`, `saldo_depois`, em centavos). Salvar só o nome não grava nada.
- Embaixo de cada conta, um `<details>` recolhido "Histórico de ajustes (N)" com os 10 mais recentes:
  data/hora, antes → depois, diferença.
- O saldo inicial continua sendo definido na criação da conta.

## Não objetivos
- O ajuste **não** aparece no extrato, no dashboard, nas pizzas nem no WhatsApp (não é lançamento).
- Sem "quem fez" (cada login tem as próprias contas), sem desfazer (basta ajustar de novo), sem ajuste de contas
  de outros clientes pelo /admin.

## Abordagens consideradas
- **Recalcular o saldo inicial + histórico separado (escolhida):** não polui extrato/dashboard; histórico dá rastreabilidade.
- Lançamento de "ajuste" com a diferença: rastreável, mas entra nos totais do mês como gasto/receita. Descartada pelo usuário.
- Só admin ajustar: descartada pelo usuário; todos ajustam e tudo fica no histórico.

## Restrições
- Valores em centavos (BIGINT), como `saldo_inicial`.
- Leitura do saldo atual e gravação na mesma transação, para o "antes" ser o saldo real do momento.
- Tela no Trade UI, com os componentes que a aba já usa; sem script inline (CSP).
