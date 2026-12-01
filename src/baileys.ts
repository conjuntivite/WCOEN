import makeWASocket, { fetchLatestWaWebVersion } from '@whiskeysockets/baileys'
import pino from 'pino'
import type { Auth, SocketMin } from './sessoes'

export async function criarSocketBaileys(auth: Auth): Promise<SocketMin> {
  // versão viva do WhatsApp Web: a constante do Baileys passou a ser recusada com 405 em 01/12/2026 (Baileys#2943); se a busca falhar, cai na constante
  const { version } = await fetchLatestWaWebVersion()
  const sock = makeWASocket({ version, auth: auth.state, logger: pino({ level: 'silent' }), markOnlineOnConnect: false })
  return sock as unknown as SocketMin // o WASocket tem estes métodos; o tipo mínimo evita acoplar os testes ao Baileys
}
