# Mesma pessoa com dois IDs — design

Continuação de `2026-12-01-lancamentos-por-pessoa-design.md`, no mesmo PR (#32).

## Por quê

O `/quem` e o cartão "Por pessoa" agrupam pelo `remetente` (o JID gravado em cada lançamento). O WhatsApp está migrando os grupos do JID de telefone (`5511988887777@s.whatsapp.net`, "PN") para um código anônimo (`184523907751234@lid`, "LID"). Depois da migração, a mesma pessoa aparece com dois `remetente`s e o relatório a divide em duas linhas — os valores por pessoa ficam errados.

O dono pediu **0% de erro**: os valores mostrados precisam refletir a verdade.

## Estado atual

- `src/sessoes.ts:305` grava `remetente = m.key.participant` (ou, na mensagem do próprio número, `jidNormalizedUser(sock.user.id)`, que é PN). O ID alternativo `m.key.participantAlt` é descartado.
- O Baileys v7 preenche `participantAlt` com o "outro" JID do remetente quando o servidor o envia (`participant_pn` num grupo LID, `participant_lid` num grupo PN). Não vem sempre.
- O Baileys guarda a equivalência PN↔LID em `wa_auth` (`lid-mapping-*`), mas o WCOEN **apaga** `wa_auth` ao desconectar (`src/sessoes.ts:185`, `:415`). Não serve de fonte para relatório.
- O banco local de desenvolvimento está vazio; não se sabe se o grupo de produção já tem `@lid`.

## Objetivos

- Uma pessoa com um PN e um LID comprovadamente equivalentes aparece numa linha só no `/quem` e no dashboard, com a soma dos dois.
- **Invariante:** para qualquer intervalo e filtro de conta corrente, a soma de `receitas` (e de `despesas`) de todas as linhas de `porPessoa` é exatamente igual à do `balancete` no mesmo intervalo e filtro. Juntar nunca cria nem some valor.
- Os valores por pessoa não mudam por reconexão/desconexão do WhatsApp.

## Não-objetivos

- Juntar à mão (tela de membros). Decidido: **na dúvida, separado**.
- Consultar a rede / o `lidMapping` do Baileys para descobrir pares (abordagem B, descartada por ora).
- Juntar quem trocou de número.
- Reescrever `lancamentos`.

## Anti-objetivos (falha mesmo que "funcione")

- Somar o gasto de uma pessoa em outra (junção errada). Pior que dividir.
- Qualquer diferença entre a soma por pessoa e o balancete.
- Valores por pessoa que mudam sem novo lançamento, com duas exceções aceitas pelo dono: (a) chega um par novo que junta duas linhas — a correção funcionando; (b) chega um par em **conflito** que desfaz uma junção — inclusive em meses passados ("na dúvida, separado", decidido pelo dono). Em nenhum dos dois casos o total do período muda, só a divisão entre pessoas.

## Abordagens

- **A) Tabela própria de equivalências, resolvida na leitura** — escolhida. Grava o par PN↔LID quando a mensagem traz os dois (servidor do WhatsApp como fonte); `porPessoa` junta só pares inequívocos. Nada é reescrito; reverter o código desfaz tudo.
- B) A + `lidMapping` do Baileys quando falta `participantAlt`. Mais pares, mas chamada de rede no caminho de cada mensagem. Pode vir depois sem refazer A.
- Descartada: reescrever `remetente` antigo para LID (porta de mão única).
- Descartada: ler o `lidMapping` do Baileys na hora do relatório (apagado ao desconectar).

## Design

### Dado

Tabela nova, por cliente, que **não** é apagada ao desconectar:

```sql
CREATE TABLE IF NOT EXISTS remetentes_equivalentes (
  conta_id TEXT NOT NULL,
  pn TEXT NOT NULL,   -- 'NNN@s.whatsapp.net', sem sufixo de aparelho
  lid TEXT NOT NULL,  -- 'NNN@lid', sem sufixo de aparelho
  visto_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (conta_id, pn, lid)
);
```

`lancamentos` não muda.

### Captura

- `Mensagem` ganha `remetenteAlt?: string`.
- `sessoes`: mensagem de outra pessoa → `remetenteAlt = m.key.participantAlt`; mensagem do próprio número → `remetenteAlt = sock.user.lid` (quando existe). Ambos passam por `jidNormalizedUser`.
- `sessoes`, logo depois do filtro do grupo e antes de qualquer desvio (foto de nota, `ok`, texto vazio), chama o serviço da conta para registrar o par — assim toda mensagem do grupo conta, não só os comandos de texto. *(decisão do construtor: o `handle` só recebe textos)*. Regra: se `remetenteAlt` existe e o par (`remetente`, `remetenteAlt`) é exatamente um PN (`@s.whatsapp.net`) e um LID (`@lid`), em qualquer ordem, grava `(pn, lid)` com `ON CONFLICT DO NOTHING`. Qualquer outro formato (hosted, grupo, vazio, dois do mesmo tipo) é ignorado.
- Falha ao gravar o par é logada e **não** impede o processamento da mensagem.

### Junção (uma função pura, compartilhada)

Os dois repositórios (Postgres e memória) buscam os dados brutos e chamam a **mesma** função pura, para que a regra seja uma só e testada à exaustão.

Entradas:
- somas por `remetente` no intervalo/filtro (sem transferências nem desfeitos) — como hoje;
- o nome mais recente não nulo de cada `remetente` da conta, com sua ordem (`enviado_em`, depois inserção) — de **todos** os remetentes da conta, não só os do período;
- os pares `(pn, lid)` da conta.

Regra:
1. Um par é **inequívoco** se o PN tem exatamente um LID na tabela e esse LID tem exatamente um PN.
2. Antes de tudo, cada JID é comparado sem o sufixo de aparelho (`5511…:12@s.whatsapp.net` ≡ `5511…@s.whatsapp.net`): é o mesmo usuário. *(decisão do construtor: hoje o `participant` é gravado cru)*
3. A identidade de um `remetente` é o LID do seu par inequívoco, se houver; senão, ele mesmo. (Grupos têm no máximo 2 remetentes.)
4. Soma `receitas` e `despesas` por identidade.
5. Nome = o mais recente não nulo entre todos os remetentes da identidade (mesma ordem global: `enviado_em`, depois inserção).
6. `remetente` da linha de saída = o PN do grupo, quando houver; senão o LID. Assim uma pessoa juntada e sem nome continua aparecendo pelo telefone (`+55…`), como antes, e não como "Sem nome". *(decisão do construtor)*
7. Ordem: despesas desc, receitas desc, `remetente` de saída asc — como hoje.

Pares em conflito (um PN com dois LIDs, ou um LID com dois PNs) não juntam nada: cada remetente envolvido fica sozinho. A regra não olha o tempo: um conflito que aparece depois desfaz a junção também nos relatórios de períodos passados (decisão do dono).

### Consumidores

`/quem` e o cartão do dashboard não mudam: continuam chamando `porPessoa` e recebendo `LinhaPessoa[]`.

## Para quem for construir

- Nome da função pura e do arquivo; formato exato das entradas.
- Se a tabela fica em `src/repo.ts` (`criarRepo`) ou num módulo próprio.
- Como o teste do invariante é escrito (recomendo tabela de casos com conflitos + uma verificação de soma em todos eles).
