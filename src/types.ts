import type { ParPnLid } from './pessoas'
export type Natureza = 'despesa' | 'receita'
// 'transferencia' não é receita nem despesa: move dinheiro entre duas contas correntes do cliente (origem = contaCorrenteId, destino = contaDestinoId)
export type TipoLancamento = Natureza | 'transferencia'
export type DataLanc = { tipo: 'dia'; dia: number; mes: number; ano?: number }
// data = dia do lançamento (o balancete filtra por ela): a informada pelo usuário ou, sem ela, enviadoEm; enviadoEm = quando a mensagem foi enviada (ordena o desfazer)
export type NovoLancamento = { tipo: TipoLancamento; conta: string; valor: number; remetente: string; remetenteNome?: string; msgId: string; data: Date; enviadoEm: Date; contaCorrenteId: string; contaDestinoId?: string }
export type Lancamento = NovoLancamento & { desfeitoEm: Date | null }
export type Intervalo = { de: Date; ate: Date } | null   // null = tudo; `ate` é exclusivo
export type LinhaConta = { conta: string; total: number }
export type Balancete = { receitas: LinhaConta[]; despesas: LinhaConta[] } // cada lista em ordem decrescente de total
export type MesSerie = { ano: number; mes: number; receitas: number; despesas: number }
// remetente = JID de quem lançou; nome = o nome de WhatsApp mais recente dele (null se nunca veio)
export type LinhaPessoa = { remetente: string; nome: string | null; receitas: number; despesas: number }
// `contaCorrenteId` opcional em extrato/balancete/serieMensal: sem ele, somam todas as contas correntes do cliente
export interface Repo {
  add(l: NovoLancamento): Promise<'ok' | 'duplicado'>
  desfazerUltimo(): Promise<Lancamento | null> // último por enviadoEm (desempate: inserção), ignora já desfeitos
  extrato(intervalo: { de: Date; ate: Date }, contaCorrenteId?: string): Promise<Lancamento[]> // sem desfeitos, data em [de, ate), ordem: data, enviadoEm, inserção
  balancete(intervalo: Intervalo, contaCorrenteId?: string): Promise<Balancete> // ignora desfeitos
  porPessoa(intervalo: { de: Date; ate: Date }, contaCorrenteId?: string): Promise<LinhaPessoa[]> // receitas e despesas por remetente em [de, ate), sem transferências nem desfeitos; ordem: despesas desc, receitas desc, remetente
  registrarPar(par: ParPnLid): Promise<void> // grava que PN e LID são a mesma pessoa; idempotente; já deve vir validado por parDe
  serieMensal(ate: Date, meses: number, contaCorrenteId?: string): Promise<MesSerie[]> // `meses` meses consecutivos terminando no mês local de `ate`, do mais antigo ao mais novo; meses sem lançamento vêm com 0; ignora desfeitos
}
export type Leitura = Pick<Repo, 'balancete' | 'serieMensal' | 'porPessoa'> // o que o dashboard lê; sem escrita
export type ContaCorrente = { id: string; apelido: string; nome: string; saldoInicial: number; favorita: boolean; ativa: boolean }
export type ContaCorrenteComSaldo = ContaCorrente & { saldo: number }
// mudança de saldo feita pela tela (não é lançamento: fica fora do extrato e do dashboard); valores em centavos
export type AjusteSaldo = { contaCorrenteId: string; em: Date; antes: number; depois: number }
// as contas correntes de UM cliente, como o Service as enxerga
export interface ContasDoCliente {
  favorita(): Promise<ContaCorrente> // cria a "Principal" se o cliente ainda não tem nenhuma
  porApelido(apelido: string): Promise<ContaCorrente | null> // ativa ou não: quem chama decide se ativa basta
  ativas(): Promise<ContaCorrenteComSaldo[]> // favorita primeiro, com saldo (mais caro: soma os lançamentos)
  quantasAtivas(): Promise<number> // só a contagem, barata: roda a cada lançamento
  porId(id: string): Promise<ContaCorrente | null> // ativa ou não
  nomes(): Promise<Record<string, string>> // id → nome de todas as contas do cliente, ativas ou não (para rotular transferências antigas)
  apelidos(): Promise<Record<string, string>> // id → apelido, idem (para a linha 🏦 do extrato)
}
