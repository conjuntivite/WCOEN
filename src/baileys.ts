import makeWASocket, { fetchLatestWaWebVersion } from '@whiskeysockets/baileys'
import pino from 'pino'
import type { Auth, SocketMin } from './sessoes'

export async function criarSocketBaileys(auth: Auth): Promise<SocketMin> {
  // versão viva do WhatsApp Web: a constante do Baileys passou a ser recusada com 405 em 01/12/2026 (Baileys#2943); se a busca falhar, cai na constante
  const { version, isLatest, error } = await fetchLatestWaWebVersion()
  if (!isLatest) console.warn(`WhatsApp: versão viva indisponível (${error instanceof Error ? error.message : (error as { message?: string } | undefined)?.message}); usando a constante ${version.join('.')}`)
  const sock = makeWASocket({ version, auth: auth.state, logger: pino({ level: 'silent' }), markOnlineOnConnect: false })
  return sock as unknown as SocketMin // o WASocket tem estes métodos; o tipo mínimo evita acoplar os testes ao Baileys
}
