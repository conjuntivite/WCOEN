# Mesma pessoa com dois IDs — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/quem` e o cartão "Por pessoa" mostram numa linha só quem aparece com JID de telefone (PN) e código anônimo (LID), sem nunca alterar o total do período.

**Architecture:** uma função pura (`src/pessoas.ts`) faz toda a junção; os dois repositórios buscam dados brutos (somas por remetente, nome mais recente por remetente, pares PN↔LID) e chamam essa função. Os pares vêm de uma tabela própria `remetentes_equivalentes`, preenchida pelas sessões a cada mensagem do grupo que traga os dois IDs.

**Tech Stack:** TypeScript, Node, `pg`, Baileys v7, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-mesma-pessoa-dois-ids-design.md` (continua `2026-12-01-lancamentos-por-pessoa-design.md`)

## Global Constraints

- `lancamentos` **não** muda (nem schema, nem linhas).
- **Invariante:** para qualquer intervalo/filtro, `Σ porPessoa.receitas == Σ balancete.receitas` e idem despesas.
- Par inequívoco = PN com exatamente 1 LID **e** esse LID com exatamente 1 PN. Conflito → ninguém envolvido junta, inclusive em períodos passados.
- JIDs comparados sem sufixo de aparelho (`jidNormalizedUser`).
- `remetente` de saída = PN do grupo quando houver, senão o LID / o próprio JID normalizado.
- Nome = o mais recente não nulo entre todos os remetentes do grupo, de qualquer período (ordem `enviado_em`, depois inserção).
- Ordem de saída: despesas desc, receitas desc, `remetente` asc (comparação por code unit, `COLLATE "C"`-equivalente).
- Falha ao gravar um par nunca impede o processamento da mensagem.
- `remetentes_equivalentes` não é apagada ao desconectar o WhatsApp.

## Review Focus

1. `remetente` histórico gravado com sufixo de aparelho (`5511…:12@s.whatsapp.net`) → mesma pessoa que o sem sufixo (teste na Task 1).
2. Conflito que chega depois desfaz a junção também em mês passado, e o total do mês não muda (teste nas Tasks 1 e 2).
3. Banco fora ao gravar o par → a mensagem segue e o lançamento é gravado (teste na Task 3).
4. Par com dois IDs do mesmo tipo, `@hosted`/`@hosted.lid`, grupo ou vazio → ignorado (teste na Task 1).
5. Pares de uma conta nunca juntam remetentes de outra conta (teste na Task 2).

---

### Task 1: função pura de junção

**Files:**
- Create: `src/pessoas.ts`
- Test: `tests/pessoas.test.ts`

**Interfaces:**
- Consumes: `LinhaPessoa` de `src/types.ts`
- Produces (em `src/pessoas.ts`):
  - `export type SomaRemetente = { remetente: string; receitas: number; despesas: number }`
  - `export type NomeRemetente = { remetente: string; nome: string; em: Date; seq: number }` — o nome mais recente não nulo daquele remetente; `seq` = ordem de inserção (id no Postgres)
  - `export type ParPnLid = { pn: string; lid: string }`
  - `export function parDe(a: string, b: string | undefined): ParPnLid | null` — normaliza os dois com `jidNormalizedUser`; devolve o par só se um for `@s.whatsapp.net` e o outro `@lid` (qualquer ordem); senão `null`
  - `export function juntarPessoas(somas: SomaRemetente[], nomes: NomeRemetente[], pares: ParPnLid[]): LinhaPessoa[]`

- [ ] **Step 1: testes que falham** (`tests/pessoas.test.ts`). Todo caso de `juntarPessoas` também passa por um `expectSomaPreservada(somas, saida)` (Σ receitas e Σ despesas iguais):
  - `parDe`: `('5511@s.whatsapp.net', '99@lid')` e a ordem inversa → `{ pn: '5511@s.whatsapp.net', lid: '99@lid' }`; `('5511:3@s.whatsapp.net', '99:3@lid')` → sem sufixo; `undefined`, `''`, dois PN, dois LID, `'x@hosted'`, `'x@hosted.lid'`, `'g@g.us'` → `null`.
  - sem pares: igual ao agrupamento atual (uma linha por remetente, ordem despesas↓, receitas↓, remetente↑).
  - par inequívoco: PN 280 + LID 30 → uma linha `{ remetente: PN, despesas: 310 }`.
  - só o LID tem nome ('Ana', fora do período) e só o PN tem lançamento no período → linha com `nome: 'Ana'`.
  - nomes nos dois: vence o de `em` mais recente; empate de `em` → maior `seq`.
  - grupo juntado sem nome → `remetente` é o PN (para o rótulo `+55…`).
  - LID sem PN conhecido → `remetente` é o LID.
  - conflito PN→{L1, L2}: PN, L1, L2 em três linhas separadas.
  - conflito LID→{P1, P2}: três linhas separadas.
  - sufixo de aparelho: `5511:12@s.whatsapp.net` e `5511@s.whatsapp.net` somam numa linha `5511@s.whatsapp.net`; idem com par.
  - lista vazia → `[]`.
- [ ] **Step 2:** `npx vitest run tests/pessoas.test.ts` → FAIL (módulo inexistente).
- [ ] **Step 3: implementar** em `src/pessoas.ts`: normaliza tudo com `jidNormalizedUser`; conta LIDs por PN e PNs por LID; mapeia PN inequívoco → LID; agrupa por identidade (LID do par, senão o próprio JID normalizado); soma; nome pelo maior `(em, seq)`; `remetente` de saída = o PN do grupo se houver; ordena.
- [ ] **Step 4:** `npx vitest run tests/pessoas.test.ts` → PASS; `npm run typecheck` limpo.
- [ ] **Step 5:** commit `feat(pessoas): junção pura de PN e LID da mesma pessoa`.

### Task 2: tabela de pares e `porPessoa` pela função pura

**Files:**
- Modify: `src/types.ts` (`Repo`), `src/repo.ts`, `tests/memoryRepo.ts`, stub `quebrado` em `tests/service.test.ts`
- Test: `tests/repo.contract.ts`

**Interfaces:**
- Consumes: `juntarPessoas`, `ParPnLid` (Task 1)
- Produces: `Repo.registrarPar(par: ParPnLid): Promise<void>` (idempotente; mesmo par duas vezes = uma linha)

- [ ] **Step 1: testes de contrato que falham:**
  - `porPessoa junta PN e LID com par registrado`: PN despesa 28000 (sem nome), LID despesa 3000 (`remetenteNome: 'Ana'`), `registrarPar` → `[{ remetente: PN, nome: 'Ana', receitas: 0, despesas: 31000 }]`.
  - `registrarPar repetido não duplica` e `conflito registrado depois desfaz a junção`: após o caso acima, `registrarPar({ pn: PN, lid: L2 })` → PN e LID voltam separados; a soma continua 31000.
  - `invariante: a soma por pessoa é igual ao balancete`: um conjunto com par inequívoco, conflito, transferência, desfeito e duas contas correntes; para `SETEMBRO` com e sem filtro `cc1`, `Σ porPessoa` == `Σ balancete` (receitas e despesas).
  - no teste `criarPar` (Postgres): par registrado na conta `a` não junta nada na conta `b`.
  - os testes de `porPessoa` já existentes continuam passando sem mudança.
- [ ] **Step 2:** `npx vitest run tests/memoryRepo.test.ts tests/pgRepo.test.ts` → FAIL.
- [ ] **Step 3: implementar.** `criarRepo` cria `remetentes_equivalentes` exatamente como no spec. `registrarPar` faz `INSERT … ON CONFLICT DO NOTHING`. `porPessoa` (Postgres) roda três consultas da conta: as somas por remetente atuais (sem o LATERAL), os nomes (`DISTINCT ON (remetente) … WHERE remetente_nome IS NOT NULL ORDER BY remetente, enviado_em DESC, id DESC`, sem filtro de período nem de desfeito) e os pares; depois devolve `juntarPessoas(...)`. A ordenação final fica só na função pura. Memória: `registrarPar` num `Set` de `pn|lid`; `porPessoa` monta as mesmas três entradas (seq = ordem de inserção) e chama `juntarPessoas`.
- [ ] **Step 4:** `npx vitest run` → PASS (com Postgres); `npm run typecheck` limpo.
- [ ] **Step 5:** commit `feat(repo): pares PN↔LID e porPessoa pela junção pura`.

### Task 3: capturar o par em toda mensagem do grupo

**Files:**
- Modify: `src/service.ts`, `src/sessoes.ts` (`SocketMin.user`, `ServicoDaConta`, `tratar`)
- Test: `tests/service.test.ts`, `tests/sessoes.test.ts`

**Interfaces:**
- Consumes: `parDe` (Task 1), `Repo.registrarPar` (Task 2)
- Produces:
  - `Service.registrarRemetente(remetente: string, alternativo: string | undefined): Promise<void>` — `parDe`; se par, `repo.registrarPar`; qualquer erro é logado com `console.error` e engolido
  - `ServicoDaConta` ganha `registrarRemetente(remetente: string, alternativo: string | undefined): Promise<void>`
  - `SocketMin.user?: { id: string; name?: string; lid?: string }`

- [ ] **Step 1: testes que falham:**
  - service: `registrarRemetente` com PN + LID faz `porPessoa` juntar; com par inválido não grava nada; com `repo.registrarPar` rejeitando, resolve sem lançar e loga.
  - sessoes: o fake de `criarService` ganha `registrarRemetente: vi.fn(async () => {})`. Mensagem de texto com `participant: '5511@s.whatsapp.net', participantAlt: '99@lid'` → `registrarRemetente('5511@s.whatsapp.net', '99@lid')` **antes** do `handle`; foto de nota (`imageMessage`) e `ok` solto também chamam; `fromMe` com `sock.user = { id: '5511999999999:1@s.whatsapp.net', lid: '77:1@lid' }` → `registrarRemetente('5511999999999@s.whatsapp.net', '77@lid')`; mensagem de outro grupo **não** chama; `registrarRemetente` rejeitando ainda chama o `handle`.
- [ ] **Step 2:** `npx vitest run tests/service.test.ts tests/sessoes.test.ts` → FAIL.
- [ ] **Step 3: implementar.** Em `tratar`, logo após o filtro `if (!id || !s.grupoId || …) return`, calcular `remetente` (já existente, movido para cima) e `alternativo = m.key.fromMe ? s.sock?.user?.lid : m.key.participantAlt`, e `await s.service.registrarRemetente(remetente, alternativo ? jidNormalizedUser(alternativo) : undefined).catch(() => {})`. A linha do `remetente` sai de onde está e é reaproveitada no `handle`.
- [ ] **Step 4:** `npx vitest run` → PASS; `npm run typecheck` limpo.
- [ ] **Step 5:** commit `feat(whatsapp): guarda o par telefone↔código de quem envia no grupo`.
