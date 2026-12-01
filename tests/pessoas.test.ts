import { describe, it, expect } from 'vitest'
import { juntarPessoas, parDe, type NomeRemetente, type SomaRemetente } from '../src/pessoas'
import type { LinhaPessoa } from '../src/types'

const PN = '5511@s.whatsapp.net'
const LID = '99@lid'

const soma = (remetente: string, receitas: number, despesas: number): SomaRemetente => ({ remetente, receitas, despesas })
const nome = (remetente: string, n: string, em: string, seq: number): NomeRemetente => ({ remetente, nome: n, em: new Date(em), seq })
const total = (xs: { receitas: number; despesas: number }[], k: 'receitas' | 'despesas') => xs.reduce((a, x) => a + x[k], 0)

function expectSomaPreservada(somas: SomaRemetente[], saida: LinhaPessoa[]) {
  expect(total(saida, 'receitas')).toBe(total(somas, 'receitas'))
  expect(total(saida, 'despesas')).toBe(total(somas, 'despesas'))
}

function juntar(somas: SomaRemetente[], nomes: NomeRemetente[], pares: { pn: string; lid: string }[]) {
  const saida = juntarPessoas(somas, nomes, pares)
  expectSomaPreservada(somas, saida)
  return saida
}

describe('parDe', () => {
  it('PN e LID em qualquer ordem', () => {
    expect(parDe(PN, LID)).toEqual({ pn: PN, lid: LID })
    expect(parDe(LID, PN)).toEqual({ pn: PN, lid: LID })
  })
  it('tira o sufixo de aparelho', () => {
    expect(parDe('5511:3@s.whatsapp.net', '99:3@lid')).toEqual({ pn: PN, lid: LID })
  })
  it.each([undefined, '', PN, LID, 'x@hosted', 'x@hosted.lid', 'g@g.us'])('rejeita %s', (outro) => {
    const a = outro === PN ? PN : outro === LID ? LID : PN
    expect(parDe(a, outro)).toBeNull()
  })
  it('rejeita hosted e grupo como primeiro argumento', () => {
    expect(parDe('x@hosted', LID)).toBeNull()
    expect(parDe('x@hosted.lid', PN)).toBeNull()
    expect(parDe('g@g.us', LID)).toBeNull()
    expect(parDe(LID, '99@lid')).toBeNull()
  })
})

describe('juntarPessoas', () => {
  it('lista vazia', () => {
    expect(juntar([], [], [])).toEqual([])
  })

  it('sem pares: uma linha por remetente, ordenada', () => {
    const somas = [soma('b@s.whatsapp.net', 0, 100), soma('a@s.whatsapp.net', 5, 100), soma('c@s.whatsapp.net', 9, 100), soma('d@lid', 0, 300)]
    const s = juntar(somas, [nome('b@s.whatsapp.net', 'Bia', '2026-01-01', 1)], [])
    expect(s.map((l) => l.remetente)).toEqual(['d@lid', 'c@s.whatsapp.net', 'a@s.whatsapp.net', 'b@s.whatsapp.net'])
    expect(s[3].nome).toBe('Bia')
    expect(s[0].nome).toBeNull()
  })

  it('ordena por code unit, não por locale', () => {
    const s = juntar([soma('b@lid', 0, 1), soma('B@lid', 0, 1)], [], [])
    expect(s.map((l) => l.remetente)).toEqual(['B@lid', 'b@lid'])
  })

  it('par inequívoco soma PN e LID', () => {
    const s = juntar([soma(PN, 0, 280), soma(LID, 0, 30)], [], [{ pn: PN, lid: LID }])
    expect(s).toEqual([{ remetente: PN, nome: null, receitas: 0, despesas: 310 }])
  })

  it('nome só no LID (fora do período) vale para a pessoa', () => {
    const s = juntar([soma(PN, 0, 280)], [nome(LID, 'Ana', '2026-01-01', 1)], [{ pn: PN, lid: LID }])
    expect(s).toEqual([{ remetente: PN, nome: 'Ana', receitas: 0, despesas: 280 }])
  })

  it('nomes nos dois: o mais recente vence; empate de em, maior seq', () => {
    const par = [{ pn: PN, lid: LID }]
    const somas = [soma(PN, 0, 1), soma(LID, 0, 1)]
    expect(juntar(somas, [nome(PN, 'Velho', '2026-01-01', 9), nome(LID, 'Novo', '2026-02-01', 1)], par)[0].nome).toBe('Novo')
    expect(juntar(somas, [nome(PN, 'Novo', '2026-02-01', 1), nome(LID, 'Velho', '2026-01-01', 9)], par)[0].nome).toBe('Novo')
    expect(juntar(somas, [nome(PN, 'A', '2026-01-01', 1), nome(LID, 'B', '2026-01-01', 2)], par)[0].nome).toBe('B')
    expect(juntar(somas, [nome(PN, 'A', '2026-01-01', 3), nome(LID, 'B', '2026-01-01', 2)], par)[0].nome).toBe('A')
  })

  it('juntado sem nome: remetente é o PN', () => {
    expect(juntar([soma(LID, 0, 30)], [], [{ pn: PN, lid: LID }])[0].remetente).toBe(PN)
  })

  it('LID sem PN conhecido: remetente é o LID', () => {
    expect(juntar([soma(LID, 0, 30)], [], [])[0].remetente).toBe(LID)
  })

  it('conflito PN com dois LIDs: três linhas, cada uma com seu valor e nome', () => {
    const somas = [soma(PN, 1, 10), soma('l1@lid', 2, 20), soma('l2@lid', 4, 40)]
    const nomes = [nome(PN, 'P', '2026-01-01', 1), nome('l1@lid', 'L1', '2026-01-01', 2), nome('l2@lid', 'L2', '2026-01-01', 3)]
    const s = juntar(somas, nomes, [{ pn: PN, lid: 'l1@lid' }, { pn: PN, lid: 'l2@lid' }])
    expect(s).toEqual([
      { remetente: 'l2@lid', nome: 'L2', receitas: 4, despesas: 40 },
      { remetente: 'l1@lid', nome: 'L1', receitas: 2, despesas: 20 },
      { remetente: PN, nome: 'P', receitas: 1, despesas: 10 },
    ])
  })

  it('conflito LID com dois PNs: três linhas, cada uma com seu valor e nome', () => {
    const p1 = 'p1@s.whatsapp.net'
    const p2 = 'p2@s.whatsapp.net'
    const somas = [soma(p1, 1, 10), soma(p2, 2, 20), soma(LID, 4, 40)]
    const nomes = [nome(p1, 'P1', '2026-01-01', 1), nome(p2, 'P2', '2026-01-01', 2), nome(LID, 'L', '2026-01-01', 3)]
    const s = juntar(somas, nomes, [{ pn: p1, lid: LID }, { pn: p2, lid: LID }])
    expect(s).toEqual([
      { remetente: LID, nome: 'L', receitas: 4, despesas: 40 },
      { remetente: p2, nome: 'P2', receitas: 2, despesas: 20 },
      { remetente: p1, nome: 'P1', receitas: 1, despesas: 10 },
    ])
  })

  it('pares duplicados ainda juntam', () => {
    const s = juntar([soma(PN, 0, 1), soma(LID, 0, 2)], [], [{ pn: PN, lid: LID }, { pn: PN, lid: LID }])
    expect(s).toEqual([{ remetente: PN, nome: null, receitas: 0, despesas: 3 }])
  })

  it('par com os lados trocados é reordenado, nunca junta errado', () => {
    const s = juntar([soma(PN, 0, 1), soma(LID, 0, 2)], [], [{ pn: LID, lid: PN }])
    expect(s).toEqual([{ remetente: PN, nome: null, receitas: 0, despesas: 3 }])
  })

  it('par malformado é ignorado', () => {
    const s = juntar([soma(PN, 0, 1), soma(LID, 0, 2)], [], [{ pn: PN, lid: 'x@hosted' }, { pn: 'abc', lid: LID }])
    expect(s).toHaveLength(2)
  })

  it('nome de remetente ausente de somas não cria linha', () => {
    const s = juntar([soma(PN, 0, 1)], [nome('outro@lid', 'Fulano', '2026-01-01', 1)], [])
    expect(s).toEqual([{ remetente: PN, nome: null, receitas: 0, despesas: 1 }])
  })

  it('sufixo de aparelho em nomes ainda anexa o nome', () => {
    const s = juntar([soma(PN, 0, 1)], [nome('5511:7@s.whatsapp.net', 'Zé', '2026-01-01', 1)], [])
    expect(s[0].nome).toBe('Zé')
  })

  it('JID malformado não colapsa pessoas', () => {
    const s = juntar([soma('abc', 1, 10), soma('xyz', 2, 20), soma('', 4, 40)], [nome('abc', 'A', '2026-01-01', 1)], [])
    expect(s).toEqual([
      { remetente: '', nome: null, receitas: 4, despesas: 40 },
      { remetente: 'xyz', nome: null, receitas: 2, despesas: 20 },
      { remetente: 'abc', nome: 'A', receitas: 1, despesas: 10 },
    ])
  })

  it('sufixo de aparelho é o mesmo usuário', () => {
    const s = juntar([soma('5511:12@s.whatsapp.net', 1, 10), soma(PN, 2, 20)], [], [])
    expect(s).toEqual([{ remetente: PN, nome: null, receitas: 3, despesas: 30 }])
    const p = juntar([soma('5511:12@s.whatsapp.net', 0, 10), soma('99:2@lid', 0, 5), soma(PN, 0, 20)], [], [{ pn: '5511:1@s.whatsapp.net', lid: LID }])
    expect(p).toEqual([{ remetente: PN, nome: null, receitas: 0, despesas: 35 }])
  })
})
