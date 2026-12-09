import { describe, expect, it } from 'vitest'
import { autonomyWithMode, chatModeEnv, chatModeOf, CHAT_MODE_ENV, openMode } from '../src/core/chatmode'

// 24-11 (the user): «Abrir chat» for one-off requests (Mission Control lets it stop when done) and «Abrir chat autónomo»
// (it is kept working on its project's queue).
describe('modo de cada chat', () => {
  it('se lee del entorno que le da la app al abrirlo', () => {
    expect(chatModeOf({ [CHAT_MODE_ENV]: 'suelto' })).toBe('suelto')
    expect(chatModeOf({ [CHAT_MODE_ENV]: 'autonomo' })).toBe('autonomo')
    expect(chatModeOf({ [CHAT_MODE_ENV]: 'Autónomo ' })).toBe('autonomo')
    expect(chatModeOf({})).toBeUndefined()
    expect(chatModeOf({ [CHAT_MODE_ENV]: 'otra cosa' })).toBeUndefined()
  })

  it('sin modo no se añade nada al entorno', () => {
    expect(chatModeEnv()).toEqual({})
    expect(chatModeEnv('suelto')).toEqual({ [CHAT_MODE_ENV]: 'suelto' })
  })

  it('un chat suelto para al acabar aunque el modo autónomo general esté encendido; uno autónomo sigue aunque esté apagado', () => {
    expect(autonomyWithMode(true, 'suelto')).toBe(false)
    expect(autonomyWithMode(false, 'autonomo')).toBe(true)
    // sin modo (ventanas abiertas a mano o de antes): decide el interruptor general, como hasta ahora
    expect(autonomyWithMode(true, undefined)).toBe(true)
    expect(autonomyWithMode(false, undefined)).toBe(false)
  })

  it('pmc abre: sin encargo (o «sigue») es autónomo; con un encargo, suelto salvo --autonomo', () => {
    expect(openMode('', false)).toBe('autonomo')
    expect(openMode('sigue', false)).toBe('autonomo')
    expect(openMode('Revisa el chat de Kick y dime si funciona', false)).toBe('suelto')
    expect(openMode('Revisa el chat de Kick', true)).toBe('autonomo')
  })
})
