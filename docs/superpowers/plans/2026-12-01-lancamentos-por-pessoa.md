# Lançamentos por pessoa — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** gravar o nome do WhatsApp de quem lançou e mostrar receitas/despesas por pessoa no comando `/quem` e no dashboard.

**Architecture:** coluna nova `remetente_nome` em `lancamentos`; método `porPessoa` no `Repo` (Postgres e memória, sob o mesmo contrato); o `Service` responde `/quem`; o `/dashboard` ganha um cartão "Por pessoa". O agrupamento usa o `remetente` (JID) que já é gravado.

**Tech Stack:** TypeScript, Node, `pg`, Baileys v7, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-lancamentos-por-pessoa-design.md`

## Global Constraints

- Comando: `/quem`, **sem atalho**. Períodos: `hoje | semanal | mensal | anual`; sem período = mês atual. Aceita um `@apelido` de conta corrente.
- Soma só `receita` e `despesa`; transferências e desfeitos ficam fora.
- Nome exibido = `remetente_nome` mais recente (por `enviado_em`, depois inserção) **não nulo** entre **todos** os lançamentos daquele `remetente` na conta do cliente — inclusive fora do período e desfeitos.
- Sem nome: JID `NNN@s.whatsapp.net` → `+NNN`; qualquer outro (ex.: `…@lid`) → `Sem nome (…XXXX)`, com os 4 últimos caracteres da parte antes do `@`.
- Ordem: despesas desc, depois receitas desc, depois `remetente` asc.
- Mensagens em pt-BR, no estilo de `src/presentation.ts`; telas no Trade UI (componentes que `paginas.ts` já usa).
- Migração só aditiva (`ADD COLUMN IF NOT EXISTS`), sem reescrever linhas antigas.

## Review Focus

1. Nome com `*`, `_`, `~` ou crase quebrando a formatação do WhatsApp → passar por `limpar()` (teste na Task 3).
2. Nome com `<b>` no dashboard → passar por `esc()` (teste na Task 4).
3. Pessoa que trocou o nome no WhatsApp → aparece com o mais novo, numa linha só (teste na Task 1).
4. `/quem` em mensagem recuperada (bot offline) → não responde, como os outros relatórios (teste na Task 3).
5. Mensagem do próprio bot (`fromMe`) sem `pushName` → usa o nome da sessão ou fica nulo; nunca grava string vazia (teste na Task 2).

---

### Task 1: dado e consulta por pessoa no repositório

**Files:**
- Modify: `src/types.ts`, `src/repo.ts` (INSERT, `criarRepo`, novo método), `tests/memoryRepo.ts`
- Test: `tests/repo.contract.ts` (roda contra memória e Postgres)

**Interfaces:**
- Produces:
  - `NovoLancamento.remetenteNome?: string` (opcional; ausente = nulo no banco)
  - `export type LinhaPessoa = { remetente: string; nome: string | null; receitas: number; despesas: number }` em `src/types.ts`
  - `Repo.porPessoa(intervalo: { de: Date; ate: Date }, contaCorrenteId?: string): Promise<LinhaPessoa[]>`
  - `Leitura = Pick<Repo, 'balancete' | 'serieMensal' | 'porPessoa'>`

- [ ] **Step 1: testes de contrato que falham** (em `repoContract`, usando o `novo()` existente):
  - `porPessoa soma receitas e despesas por remetente, sem transferências nem desfeitos`: A tem despesa 1000 + receita 5000; B tem despesa 3000; uma transferência de A de 9999; um lançamento de B desfeito → `[{ remetente: B, receitas: 0, despesas: 3000, … }, { remetente: A, receitas: 5000, despesas: 1000, … }]`.
  - `porPessoa usa o nome mais recente não nulo, mesmo de fora do período`: A lança em agosto com `remetenteNome: 'Mãe'`, em setembro com `'Ana'` e depois sem nome; consultando só setembro → uma linha com `nome: 'Ana'`. Remetente que nunca mandou nome → `nome: null`.
  - `porPessoa respeita [de, ate) e o filtro de conta corrente`.
  - No teste de duas contas (`criarPar`): o nome e as somas de uma conta não aparecem na outra.
- [ ] **Step 2:** `npx vitest run tests/memoryRepo.test.ts` → FAIL (`porPessoa is not a function`).
- [ ] **Step 3: implementar.** Postgres: `ALTER TABLE lancamentos ADD COLUMN IF NOT EXISTS remetente_nome TEXT;` em `criarRepo`; o INSERT grava `l.remetenteNome ?? null`. A consulta agrupa por `remetente` com `SUM(valor) FILTER (WHERE tipo = …)` e pega o nome com `LEFT JOIN LATERAL (… WHERE n.conta_id = $1 AND n.remetente = t.remetente AND n.remetente_nome IS NOT NULL ORDER BY n.enviado_em DESC, n.id DESC LIMIT 1)`. Memória: mesma regra sobre `itens`, com a ordem de inserção como desempate.
- [ ] **Step 4:** `npm test` → PASS (com Postgres disponível, roda também `pgRepo.test.ts`); `npm run typecheck` → sem erros (o stub de `leitura` em `tests/web.test.ts` pode precisar de `porPessoa: vi.fn(async () => [])`).
- [ ] **Step 5:** commit `feat(repo): grava nome do remetente e soma lançamentos por pessoa`.

### Task 2: capturar o nome na mensagem

**Files:**
- Modify: `src/service.ts` (`Mensagem`, os dois `repo.add`), `src/sessoes.ts:305-309`
- Test: `tests/service.test.ts`, `tests/sessoes.test.ts`

**Interfaces:**
- Consumes: `NovoLancamento.remetenteNome` (Task 1)
- Produces: `Mensagem.remetenteNome?: string`

- [ ] **Step 1: testes que falham:**
  - service: `lançamento e transferência gravam remetenteNome da mensagem` (repo de memória; `porPessoa` mostra o nome).
  - sessoes: mensagem de grupo com `pushName: 'Ana'` chama `handle` com `expect.objectContaining({ remetenteNome: 'Ana' })`; `fromMe` sem `pushName` com `sock.user.name = 'Bot'` → `'Bot'`; `pushName: ''` sem nome de sessão → `remetenteNome` `undefined`.
- [ ] **Step 2:** `npx vitest run tests/service.test.ts tests/sessoes.test.ts` → FAIL.
- [ ] **Step 3:** em `sessoes.ts`, `remetenteNome = m.pushName || (m.key.fromMe ? s.sock?.user?.name : undefined) || undefined`, passado no objeto de `handle`; em `service.ts`, repassar `msg.remetenteNome` nos dois `repo.add`.
- [ ] **Step 4:** `npm test` e `npm run typecheck` → PASS.
- [ ] **Step 5:** commit `feat(whatsapp): guarda o nome de quem enviou o lançamento`.

### Task 3: comando `/quem`

**Files:**
- Modify: `src/parser.ts`, `src/service.ts`, `src/presentation.ts`
- Test: `tests/parser.test.ts`, `tests/service.test.ts`, `tests/presentation.test.ts`

**Interfaces:**
- Consumes: `Repo.porPessoa`, `LinhaPessoa` (Task 1)
- Produces:
  - `Comando`: `{ tipo: 'quem'; relatorio: 'hoje' | Relatorio; contaCorrente?: string }`; `'quem'` entra em `uso.comando`
  - `export const rotuloPessoa = (remetente: string, nome: string | null): string` em `src/presentation.ts` (regras de "sem nome" das Global Constraints; **não** aplica `limpar`, quem formata aplica)
  - `export function quem(titulo: string, linhas: LinhaPessoa[], filtro?: string): string` em `src/presentation.ts`
  - `USO.quem = uso('/quem', '/quem hoje', '/quem semanal', '/quem anual', '/quem @conta')`

- [ ] **Step 1: testes que falham:**
  - parser: `/quem` → `{ tipo: 'quem', relatorio: 'mensal' }`; `/quem hoje @nubank` → com `contaCorrente: 'nubank'`; `/quem ontem` e `/quem @a @b` → `{ tipo: 'uso', comando: 'quem' }`; `/q` → `null`.
  - presentation: `rotuloPessoa('5511999@s.whatsapp.net', null) === '+5511999'`; `rotuloPessoa('123456789@lid', null) === 'Sem nome (…6789)'`; `rotuloPessoa('x@lid', 'Ana') === 'Ana'`. `quem('Dezembro/2026', [{ nome: 'A*na', … }])` contém o nome passado por `limpar` e um bloco por pessoa com despesas e receitas em `formatBRL`; lista vazia → `Nenhum lançamento no período.`
  - service: `/quem` com dois remetentes devolve o texto de `ui.quem` com o título de `periodos('mensal').titulo`; `/quem hoje` usa `intervaloDoDia` e o título `dataCompleta(agora)`; `@inexistente` → `contaNaoEncontrada(..., false)`; `handle(..., { recuperada: true })` → `null`.
  - `AJUDA` contém `/quem`.
- [ ] **Step 2:** `npx vitest run tests/parser.test.ts tests/presentation.test.ts tests/service.test.ts` → FAIL.
- [ ] **Step 3: implementar.** Parser: `['quem', 'quem']` em `COMANDOS`, com o período tratado junto ao do `balancete` (padrão `'mensal'`). Service: `case 'quem'` usa `this.filtro(apelido)` e `this.periodos(rel).{titulo, atual}` (ou `intervaloDoDia` / `dataCompleta` para `hoje`) e chama `repo.porPessoa`; `'quem'` entra na lista que não responde a mensagem recuperada. Presentation: cabeçalho `👥 QUEM LANÇOU` com o período (e a conta filtrada, via `comFiltro`) no subtítulo; cada pessoa em negrito com `🔴 Despesas` e `🟢 Receitas`; nova seção `👥 POR PESSOA` na `AJUDA` (`/quem`, `/quem hoje`, `/quem anual`, `/quem @conta`).
- [ ] **Step 4:** `npm test` e `npm run typecheck` → PASS.
- [ ] **Step 5:** commit `feat(whatsapp): comando /quem com o total de cada pessoa`.

### Task 4: cartão "Por pessoa" no dashboard

**Files:**
- Modify: `src/web.ts` (rota `/dashboard`), `src/paginas.ts` (`paginaDashboard`)
- Test: `tests/web.test.ts`, `tests/paginas.test.ts`

**Interfaces:**
- Consumes: `Leitura.porPessoa`, `LinhaPessoa` (Task 1); `rotuloPessoa` (Task 3)
- Produces: `paginaDashboard(..., mesMax, pessoas: LinhaPessoa[] = [])` (novo último parâmetro)

- [ ] **Step 1: testes que falham:**
  - web: GET `/dashboard?mes=2026-11&cc=x` chama `leitura.porPessoa` com `intervaloDoMes(2026, 11)` e o id da conta selecionada (ou `undefined` sem `cc`).
  - paginas: com `pessoas` não vazio e `ind.vazio === false`, o HTML tem o cartão `Por pessoa` com `<table>` (Pessoa, Despesas, Receitas) e uma linha por pessoa em `formatBRL`; o nome `<b>x</b>` sai escapado; `pessoas = []` mostra `Sem lançamentos neste mês.`; `ind.vazio === true` não mostra o cartão.
- [ ] **Step 2:** `npx vitest run tests/web.test.ts` e `npm run test:paginas` → FAIL.
- [ ] **Step 3: implementar.** `web.ts`: `leitura.porPessoa(intervaloDoMes(ano, mes), selecionada?.id)` entra no `Promise.all`. `paginas.ts`: `cartao('', 'pessoa', 'Por pessoa', …)` numa linha própria abaixo da `grade tres`; nomes com `esc(rotuloPessoa(...))`.
- [ ] **Step 4:** `npm test`, `npm run test:paginas` e `npm run typecheck` → PASS. Abrir o `/dashboard` local e conferir o cartão nos temas claro e escuro.
- [ ] **Step 5:** commit `feat(web): cartão por pessoa no dashboard`.
