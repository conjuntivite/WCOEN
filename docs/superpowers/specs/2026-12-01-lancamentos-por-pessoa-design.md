# Lançamentos por pessoa — design (curto)

## Por quê
Uma família lança despesas no mesmo grupo e quer saber quanto cada um gastou. O relatório sai por comando no grupo e também no portal.

## Estado atual
Todo lançamento já grava `remetente` (o JID de quem mandou; `src/sessoes.ts:305`). Ninguém lê esse campo. Em grupos com endereçamento LID, o JID é um código (`…@lid`), não o telefone.

## Abordagens
- **A) Nome do WhatsApp (`pushName`) gravado com o lançamento** — escolhida. É a menor mudança, sem atrito para a família. O nome é o que cada um usa no WhatsApp, sem edição.
- B) Cadastro de membros editável no portal. Nomes limpos, porém exige uma tela nova. Evolução possível depois, sem perder dados.
- C) `/eu Nome` por comando. Descartada: quem esquece fica como "desconhecido".

## Design
- **Dado:** nova coluna `lancamentos.remetente_nome TEXT` (nula), preenchida com `m.pushName`. Na mensagem do próprio bot (`fromMe`), usa o nome da sessão. Lançamentos antigos ficam com nulo.
- **Agrupamento:** por `remetente` (o ID). O rótulo de cada pessoa é o `remetente_nome` mais recente não nulo daquele ID. Sem nenhum nome, mostra o número (a parte do JID antes do `@`, quando for telefone) ou "Sem nome (…últimos 4)".
- **Conta:** soma receitas e despesas. Ignora transferências e lançamentos desfeitos.
- **Repo:** um método `porPessoa(intervalo, contaCorrenteId?)` que devolve `{ remetente, nome, receitas, despesas }[]`, ordenado por despesas (decrescente). Implementado no Postgres e no repo de memória dos testes (contrato).
- **Comando no grupo:** `/quem` (sem atalho; já é curto e fácil de lembrar) com período `hoje | semanal | mensal | anual`. Sem período, vale o mês atual. Aceita `@apelido` da conta corrente, como o `/balancete`. Uso errado responde uma dica. Não responde em mensagem recuperada (como os outros relatórios). Entra na `/ajuda`.
  ```
  👥 Por pessoa — Dezembro/2026
  Ana: despesas R$ 1.230,00 · receitas R$ 0,00
  João: despesas R$ 540,00 · receitas R$ 3.000,00
  ```
- **Portal:** um bloco "Por pessoa" no `/dashboard` (uma tabela com nome, despesas e receitas), no mesmo mês e conta corrente que o dashboard já filtra (`?mes=`, `?cc=`). Segue o Trade UI.

## Fora do escopo
Filtrar o extrato por pessoa, renomear pessoas (abordagem B) e juntar dois IDs da mesma pessoa (ex.: troca de número).

## Para quem for construir
Formatação exata da mensagem e da tabela, seguindo `presentation.ts` e os componentes do Trade UI.
