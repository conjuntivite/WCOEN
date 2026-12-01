import { intervaloDoMes, mesesTerminandoEm } from '../src/period'
import type { Balancete, Intervalo, Lancamento, LinhaConta, LinhaPessoa, MesSerie, Natureza, NovoLancamento, Repo } from '../src/types'

export class MemoryRepo implements Repo {
  private itens: Lancamento[] = []

  async add(l: NovoLancamento) {
    if (this.itens.some((i) => i.msgId === l.msgId)) return 'duplicado' as const
    this.itens.push({ ...l, desfeitoEm: null })
    return 'ok' as const
  }

  async desfazerUltimo() {
    const vivos = this.itens
      .map((item, ordem) => ({ item, ordem }))
      .filter((x) => !x.item.desfeitoEm)
    if (!vivos.length) return null
    vivos.sort(
      (a, b) => b.item.enviadoEm.getTime() - a.item.enviadoEm.getTime() || b.ordem - a.ordem,
    )
    const alvo = vivos[0].item
    alvo.desfeitoEm = new Date()
    return { ...alvo }
  }

  async extrato(intervalo: { de: Date; ate: Date }, contaCorrenteId?: string) {
    return this.itens
      .map((item, ordem) => ({ item, ordem }))
      .filter((x) => !x.item.desfeitoEm && x.item.data.getTime() >= intervalo.de.getTime() && x.item.data.getTime() < intervalo.ate.getTime() && (!contaCorrenteId || x.item.contaCorrenteId === contaCorrenteId || x.item.contaDestinoId === contaCorrenteId))
      .sort((a, b) => a.item.data.getTime() - b.item.data.getTime() || a.item.enviadoEm.getTime() - b.item.enviadoEm.getTime() || a.ordem - b.ordem)
      .map((x) => ({ ...x.item }))
  }

  async serieMensal(ate: Date, meses: number, contaCorrenteId?: string): Promise<MesSerie[]> {
    return mesesTerminandoEm(ate, meses).map(({ ano, mes }) => {
      const { de, ate: fim } = intervaloDoMes(ano, mes)
      const soma = (t: Natureza) =>
        this.itens
          .filter((i) => !i.desfeitoEm && i.tipo === t && i.data.getTime() >= de.getTime() && i.data.getTime() < fim.getTime() && (!contaCorrenteId || i.contaCorrenteId === contaCorrenteId))
          .reduce((s, i) => s + i.valor, 0)
      return { ano, mes, receitas: soma('receita'), despesas: soma('despesa') }
    })
  }

  async porPessoa(intervalo: { de: Date; ate: Date }, contaCorrenteId?: string): Promise<LinhaPessoa[]> {
    const linhas = new Map<string, LinhaPessoa>()
    for (const i of this.itens) {
      if (i.desfeitoEm || i.tipo === 'transferencia') continue
      if (contaCorrenteId && i.contaCorrenteId !== contaCorrenteId) continue
      if (i.data.getTime() < intervalo.de.getTime() || i.data.getTime() >= intervalo.ate.getTime()) continue
      const l = linhas.get(i.remetente) ?? { remetente: i.remetente, nome: this.nomeDe(i.remetente), receitas: 0, despesas: 0 }
      if (i.tipo === 'receita') l.receitas += i.valor
      else l.despesas += i.valor
      linhas.set(i.remetente, l)
    }
    return [...linhas.values()].sort((a, b) => b.despesas - a.despesas || b.receitas - a.receitas || (a.remetente < b.remetente ? -1 : 1))
  }

  // nome mais recente não nulo do remetente, em qualquer lançamento (desempate: inserção)
  private nomeDe(remetente: string): string | null {
    const comNome = this.itens.map((item, ordem) => ({ item, ordem })).filter((x) => x.item.remetente === remetente && x.item.remetenteNome)
    comNome.sort((a, b) => b.item.enviadoEm.getTime() - a.item.enviadoEm.getTime() || b.ordem - a.ordem)
    return comNome[0]?.item.remetenteNome ?? null
  }

  async balancete(intervalo: Intervalo, contaCorrenteId?: string): Promise<Balancete> {
    const somas = { receita: new Map<string, number>(), despesa: new Map<string, number>() }
    for (const i of this.itens) {
      if (i.desfeitoEm) continue
      if (i.tipo === 'transferencia') continue // não é receita nem despesa
      if (contaCorrenteId && i.contaCorrenteId !== contaCorrenteId) continue
      if (intervalo && (i.data.getTime() < intervalo.de.getTime() || i.data.getTime() >= intervalo.ate.getTime())) continue
      const m = somas[i.tipo]
      m.set(i.conta, (m.get(i.conta) ?? 0) + i.valor)
    }
    const linhas = (m: Map<string, number>): LinhaConta[] =>
      [...m].map(([conta, total]) => ({ conta, total })).sort((a, b) => b.total - a.total)
    return { receitas: linhas(somas.receita), despesas: linhas(somas.despesa) }
  }
}
