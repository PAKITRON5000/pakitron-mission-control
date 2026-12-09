// 17-11: the answer in Decidir goes to the very window that asked. #184 (Lab) was answered while claude2 ran a long
// game test; another session of claude2 that opened a moment later (a program of the project starting Claude) took it at
// its start and closed ten seconds after, and the window that asked never had it.
import { describe, it, expect, beforeAll } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let dir: string
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'pmc-asksession-'))
  process.env.PMC_DATA_DIR = join(dir, 'data')
})

describe('la respuesta va a la ventana que preguntó', async () => {
  const { openDb, addEvent } = await import('../src/core/db')
  const { saveProject } = await import('../src/core/projects')
  const coord = await import('../src/core/coord')
  const dec = await import('../src/core/decisions')

  const setup = () => {
    const db = openDb(join(dir, 'data', `m-${Math.random().toString(36).slice(2)}.db`))
    const root = join(dir, 'ml-' + Math.random().toString(36).slice(2))
    mkdirSync(join(root, 'docs'), { recursive: true })
    writeFileSync(join(root, 'docs', 'TASKS.md'), '## Por hacer\n- [ ] ML-19 · Ventana 16:9\n')
    const p = { id: 'ml', name: 'Lab', root, copies: [{ path: root, label: 'Copia principal' }], docsDirs: [join(root, 'docs')], mediaDirs: [], color: '#fff', createdAt: 0, readOnly: true, allowBuzon: false }
    saveProject(db, p as any)
    return { db, p: p as any }
  }

  it('otra sesión de la misma cuenta no se la lleva; la que preguntó, sí', () => {
    const { db, p } = setup()
    const d = dec.addDecision(db, { projectId: 'ml', title: '¿La ventana sale bien en 16:9?', askedBy: 'claude2', askedSession: 'ventana-que-pregunta', options: ['A: sí', 'B: no'] })
    expect(dec.getDecision(db, d.id)?.askedSession).toBe('ventana-que-pregunta')
    dec.answerDecision(db, p, d.id, { choice: 'a' })
    // The session that opened meanwhile: nothing at its start, nothing after its steps.
    expect(coord.sessionContext(db, p, 'claude2', Date.now(), 'otra-sesion')).not.toContain('Decisión del usuario sobre') // the project memory may list it; the answer itself, no
    expect(coord.deliverPending(db, p, 'claude2', Date.now(), 'otra-sesion')).not.toContain('16:9')
    // The window that asked gets it after its next step.
    expect(coord.deliverPending(db, p, 'claude2', Date.now(), 'ventana-que-pregunta')).toContain('16:9')
    expect(coord.deliverPending(db, p, 'claude2', Date.now(), 'ventana-que-pregunta')).not.toContain('16:9')
  })

  it('si la que preguntó se cerró, o tras 20 minutos, la recoge cualquiera de la cuenta; pmc respuestas, siempre', () => {
    const { db, p } = setup()
    const a = dec.addDecision(db, { projectId: 'ml', title: 'Pregunta uno', askedBy: 'claude2', askedSession: 's1', options: ['A: sí'] })
    dec.answerDecision(db, p, a.id, { choice: 'a' })
    addEvent(db, { projectId: 'ml', at: Date.now(), account: 'claude2', kind: 'sesion', title: 'Claude 2 cerró una sesión', source: 'hook SessionEnd', ref: 's1' })
    expect(coord.deliverPending(db, p, 'claude2', Date.now(), 's2')).toContain('Pregunta uno')

    const b = dec.addDecision(db, { projectId: 'ml', title: 'Pregunta dos', askedBy: 'claude2', askedSession: 's3', options: ['A: sí'] })
    dec.answerDecision(db, p, b.id, { choice: 'a' })
    expect(coord.deliverPending(db, p, 'claude2', Date.now(), 's4')).not.toContain('Pregunta dos')
    expect(coord.deliverPending(db, p, 'claude2', Date.now() + coord.SESSION_WAIT_MS + 1000, 's4')).toContain('Pregunta dos')

    const c = dec.addDecision(db, { projectId: 'ml', title: 'Pregunta tres', askedBy: 'claude2', askedSession: 's5', options: ['A: sí'] })
    dec.answerDecision(db, p, c.id, { choice: 'a' })
    expect(coord.deliverPending(db, p, 'claude2')).toContain('Pregunta tres') // pmc respuestas: no session filter
  })

  it('una pregunta sin sesión apuntada (pmc viejo) llega como antes a cualquier sesión de la cuenta', () => {
    const { db, p } = setup()
    const d = dec.addDecision(db, { projectId: 'ml', title: 'Pregunta vieja', askedBy: 'claude2', options: ['A: sí'] })
    dec.answerDecision(db, p, d.id, { choice: 'a' })
    expect(coord.deliverPending(db, p, 'claude2', Date.now(), 'cualquiera')).toContain('Pregunta vieja')
  })
})
