import { isLidUser, isPnUser, jidNormalizedUser } from '@whiskeysockets/baileys'
import type { LinhaPessoa } from './types'

export type SomaRemetente = { remetente: string; receitas: number; despesas: number }
export type NomeRemetente = { remetente: string; nome: string; em: Date; seq: number }
export type ParPnLid = { pn: string; lid: string }

// Só vale o par exato PN + LID (em qualquer ordem); hosted, grupo e vazio caem fora.
export function parDe(a: string, b: string | undefined): ParPnLid | null {
  if (!b) return null
  const x = jidNormalizedUser(a)
  const y = jidNormalizedUser(b)
  if (isPnUser(x) && isLidUser(y)) return { pn: x, lid: y }
  if (isLidUser(x) && isPnUser(y)) return { pn: y, lid: x }
  return null
}

// Malformado normaliza para ''; mantém o valor cru para não fundir pessoas diferentes.
const normalizar = (jid: string) => jidNormalizedUser(jid) || jid

const somar = (m: Map<string, Set<string>>, k: string, v: string) => m.set(k, (m.get(k) ?? new Set()).add(v))

// PN -> LID só quando um aponta exclusivamente para o outro; conflito não junta nada.
function paresInequivocos(pares: ParPnLid[]): Map<string, string> {
  const lidsPorPn = new Map<string, Set<string>>()
  const pnsPorLid = new Map<string, Set<string>>()
  for (const p of pares) {
    const par = parDe(p.pn, p.lid)
    if (!par) continue
    somar(lidsPorPn, par.pn, par.lid)
    somar(pnsPorLid, par.lid, par.pn)
  }
  const unicos = new Map<string, string>()
  for (const [pn, lids] of lidsPorPn) {
    const [lid] = lids
    if (lids.size === 1 && pnsPorLid.get(lid)!.size === 1) unicos.set(pn, lid)
  }
  return unicos
}

type Grupo = { receitas: number; despesas: number; remetente: string; nome?: NomeRemetente }

export function juntarPessoas(somas: SomaRemetente[], nomes: NomeRemetente[], pares: ParPnLid[]): LinhaPessoa[] {
  const lidDoPn = paresInequivocos(pares)
  const pnDoLid = new Map([...lidDoPn].map(([pn, lid]) => [lid, pn]))
  const identidade = (jid: string) => lidDoPn.get(jid) ?? jid
  const grupos = new Map<string, Grupo>()

  for (const s of somas) {
    const jid = normalizar(s.remetente)
    const id = identidade(jid)
    const g = grupos.get(id) ?? { receitas: 0, despesas: 0, remetente: pnDoLid.get(id) ?? jid }
    g.receitas += s.receitas
    g.despesas += s.despesas
    grupos.set(id, g)
  }

  // Nome de quem não lançou no período só entra se a pessoa já tem linha.
  for (const n of nomes) {
    const g = grupos.get(identidade(normalizar(n.remetente)))
    if (!g) continue
    const a = g.nome
    if (!a || n.em > a.em || (n.em.getTime() === a.em.getTime() && n.seq > a.seq)) g.nome = n
  }

  return [...grupos.values()]
    .map((g) => ({ remetente: g.remetente, nome: g.nome?.nome ?? null, receitas: g.receitas, despesas: g.despesas }))
    .sort((a, b) => b.despesas - a.despesas || b.receitas - a.receitas || (a.remetente < b.remetente ? -1 : a.remetente > b.remetente ? 1 : 0))
}
