// EV188 (the user, 15-11 03:55: «hacer una guía inicial saltable si quiere y que puedan repetir desde ajustes, navegando
// por la app explicando qué es cada cosa de manera visual, para que el usuario lo entienda todo y no se abrume»): a few
// steps over the real screens. Each one lights up the part it explains (found by its words on screen, so it works in
// every shape of the app and on the phone) and says in two sentences what it is. «Saltar» at every step. It shows by
// itself the first time on a new install; Ajustes › General › «Ver la guía» brings it back.
// 17-11 (the user: «hay veces que no señala bien o no cuadra… imagina que ha hecho scroll el usuario justo antes… haz la
// visualización más visual… con animaciones bonitas y entendibles»): what it lights up is followed on every frame (scroll,
// a screen still drawing, the window changing, the bar sliding sideways), brought into sight first when it is out of it,
// and the card measures itself and sits where it fits, inside the window, with an arrow to it. Each step carries its
// section's icon and colour, the ring breathes when it arrives and a pointer shows where you would press.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { LayoutGrid, MousePointer2, X } from 'lucide-react'
import { t } from '../../../core/i18n'
import { useStore, type Route } from '../lib/store'
import { api } from '../lib/api'
import { NAV } from './Sidebar'
import { usePhone } from './PhoneShell'
import { ACCOUNT_COLOR } from './ui'

/** Ask for the guide from anywhere (Ajustes, Primeros pasos). */
export const startTour = () => window.dispatchEvent(new Event('pmc-tour'))

/** Drawn at all (on screen or not: what is out of sight is brought into it). */
const rendered = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
const label = (route: string) => (route === 'mas' ? t('Más') : NAV.find((n) => n.route === route)?.label ?? route)
/** The menu's button for a section, in any shape of the app: its words without the badge's number. */
function navButton(route: string): HTMLElement[] {
  const want = label(route)
  const all = [...document.querySelectorAll<HTMLElement>('nav button, aside button, .m-tabs button, [role="navigation"] button')]
  return all.filter((el) => rendered(el) && (el.textContent ?? '').replace(/\d+/g, '').trim() === want).slice(0, 1)
}
const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].filter(rendered)

interface Step {
  title: string
  text: string
  /** The section it is about: its icon and colour head the card. */
  route?: Route
  /** On the phone, when what it points at is elsewhere there. */
  phoneText?: string
  find?: (phone: boolean) => HTMLElement[]
  /** Shown only when this holds at the start (the «Más» button exists only in «Lo esencial»). */
  when?: () => boolean
}

function steps(): Step[] {
  return [
    { title: t('Bienvenido a Mission Control'), text: t('Coordina tus cuentas de Claude para que trabajen solas en tus proyectos, sin pisarse y gastando lo justo. En un minuto te enseño cada parte; puedes saltarlo y repetirlo cuando quieras desde Ajustes.') },
    { title: t('Tus proyectos'), text: t('Una pestaña por proyecto; el número es lo que te espera allí. Todo lo de debajo es del proyecto que elijas.'), find: (phone) => all(phone ? '.m-projects' : `[role="tablist"][aria-label="${t('Proyectos')}"]`) },
    { title: t('Inicio'), route: 'inicio', text: t('El resumen: lo que te preguntan, lo que solo tú puedes pulsar, y el mapa con quién trabaja y dónde.'), find: () => { const m = all('[data-tour="mapa"]'); return m.length ? m : navButton('inicio') } },
    { title: t('Decidir'), route: 'decisiones', text: t('Cuando un Claude necesita que elijas algo, te lo pregunta aquí, con fotos y opciones. Si no contestas, a su hora toma la opción por defecto y sigue.'), find: () => navButton('decisiones') },
    { title: t('Revisar'), route: 'revisiones', text: t('Lo que han hecho y se ve o se oye: lo miras, señalas encima de la imagen lo que no te gusta, o lo das por bueno.'), find: () => navButton('revisiones') },
    { title: t('Tareas'), route: 'tareas', text: t('La lista de trabajo del proyecto: lo que falta, lo que está a medias y lo que espera tu visto bueno.'), find: () => navButton('tareas') },
    { title: t('Chats'), route: 'chats', text: t('Las conversaciones de tus Claude, como en un móvil: ves qué hacen y les escribes. En el PC también los ves trabajar dentro de la app.'), find: () => navButton('chats') },
    {
      title: t('Escribir a los Claude'), route: 'chats', text: t('Aquí les escribes a todos o a uno. Si está quieto, se lo escribe en su ventana; si trabaja, lo lee al acabar su paso; si no hay nadie, abre uno para eso.'),
      phoneText: t('En Chats, arriba, les escribes a todos o a uno. Si está quieto, se lo escribe en su ventana; si trabaja, lo lee al acabar su paso; si no hay nadie, abre uno para eso.'),
      find: (phone) => (phone ? navButton('chats') : all('.dock, .dock-pill'))
    },
    {
      title: t('Relevos'), route: 'relevos', text: t('Quién sigue cuando un Claude se queda sin uso: la rueda pasa el turno sola y el siguiente sigue donde lo dejó el anterior.'),
      phoneText: t('En «Más», Relevos: quién sigue cuando un Claude se queda sin uso. La rueda pasa el turno sola y el siguiente sigue donde lo dejó el anterior.'),
      find: (phone) => (phone ? navButton('mas') : navButton('relevos'))
    },
    {
      // 17-11: in «Lo esencial» the rest of the sections live here, each with what it is for.
      title: t('Más'), text: t('El resto de apartados (tus cuentas, las skills, la galería, la memoria…), cada uno con lo que es. Cuando los conozcas, puedes ponerlos todos en la barra.'),
      find: () => all('.more-btn'), when: () => Boolean(document.querySelector('.more-btn'))
    },
    {
      title: t('Tus Claude'), route: 'agentes', text: t('Cada cuenta con su número y su color; el punto dice si trabaja, te espera o está sin uso. Púlsala para ver su ficha y lo que le queda.'),
      find: (phone) => (phone ? all('[data-tour="mapa"]') : [...document.querySelectorAll<HTMLElement>('.topmenu button')].filter((b) => rendered(b) && b.querySelector('.icon-sq.num')))
    },
    {
      title: t('Ajustes'), route: 'ajustes', text: t('Las cuentas, la apariencia, el móvil, qué hacer tras un reinicio… y esta guía, para repetirla.'),
      phoneText: t('En «Más», Ajustes: las cuentas, la apariencia, qué hacer tras un reinicio… y esta guía, para repetirla.'),
      find: (phone) => (phone ? navButton('mas') : navButton('ajustes'))
    },
    { title: t('Listo'), text: t('Lo que gasta tu uso es el trabajo de los Claude, y la app está para que gastes menos. Si algo no se entiende, pregúntaselo al Asistente.') }
  ]
}

interface Box { top: number; left: number; width: number; height: number; step?: number }
const same = (a?: Box, b?: Box) => Boolean(a && b && Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5)
const menuBottom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-bottom')) || 0

/** Where the lit part is now, kept inside the window (and under the bars for what lives in the page). */
function measure(els: HTMLElement[]): Box | undefined {
  if (!els.length) return undefined
  const bars = menuBottom()
  const rs = els.map((e) => { const r = e.getBoundingClientRect(); const floor = e.closest('main') ? bars : 0; return { top: Math.max(r.top, floor), left: r.left, bottom: Math.min(r.bottom, window.innerHeight), right: r.right } })
  const top = Math.min(...rs.map((r) => r.top)); const left = Math.min(...rs.map((r) => r.left))
  const bottom = Math.max(...rs.map((r) => r.bottom)); const right = Math.max(...rs.map((r) => r.right))
  const pad = 6
  const L = Math.max(4, left - pad); const T = Math.max(4, top - pad)
  const R = Math.min(window.innerWidth - 4, right + pad); const B = Math.min(window.innerHeight - 4, bottom + pad)
  if (R - L < 8 || B - T < 8) return undefined // scrolled away entirely: the card goes to the middle meanwhile
  return { top: T, left: L, width: R - L, height: B - T }
}

/** Out of sight (above, below, or clipped by a row that slides sideways): brought into it. */
function bringIntoSight(el: HTMLElement, smooth: boolean) {
  const r = el.getBoundingClientRect()
  let clipped = r.top < (el.closest('main') ? menuBottom() : 0) || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth
  for (let p = el.parentElement; p && !clipped; p = p.parentElement) {
    const s = getComputedStyle(p)
    if (!/(auto|scroll|hidden)/.test(s.overflowX + s.overflowY)) continue
    const q = p.getBoundingClientRect()
    if (r.left < q.left - 1 || r.right > q.right + 1 || r.top < q.top - 1 || r.bottom > q.bottom + 1) clipped = true
  }
  if (!clipped) return
  // A part taller than the window (the map) from its top; anything else to the middle.
  el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? 'start' : 'center', inline: 'center', behavior: smooth ? 'smooth' : 'auto' })
}

export function Tour() {
  const { state, go, route } = useStore()
  const phone = usePhone() || window.pmc?.platform === 'remote'
  const [i, setI] = useState<number>()
  const [run, setRun] = useState(0)
  const [box, setBox] = useState<Box>()
  const [size, setSize] = useState({ w: 360, h: 220 })
  const card = useRef<HTMLDivElement>(null)
  const sizeRef = useRef(size)
  sizeRef.current = size
  const ptrRef = useRef<{ i: number; fx: number; fy: number; x: number; y: number } | undefined>(undefined)
  const reduce = state?.settings.reduceMotion === 'on' || (state?.settings.reduceMotion !== 'off' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  // The steps that apply, decided when the guide starts (the «Más» step only with «Lo esencial»).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => steps().filter((s) => !s.when || s.when()), [run])
  // The first time on a new install (a PC with one project at most, Primeros pasos not hidden); never twice.
  useEffect(() => {
    if (!state || i !== undefined) return
    if (!state.settings.tourDone && !state.settings.firstRunDone && state.projects.length <= 1) { go('inicio'); setRun((n) => n + 1); setI(0) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(state)])
  useEffect(() => {
    const f = () => { go('inicio'); setRun((n) => n + 1); setI(0) }
    window.addEventListener('pmc-tour', f)
    return () => window.removeEventListener('pmc-tour', f)
  }, [go])
  const step = i === undefined ? undefined : list[i]
  // Follow what it explains on every frame while the guide is open: the screen may scroll, still be drawing, change size
  // or slide; a part drawn again (a new element) is looked for again.
  useLayoutEffect(() => {
    if (!step) return
    let els = step.find?.(phone) ?? []
    let frame = 0
    let tries = 0
    let last: Box | undefined
    if (els[0]) bringIntoSight(els[0], !reduce)
    const tick = () => {
      if (step.find && (!els.length || !els.every((e) => e.isConnected))) {
        // Not there yet (the screen is still drawing): looked for again every few frames.
        if (tries++ % 10 === 0) { els = step.find(phone); if (els[0]) bringIntoSight(els[0], !reduce) }
      }
      const b = measure(els)
      // Which step it belongs to: the pointer of a new step must not aim at the previous step's part.
      if (!(b === last || same(b, last))) { last = b; setBox(b ? { ...b, step: i } : undefined) }
      const c = card.current
      if (c && (Math.abs(c.offsetWidth - sizeRef.current.w) > 1 || Math.abs(c.offsetHeight - sizeRef.current.h) > 1)) setSize({ w: c.offsetWidth, h: c.offsetHeight })
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, phone, run])
  useEffect(() => {
    if (i === undefined) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft' && i > 0) setI(i - 1) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  // Not in the always-on-top window of the dock: only the main window explains the app.
  if (!step || i === undefined || route === 'flotante') return null
  const end = () => { setI(undefined); setBox(undefined); document.querySelector('main.content')?.scrollTo({ top: 0 }); if (!state?.settings.tourDone) void api('setSettings', { tourDone: true }).catch(() => undefined) }
  const next = () => (i + 1 < list.length ? setI(i + 1) : end())

  // Where the card goes: under what it lights up if it fits, above, to a side, or inside it at the bottom; always whole
  // inside the window. Its real size (measured) decides, not a guess.
  const vw = window.innerWidth, vh = window.innerHeight, M = 12, GAP = 16
  const W = Math.min(392, vw - 2 * M)
  const H = Math.min(size.h, vh - 2 * M)
  type Side = 'centro' | 'debajo' | 'encima' | 'derecha' | 'izquierda' | 'dentro'
  let side: Side = 'centro'
  let left = (vw - W) / 2, top = (vh - H) / 2
  if (box) {
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2
    const clampX = (x: number) => Math.min(Math.max(M, x), vw - W - M)
    const clampY = (y: number) => Math.min(Math.max(M, y), vh - H - M)
    if (box.top + box.height + GAP + H <= vh - M) { side = 'debajo'; left = clampX(cx - W / 2); top = box.top + box.height + GAP }
    else if (box.top - GAP - H >= M) { side = 'encima'; left = clampX(cx - W / 2); top = box.top - GAP - H }
    else if (box.left + box.width + GAP + W <= vw - M) { side = 'derecha'; left = box.left + box.width + GAP; top = clampY(cy - H / 2) }
    else if (box.left - GAP - W >= M) { side = 'izquierda'; left = box.left - GAP - W; top = clampY(cy - H / 2) }
    else { side = 'dentro'; left = clampX(cx - W / 2); top = clampY(box.top + box.height - H - GAP) }
  }
  // The arrow on the card's edge that faces it, at the height or width of what it points at.
  const arrow: React.CSSProperties | undefined = !box ? undefined
    : side === 'debajo' ? { top: -7, left: Math.min(Math.max(18, box.left + box.width / 2 - left - 7), W - 32) }
    : side === 'encima' ? { bottom: -7, left: Math.min(Math.max(18, box.left + box.width / 2 - left - 7), W - 32) }
    : side === 'derecha' ? { left: -7, top: Math.min(Math.max(18, box.top + box.height / 2 - top - 7), H - 32) }
    : side === 'izquierda' ? { right: -7, top: Math.min(Math.max(18, box.top + box.height / 2 - top - 7), H - 32) }
    : undefined
  // The section's icon and colour; «Más» has its own (it is not a section).
  const nav = step.route ? NAV.find((n) => n.route === step.route) : step.find && step.when ? { icon: LayoutGrid, color: 'var(--accent)' } : undefined
  const Icon = nav?.icon
  // The pointer: from the card to what it lights up (small parts: their middle, where you press; big ones: near the top).
  // Fixed once per step, so the lit part settling or the page scrolling does not start it over again.
  if (box && box.step === i && ptrRef.current?.i !== i) ptrRef.current = { i, fx: left + W / 2, fy: top + 24, x: box.left + Math.min(box.width / 2, 120), y: box.top + Math.min(box.height / 2, 60) }
  const ptr = box && box.step === i && ptrRef.current?.i === i ? ptrRef.current : undefined
  const accounts = (state?.agents ?? []).filter((a) => a.state !== 'baja' && a.state !== 'apartada').slice(0, 6)
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={t('Guía de Mission Control')}>
      {/* Clicks on the app below do nothing while the guide is open: it only explains. */}
      <div className="tour-catch" onClick={(e) => e.stopPropagation()} style={box ? undefined : { background: 'rgb(0 0 0 / 0.55)' }} />
      {box && (
        <motion.div className="tour-light" initial={false} animate={{ top: box.top, left: box.left, width: box.width, height: box.height }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 38 }}>
          {!reduce && <span key={i} className="tour-ring" />}
        </motion.div>
      )}
      {ptr && !reduce && (
        <>
          {/* Its own timing for each thing it does (one shared «times» for keyframes of different lengths did nothing). */}
          <motion.div key={`p${i}`} className="tour-pointer" initial={{ left: ptr.fx, top: ptr.fy, opacity: 0, scale: 1 }} animate={{ left: ptr.x, top: ptr.y, opacity: [0, 1, 1, 0], scale: [1, 1, 0.8, 1] }}
            transition={{ left: { duration: 0.85, delay: 0.3, ease: 'easeInOut' }, top: { duration: 0.85, delay: 0.3, ease: 'easeInOut' }, opacity: { duration: 2.1, delay: 0.3, times: [0, 0.15, 0.85, 1] }, scale: { duration: 0.5, delay: 1.15, times: [0, 0.3, 0.6, 1] } }}>
            <MousePointer2 size={26} fill="white" strokeWidth={1.4} color="#222" />
          </motion.div>
          <motion.div key={`t${i}`} className="tour-tap" style={{ left: ptr.x + 4, top: ptr.y + 4 }} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: [0.3, 1.7], opacity: [0.9, 0] }} transition={{ duration: 0.65, delay: 1.3 }} />
        </>
      )}
      <AnimatePresence mode="wait">
        <motion.div ref={card} key={i} className="tour-card" style={{ width: W, left, top }} initial={{ opacity: 0, y: reduce ? 0 : 10, scale: reduce ? 1 : 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
          {arrow && <span className="tour-arrow" style={arrow} aria-hidden />}
          <div className="tour-head">
            {Icon && <span className="icon-sq flex-none" style={{ background: nav!.color, color: nav!.color === 'var(--yellow)' ? '#3a2a00' : 'white' }}><Icon size={18} strokeWidth={2.3} /></span>}
            <div className="min-w-0 flex-1">
              <div className="t-micro c3">{t('{n} de {total}', { n: i + 1, total: list.length })}</div>
              <div className="t-head" style={{ fontWeight: 700 }}>{step.title}</div>
            </div>
            <button className="btn btn-sm btn-icon btn-ghost flex-none" onClick={end} aria-label={t('Cerrar la guía')}><X size={15} /></button>
          </div>
          {/* The first step: the accounts that will work, one after another. */}
          {i === 0 && accounts.length > 0 && (
            <div className="tour-hello" aria-hidden>
              {accounts.map((a, k) => (
                <motion.span key={a.id} style={{ background: ACCOUNT_COLOR[a.id] }} initial={{ opacity: 0, y: reduce ? 0 : 10, scale: reduce ? 1 : 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: reduce ? 0 : 0.15 + k * 0.09, type: 'spring', stiffness: 380, damping: 20 }}>{a.id.slice(6)}</motion.span>
              ))}
            </div>
          )}
          <div className="t-body c2 mt-2 leading-relaxed">{phone && step.phoneText ? step.phoneText : step.text}</div>
          <div className="tour-bar" aria-hidden><motion.span initial={false} animate={{ width: `${((i + 1) / list.length) * 100}%` }} transition={{ type: 'spring', stiffness: 200, damping: 30 }} /></div>
          <div className="flex items-center gap-2 mt-3">
            {i + 1 < list.length && <button className="btn btn-sm btn-ghost" onClick={end}>{t('Saltar la guía')}</button>}
            <span className="flex-1" />
            {i > 0 && <button className="btn btn-sm" onClick={() => setI(i - 1)}>{t('Anterior')}</button>}
            <button className="btn btn-sm btn-primary" onClick={next}>{i + 1 < list.length ? t('Siguiente') : t('Empezar')}</button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
