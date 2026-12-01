# Ajuste de saldo — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** na aba Contas correntes, qualquer usuário informa o saldo atual real de uma conta; o sistema recalcula o saldo inicial e guarda cada ajuste num histórico separado do extrato.

**Architecture:** `editar` passa a receber o saldo **atual** desejado e, numa transação, grava `saldo_inicial = saldo − movimento` e uma linha em `ajustes_saldo` quando o saldo muda. A página recebe os ajustes e mostra os 10 últimos de cada conta num `<details>`.

**Tech Stack:** TypeScript (tsx), `pg`, vitest, HTML em string (`src/paginas.ts`), Trade UI.

**Spec:** `docs/superpowers/specs/2026-12-01-ajuste-saldo-design.md`

## Global Constraints

- Valores em centavos (`BIGINT`), como `saldo_inicial`.
- O ajuste não vira lançamento: extrato, dashboard, pizzas e WhatsApp não mudam.
- Sem script inline (CSP); histórico com `<details>` nativo, como as contas desativadas.
- Visual no Trade UI (`~/design-systems/trade-ui/CLAUDE.md`), com classes que a aba já usa (`convites`, `sub`, `chip`).
- Testes de banco precisam do Postgres local: `docker compose up -d postgres`.

## Review Focus

1. Salvar só o nome, com o campo de saldo pré-preenchido (`1.234,56`, `-50,00`, `0,00`): **nenhum** ajuste gravado e saldo intacto.
2. Campo de saldo vazio na edição: erro `saldo_invalido`, não zera a conta (`parseSaldo('')` devolve 0).
3. Conta de outro cliente: `nao_encontrada` e nenhuma linha em `ajustes_saldo`.
4. Saldo informado negativo: aceito (cartão/cheque especial).
5. Conta com transferências e lançamentos desfeitos: o "antes" do histórico é o mesmo "Saldo atual" que a tela mostrava.

---

### Task 1: dados — `editar` pelo saldo atual + tabela e leitura do histórico

**Files:**
- Modify: `src/types.ts` (tipo novo), `src/contasCorrentes.ts` (migração, `editar`, `ajustes`)
- Test: `tests/contasCorrentes.test.ts` (o `beforeEach` passa a dropar `ajustes_saldo` também)

**Interfaces:**
- Produces:
  - `export type AjusteSaldo = { contaCorrenteId: string; em: Date; antes: number; depois: number }` em `src/types.ts`
  - `cc.editar(contaId: string, id: string, { nome, saldo }: { nome: string; saldo: number }): Promise<'ok' | 'nome_invalido' | 'nao_encontrada'>` (`saldo` = saldo atual desejado, centavos; substitui o `saldoInicial` atual)
  - `cc.ajustes(contaId: string): Promise<AjusteSaldo[]>` — até 10 por conta corrente do cliente, mais recente primeiro

- [ ] **Step 1: testes que falham** (substituem `muda nome e saldo inicial, nunca o apelido, e só do próprio cliente`)

```ts
it('editar recebe o saldo atual: recalcula o saldo inicial e registra o ajuste', async () => {
  const { conta } = await cc.criar('c1', { apelido: 'carteira', nome: 'Carteira', saldoInicial: 10000 })
  await lancar('c1', conta.id, 'despesa', 3000)            // saldo atual 70,00
  expect(await cc.editar('c1', conta.id, { nome: 'Carteira', saldo: 25000 })).toBe('ok')
  const [c] = (await cc.listar('c1')).filter((x) => x.id === conta.id)
  expect(c).toMatchObject({ saldo: 25000, saldoInicial: 28000 })
  expect(await cc.ajustes('c1')).toEqual([{ contaCorrenteId: conta.id, em: expect.any(Date), antes: 7000, depois: 25000 }])
})

it('salvar com o mesmo saldo (só o nome) não registra ajuste', async () => {
  const { conta } = await cc.criar('c1', { apelido: 'nu', nome: 'Nu', saldoInicial: -5000 })
  expect(await cc.editar('c1', conta.id, { nome: 'Nu Conta', saldo: -5000 })).toBe('ok')
  expect(await cc.ajustes('c1')).toEqual([])
  expect(await cc.doCliente('c1').porApelido('nu')).toMatchObject({ nome: 'Nu Conta', saldoInicial: -5000 })
})

it('conta de outro cliente: nao_encontrada, sem ajuste; nome inválido não grava nada', async () => {
  const { conta } = await cc.criar('c1', { apelido: 'nu', nome: 'Nu', saldoInicial: 0 })
  expect(await cc.editar('c2', conta.id, { nome: 'X', saldo: 1 })).toBe('nao_encontrada')
  expect(await cc.editar('c1', conta.id, { nome: ' ', saldo: 1 })).toBe('nome_invalido')
  expect(await cc.ajustes('c1')).toEqual([])
  expect(await cc.ajustes('c2')).toEqual([])
})

it('o "antes" considera transferências e ignora desfeitos; histórico guarda só os 10 últimos por conta, mais recente primeiro', async () => {
  const { conta: a } = await cc.criar('c1', { apelido: 'a', nome: 'A', saldoInicial: 0 })
  const { conta: b } = await cc.criar('c1', { apelido: 'b', nome: 'B', saldoInicial: 0 })
  await transferir('c1', a.id, b.id, 1000)
  await lancar('c1', a.id, 'receita', 999, true)            // desfeito: não conta
  await cc.editar('c1', a.id, { nome: 'A', saldo: 0 })
  expect((await cc.ajustes('c1'))[0]).toMatchObject({ contaCorrenteId: a.id, antes: -1000, depois: 0 })
  for (let i = 1; i <= 11; i++) await cc.editar('c1', b.id, { nome: 'B', saldo: i })
  const deB = (await cc.ajustes('c1')).filter((x) => x.contaCorrenteId === b.id)
  expect(deB.map((x) => x.depois)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2])
})
```

- [ ] **Step 2: rodar e ver falhar** — `npx vitest run tests/contasCorrentes.test.ts` → FAIL (`cc.ajustes is not a function` / `saldoInicial` diferente)

- [ ] **Step 3: implementar**
  - Migração em `criarContasCorrentes`: `CREATE TABLE IF NOT EXISTS ajustes_saldo (id BIGSERIAL PRIMARY KEY, conta_id TEXT NOT NULL, conta_corrente_id TEXT NOT NULL, em TIMESTAMPTZ NOT NULL DEFAULT now(), saldo_antes BIGINT NOT NULL, saldo_depois BIGINT NOT NULL)` + índice `(conta_id, conta_corrente_id, em DESC)`.
  - `editar`: transação com `pool.connect()`, `SELECT … FOR UPDATE` da conta (filtrando `conta_id`), movimento calculado com a **mesma expressão** do `listar` (extrair para uma constante SQL compartilhada), `UPDATE` do nome e de `saldo_inicial = saldo − movimento`, `INSERT` em `ajustes_saldo` só se `saldo ≠ antes`. Mesmo padrão de `BEGIN/ROLLBACK/release` do `favoritar`.
  - `ajustes`: `ROW_NUMBER() OVER (PARTITION BY conta_corrente_id ORDER BY em DESC, id DESC)` ≤ 10, ordenado por `em DESC, id DESC`.

- [ ] **Step 4: rodar e ver passar** — `npx vitest run tests/contasCorrentes.test.ts` → PASS; `npm run typecheck` → sem erros (o `web.ts` vai quebrar no `saldoInicial`; ajustar a chamada para `{ nome, saldo }` aqui mesmo, a validação de vazio fica na Task 2)

- [ ] **Step 5: commit** — `feat(contas): editar pelo saldo atual e histórico de ajustes`

### Task 2: web — rota de editar e tela "Saldo atual" com histórico

**Files:**
- Modify: `src/web.ts:180-186` (GET carrega `cc.ajustes`), `src/web.ts:325-330` (POST editar), `src/paginas.ts:466,473-495`
- Test: `tests/web.test.ts` (teste `editar, favoritar, desativar e reativar` e `não mexe na conta de outro cliente`), `tests/paginas.test.ts`

**Interfaces:**
- Consumes: `cc.editar(contaId, id, { nome, saldo })`, `cc.ajustes(contaId)`, `AjusteSaldo`
- Produces: `paginaContasCorrentes(email, admin, contas, mensagem = {}, perfil?, ajustes: AjusteSaldo[] = [])` (parâmetro novo no fim, chamadas antigas continuam valendo)

- [ ] **Step 1: testes que falham**
  - `web.test.ts`, no teste de editar: depois de `saldo: '10'`, esperar `saldo` da conta = `1000` (via `contasCorrentes.listar`) em vez de `saldoInicial: 1000`; novo `expect` para `saldo: ''` → `location` `/contas-correntes?erro=saldo_invalido` e saldo inalterado.
  - `web.test.ts`, no teste de outro cliente: depois do laço, `expect(await contasCorrentes.ajustes(a.conta.id)).toEqual([])`.
  - `paginas.test.ts`:
    ```ts
    it('campo "Saldo atual" vem com o saldo atual; histórico recolhido com antes → depois e diferença', () => {
      const c = { id: 'k1', apelido: 'carteira', nome: 'Carteira', saldoInicial: 28000, favorita: false, ativa: true, saldo: 25000 }
      const html = paginaContasCorrentes('a@x.com', false, [c], {}, undefined, [{ contaCorrenteId: 'k1', em: new Date('2026-12-01T13:42:00Z'), antes: 7000, depois: 25000 }])
      expect(html).toContain('value="250,00"')
      expect(html).toContain('aria-label="Saldo atual de @carteira"')
      expect(html).toContain('<summary>Histórico de ajustes (1)</summary>')
      expect(html).toContain('01/12/2026, 10:42')
      expect(html).toContain('R$ 70,00 → R$ 250,00')
      expect(html).toContain('+R$ 180,00')
    })
    it('conta sem ajustes não mostra o histórico', () => { /* mesma conta, ajustes [] → not.toContain('Histórico de ajustes') */ })
    ```
- [ ] **Step 2: rodar e ver falhar** — `npx vitest run tests/web.test.ts tests/paginas.test.ts` → FAIL
- [ ] **Step 3: implementar**
  - POST `/contas-correntes/editar`: campo `saldo` vazio (após `trim`) → `saldo_invalido`; senão `parseSaldo` e `editar(conta.id, id, { nome, saldo })`.
  - GET `/contas-correntes`: `Promise.all` de `listar` e `ajustes`, repassa à página.
  - `paginas.ts`: `saldoCampo` passa a formatar `c.saldo`; `aria-label` "Saldo atual de @…"; `<details>` por conta com até 10 linhas `dataHora(em)` · `formatBRL(antes) → formatBRL(depois)` · diferença com sinal (`+R$ 180,00` / `-R$ 62,40`); mensagem `salva` vira `'Conta atualizada. Se o saldo mudou, o ajuste ficou no histórico.'`. Seguir as regras do Trade UI.
- [ ] **Step 4: rodar e ver passar** — `npm test` (com Postgres) → tudo verde; `npm run typecheck` → sem erros
- [ ] **Step 5: commit** — `feat(contas): tela de saldo atual com histórico de ajustes`
