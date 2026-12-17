import makeWASocket, { fetchLatestWaWebVersion } from '@whiskeysockets/baileys'
import pino from 'pino'
import type { Auth, SocketMin } from './sessoes'

export async function criarSocketBaileys(auth: Auth, versaoFixa?: [number, number, number]): Promise<SocketMin> {
  if (versaoFixa) return criar(auth, versaoFixa) // WA_VERSION: o Render leva 429 ao ler web.whatsapp.com/sw.js
  // versão viva do WhatsApp Web: a constante do Baileys passou a ser recusada com 405 em 01/12/2026 (Baileys#2943); se a busca falhar, cai na constante
  const { version, isLatest, error } = await fetchLatestWaWebVersion()
  if (!isLatest) console.warn(`WhatsApp: versão viva indisponível (${error instanceof Error ? error.message : (error as { message?: string } | undefined)?.message}); usando a constante ${version.join('.')}`)
  return criar(auth, version)
}

function criar(auth: Auth, version: [number, number, number]): SocketMin {
  const sock = makeWASocket({ version, auth: auth.state, logger: pino({ level: process.env.WA_LOG || 'error' }) /* WA_LOG=debug liga o diagnóstico; 'silent' escondia mensagens descartadas */, markOnlineOnConnect: false })
  return sock as unknown as SocketMin // o WASocket tem estes métodos; o tipo mínimo evita acoplar os testes ao Baileys
}
