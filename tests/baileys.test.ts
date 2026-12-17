import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import { confirmarStatus } from '../src/baileys'

describe('confirmarStatus', () => {
  it('confirma (ack) o story de um contato, que o Baileys deixa sem resposta', () => {
    // sem esse ack o WhatsApp segura a fila do aparelho e derruba a conexão (~50 min) com stream:error <ack class="status">
    const ws = new EventEmitter()
    const sendNode = vi.fn(async () => {})
    confirmarStatus({ ws, sendNode })
    const status = {
      tag: 'status',
      attrs: { from: 'status@broadcast', type: 'media', id: 'ABC', participant: '1@lid', offline: '12' },
      content: [],
    }
    ws.emit('CB:status', status)
    expect(sendNode).toHaveBeenCalledWith({
      tag: 'ack',
      attrs: { id: 'ABC', to: 'status@broadcast', class: 'status', participant: '1@lid', type: 'media' },
    })
  })
})
