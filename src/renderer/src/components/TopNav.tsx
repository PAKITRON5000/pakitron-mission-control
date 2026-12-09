import { motion, AnimatePresence } from 'motion/react'
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, FolderOpen, LayoutGrid, Palette, Plus, Settings2, Smartphone, Trash2 } from 'lucide-react'
import { t } from '../../../core/i18n'
import { moveTab, tabGroups, tabOrder } from '../../../core/tabs'
import { useStore, type Route } from '../lib/store'
import { api } from '../lib/api'
import { NAV, type NavGroup } from './Sidebar'
import { SPRING, ACCOUNT_COLOR, STATE_META, accLabel } from './ui'

/**
 * EV83 (Decidir #127, the user: «es clave tener pestañas arriba y poder moverte rápido entre proyectos estés donde estés»):
 * one tab per project, always in sight, with its colour and what waits in it. Changing tab keeps the screen you are on.
 */
export function ProjectTabs() {
  const { state, toast } = useStore()
  // EV218: right click (or a long press on the phone) on a tab opens its menu; a group's name folds its tabs.
  const [menu, setMenu] = useState<{ id: string; x: number; y: number }>()
  const [folded, setFolded] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(FOLD_KEY) ?? '[]') } catch { return [] } })
  const press = useRef<{ timer: number; fired: boolean }>(undefined)
  if (!state) return null
  const tabs = tabOrder(state.projects)
  const gk = (p: { group?: string }) => p.group?.trim() ?? ''
  const fold = (g: string) => {
    const next = folded.includes(g) ? folded.filter((x) => x !== g) : [...folded, g]
    setFolded(next)
    try { localStorage.setItem(FOLD_KEY, JSON.stringify(next)) } catch { /* private window: it only lasts this time */ }
  }
  const endPress = () => { if (press.current && !press.current.fired) { window.clearTimeout(press.current.timer); press.current = undefined } }
  return (
    <div className="no-drag flex items-end gap-1 min-w-0 overflow-x-auto self-end h-full" style={{ scrollbarWidth: 'none' }} role="tablist" aria-label={t('Proyectos')}>
      {tabs.map((p, i) => {
        const on = p.id === state.activeProjectId
        const x = state.pending?.[p.id]
        const g = gk(p)
        const first = g !== '' && (i === 0 || gk(tabs[i - 1]) !== g)
        const shut = g !== '' && folded.includes(g)
        const inGroup = shut ? tabs.filter((q) => gk(q) === g) : []
        return (
          <Fragment key={p.id}>
          {first && (
            <button className="tab-group flex-none" onClick={() => fold(g)} aria-expanded={!shut} title={shut ? t('Enseñar las pestañas de «{g}»', { g }) : t('Plegar las pestañas de «{g}»', { g })}>
              {shut ? <ChevronRight size={12} /> : <ChevronDown size={12} />}<span className="truncate max-w-[120px]">{g}</span>
              {shut && <span className="c3 num">{inGroup.length}</span>}
              {shut && inGroup.some((q) => state.pending?.[q.id]?.decisions) ? <span className="dot" style={{ background: 'var(--red)' }} /> : null}
            </button>
          )}
          {(!shut || on) && (
          <button role="tab" aria-selected={on} title={t('{root}\nClic derecho: renombrar, color, grupo, quitar…', { root: p.root })}
            onClick={() => { if (press.current?.fired) { press.current = undefined; return } if (!on) void api('setActiveProject', p.id) }}
            onContextMenu={(e) => { e.preventDefault(); setMenu({ id: p.id, x: e.clientX, y: e.clientY }) }}
            onPointerDown={(e) => {
              press.current = undefined
              if (e.pointerType === 'mouse') return
              const el = e.currentTarget
              press.current = { fired: false, timer: window.setTimeout(() => { const r = el.getBoundingClientRect(); press.current = { timer: 0, fired: true }; setMenu({ id: p.id, x: r.left, y: r.bottom + 6 }) }, 480) }
            }}
            onPointerUp={endPress} onPointerLeave={endPress} onPointerCancel={endPress}
            className="proj-tab relative flex items-center gap-1.5 min-[1200px]:gap-2 px-2.5 min-[1200px]:px-3.5 border-0 min-w-0"
            // EV106: in a narrow window every tab stays in sight, the others shrinking first (their name with «…»).
            style={{ height: 40, borderRadius: '12px 12px 0 0', background: on ? 'var(--bg)' : 'transparent', color: on ? 'var(--label)' : 'var(--label-2)', fontWeight: on ? 700 : 560, flex: on ? '0 0.2 auto' : '0 1 auto', minWidth: on ? 110 : 96 }}>
            {on && <motion.span layoutId="tab-top" transition={SPRING} className="absolute left-2 right-2 top-0 rounded-b" style={{ height: 3, background: p.color }} />}
            <span className="dot flex-none" style={{ background: p.color, boxShadow: on ? `0 0 8px ${p.color}` : undefined }} />
            <span className="truncate min-w-0 max-w-[200px]">{p.name}</span>
            {x?.decisions ? <span className="pill num" style={{ background: 'var(--red)', color: 'white', height: 18, padding: '0 6px' }} title={t('Preguntas en Decidir')}>{x.decisions}</span> : null}
            {x?.review ? <span className="pill num" style={{ background: 'var(--orange)', color: 'white', height: 18, padding: '0 6px' }} title={t('Tareas para revisar')}>{x.review}</span> : null}
            {x?.comments ? <span className="pill num" style={{ background: 'var(--yellow)', color: '#3a2a00', height: 18, padding: '0 6px' }} title={t('Correcciones en Revisar')}>{x.comments}</span> : null}
          </button>
          )}
          </Fragment>
        )
      })}
      <button className="btn btn-sm btn-icon btn-ghost flex-none mb-1.5" title={t('Añadir proyecto')} onClick={() => void api<any>('addProject').then((r) => r && toast(t('Proyecto añadido: {name}', { name: r.name })))}><Plus size={14} /></button>
      {menu && createPortal(<TabMenu key={menu.id + menu.x} {...menu} onClose={() => setMenu(undefined)} />, document.body)}
    </div>
  )
}

const FOLD_KEY = 'pmc:tab-groups-folded'
const TAB_COLORS = ['#FF6B8B', '#FF453A', '#FF9F0A', '#FFD60A', '#30D158', '#64D2FF', '#0A84FF', '#5E5CE6', '#BF5AF2', '#8E8E93']

/** EV218: a project tab's menu: its name, colour, group and place, its folder and settings, and taking it out. */
function TabMenu({ id, x, y, onClose }: { id: string; x: number; y: number; onClose: () => void }) {
  const { state, toast, refresh, go } = useStore()
  const p = state?.projects.find((q) => q.id === id)
  const [name, setName] = useState(p?.name ?? '')
  const [newGroup, setNewGroup] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState({ left: x, top: y })
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect()
    if (r) setAt({ left: Math.max(12, Math.min(x, window.innerWidth - r.width - 12)), top: Math.max(12, Math.min(y, window.innerHeight - r.height - 12)) })
  }, [x, y])
  useEffect(() => {
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element)?.closest?.('.tab-menu')) onClose() }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', close)
    window.addEventListener('resize', onClose)
    window.addEventListener('hashchange', onClose)
    return () => { window.removeEventListener('pointerdown', close, true); window.removeEventListener('keydown', close); window.removeEventListener('resize', onClose); window.removeEventListener('hashchange', onClose) }
  }, [onClose])
  if (!state || !p) return null
  const save = async (patch: Record<string, unknown>, done?: string) => {
    try { await api('updateProject', p.id, patch); await refresh(); if (done) toast(done) } catch (e) { toast((e as Error).message) }
  }
  const rename = () => { const n = name.trim(); if (n && n !== p.name) void save({ name: n }, t('Ahora se llama «{n}»', { n })) }
  const setGroup = (g: string) => { void save({ group: g },g ? t('«{name}» va en el grupo «{g}»', { name: p.name, g }) : t('«{name}» ya no va en ningún grupo', { name: p.name })); onClose() }
  const move = (dir: -1 | 1) => {
    const m = moveTab(state.projects, p.id, dir)
    if (!m) return
    void Promise.all(state.projects.filter((q) => q.order !== m.get(q.id)).map((q) => api('updateProject', q.id, { order: m.get(q.id) }))).then(() => refresh())
  }
  const remove = async () => {
    if (!window.confirm(t('¿Quitar «{name}» de Mission Control?\n\nOlvida sus tareas, su historia, su galería y sus ajustes (antes hace una copia de sus datos). La carpeta {root} se queda donde está.', { name: p.name, root: p.root }))) return
    onClose()
    try { await api('removeProject', p.id, false); await refresh(); toast(t('{name} quitado de Mission Control: la carpeta sigue en su sitio', { name: p.name })) } catch (e) { toast((e as Error).message) }
  }
  const groups = tabGroups(state.projects)
  const mine = p.group?.trim() ?? ''
  return (
    <motion.div ref={ref} role="menu" className="more-menu tab-menu" style={{ top: at.top, left: at.left }} initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.16 }}>
      <div className="tab-menu-sec">
        <div className="t-micro c3 mb-1">{t('Nombre')}</div>
        <div className="flex gap-1.5">
          <input className="field flex-1 min-w-0" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { rename(); onClose() } }} aria-label={t('Nombre del proyecto')} />
          <button className="btn btn-sm" disabled={!name.trim() || name.trim() === p.name} onClick={() => { rename(); onClose() }}><Check size={13} /> {t('Guardar')}</button>
        </div>
      </div>
      <div className="tab-menu-sec">
        <div className="t-micro c3 mb-1.5">{t('Color')}</div>
        <div className="flex flex-wrap gap-1.5">
          {TAB_COLORS.map((c) => <button key={c} className="tab-swatch" style={{ background: c, boxShadow: c.toLowerCase() === p.color.toLowerCase() ? `0 0 0 2px var(--bg-elev), 0 0 0 4px ${c}` : undefined }} onClick={() => void save({ color: c })} aria-label={t('Color {c}', { c })} />)}
        </div>
      </div>
      <div className="tab-menu-sec">
        <div className="t-micro c3 mb-1.5">{t('Grupo')}</div>
        <div className="flex flex-wrap gap-1.5">
          <button className={`chip ${mine === '' ? 'on' : ''}`} onClick={() => setGroup('')}>{t('Sin grupo')}</button>
          {groups.map((g) => <button key={g} className={`chip ${mine === g ? 'on' : ''}`} onClick={() => setGroup(g)}>{g}</button>)}
        </div>
        <div className="flex gap-1.5 mt-1.5">
          <input className="field flex-1 min-w-0" placeholder={t('Grupo nuevo, p. ej. Juegos')} value={newGroup} onChange={(e) => setNewGroup(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && newGroup.trim()) setGroup(newGroup.trim()) }} aria-label={t('Grupo nuevo')} />
          <button className="btn btn-sm" disabled={!newGroup.trim()} onClick={() => setGroup(newGroup.trim())}><Plus size={13} /> {t('Crear')}</button>
        </div>
      </div>
      <div className="tab-menu-sec flex gap-1.5">
        <button className="btn btn-sm flex-1" disabled={!moveTab(state.projects, p.id, -1)} onClick={() => move(-1)}><ArrowLeft size={13} /> {t('Mover a la izquierda')}</button>
        <button className="btn btn-sm flex-1" disabled={!moveTab(state.projects, p.id, 1)} onClick={() => move(1)}>{t('A la derecha')} <ArrowRight size={13} /></button>
      </div>
      <button className="more-item" onClick={() => { onClose(); void api('openPath', p.root) }}><FolderOpen size={15} /> <span className="t-body">{t('Abrir su carpeta')}</span></button>
      <button className="more-item" onClick={() => { onClose(); void api('setActiveProject', p.id).then(() => go('ajustes', 'proyecto')) }}><Settings2 size={15} /> <span className="t-body">{t('Ajustes del proyecto')}</span></button>
      <button className="more-item" style={{ color: 'var(--red)' }} onClick={() => void remove()}><Trash2 size={15} /> <span className="t-body">{t('Quitar de Mission Control…')}</span></button>
    </motion.div>
  )
}

/** Ctrl+1…9 open the first nine sections of the menu (EV69). */
const shortcut = (route: Route) => { const i = NAV.filter((x) => x.group !== 'ajustes').findIndex((x) => x.route === route); return i >= 0 && i < 9 ? `Ctrl+${i + 1}` : '' }

const GROUP_LABEL: Record<NavGroup, string> = { tuyo: '', get claude() { return t('Los Claude') }, get proyecto() { return t('Proyecto') }, ajustes: '' }

/** 17-11: the six the user named as the main ones, in this order; everything else goes to «Más» in «Lo esencial». */
export const ESSENTIAL: Route[] = ['inicio', 'decisiones', 'revisiones', 'chats', 'tareas', 'relevos']
const order = (r: Route) => { const i = ESSENTIAL.indexOf(r); return i < 0 ? 99 : i }
/** What each section in «Más» is for, in one line (from each screen's own heading). */
export const NAV_HINT: Partial<Record<Route, () => string>> = {
  asistente: () => t('Pregúntale lo que quieras de tus proyectos; contesta sin gastar uso'),
  proximo: () => t('Qué hará cada Claude en este proyecto y quién está dónde'),
  agentes: () => t('Tus cuentas de Claude: qué hacen y cuánto uso les queda'),
  skills: () => t('Lo que saben hacer los Claude y lo que les iría bien'),
  galeria: () => t('Las imágenes, vídeos y sonidos del proyecto'),
  cronologia: () => t('Qué ha pasado en el proyecto, día a día'),
  integracion: () => t('Las copias donde trabaja cada Claude y lo que falta unir'),
  memoria: () => t('Lo que los Claude de este proyecto no deben olvidar')
}

/** «Más» (17-11): the other sections, each with what it is for, and the switch back to the full bar. */
function MoreMenu() {
  const { state, route, go } = useStore()
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const [at, setAt] = useState<{ top: number; left: number }>()
  useEffect(() => {
    if (!open) return
    const r = btn.current?.getBoundingClientRect()
    if (r) setAt({ top: r.bottom + 8, left: Math.max(12, Math.min(r.left, window.innerWidth - 372)) })
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element)?.closest?.('.more-menu, .more-btn')) setOpen(false) }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', close)
    window.addEventListener('resize', close as () => void)
    return () => { window.removeEventListener('pointerdown', close, true); window.removeEventListener('keydown', close); window.removeEventListener('resize', close as () => void) }
  }, [open])
  if (!state) return null
  const rest = NAV.filter((n) => !ESSENTIAL.includes(n.route) && n.group !== 'ajustes')
  const inRest = rest.some((n) => n.route === route)
  return (
    <>
      <button ref={btn} className={`topmenu-item more-btn ${open || inRest ? 'on' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" title={t('El resto de apartados, con lo que es cada uno')}>
        {(open || inRest) && <motion.span layoutId="menu-on" transition={SPRING} className="absolute inset-0 rounded-[12px]" style={{ background: 'var(--fill-2)' }} />}
        <span className="icon-sq relative" style={{ background: 'var(--fill-2)', color: 'var(--label)' }}><LayoutGrid size={17} strokeWidth={2.3} /></span>
        <span className="relative topmenu-text">{t('Más')}</span>
      </button>
      {createPortal(<AnimatePresence>
        {open && at && (
          <motion.div role="menu" className="more-menu" style={{ top: at.top, left: at.left }} initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
            {rest.map((n, k) => {
              const I = n.icon
              return (
                <motion.button key={n.route} role="menuitem" className={`more-item ${route === n.route ? 'on' : ''}`} onClick={() => { setOpen(false); go(n.route) }} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.02 * k, duration: 0.14 }}>
                  <span className="icon-sq flex-none" style={{ background: n.color, color: 'white' }}><I size={16} strokeWidth={2.3} /></span>
                  <span className="min-w-0 text-left"><b className="t-body block">{n.label}</b><span className="t-small c2 block">{NAV_HINT[n.route]?.()}</span></span>
                </motion.button>
              )
            })}
            <button className="more-all t-small" onClick={() => { setOpen(false); void api('setSettings', { menuMode: 'completo' }) }}>{t('Ver todos los apartados en la barra')}</button>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  )
}

/** The sections, in a row under the tabs, grouped like the old sidebar; the accounts in use at the right. */
export function SectionMenu() {
  const { state, route, param, go, setAgentOpen } = useStore()
  const strip = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)
  // When the sections do not fit in one row they go to two, all in sight (13-11, capture at 900 px: Cuentas to Memoria
  // were hidden past the edge of a row that only scrolled with the mouse wheel, and nothing said they were there). Each
  // section keeps its width either way, and the sum is taken the same way in both, so it never flips back and forth. In
  // two rows the accounts, Temas and Ajustes flow at the end of the second (at 900 px they took a third of the row and
  // the sections needed three).
  const [wrap, setWrap] = useState(false)
  useLayoutEffect(() => {
    const nav = bar.current
    if (!nav) return
    const check = () => {
      const items = [...nav.querySelectorAll('.topmenu-scroll .topmenu-item, .topmenu-scroll .topmenu-sep')] as HTMLElement[]
      const right = nav.lastElementChild as HTMLElement | null
      const need = items.reduce((w, g) => w + g.offsetWidth, 0) + 4 * items.length + (right?.offsetWidth ?? 0)
      setWrap(need > nav.clientWidth - 24 + 1)
      // Where the menu ends, for what floats under it (the assistant's panel).
      document.documentElement.style.setProperty('--menu-bottom', `${Math.round(nav.getBoundingClientRect().bottom)}px`)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(nav)
    return () => ro.disconnect()
  }, [Boolean(state)])
  // The section on screen is always in sight in the row, even when the window is narrow and the row scrolls.
  useEffect(() => { strip.current?.querySelector('.topmenu-item.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [route, Boolean(state)])
  if (!state) return null
  const allDecisions = Object.values(state.pending ?? {}).reduce((n, x) => n + x.decisions, 0)
  const badge: Partial<Record<Route, number>> = { tareas: state.summary?.tasks.review || undefined, revisiones: state.commentsToReview || undefined, decisiones: allDecisions || undefined }
  const groups: NavGroup[] = ['tuyo', 'claude', 'proyecto']
  // 17-11 (the user: «me gusta que esté todo a la vista, pero me da cosa que la gente se abrume… chat, inicio, relevo,
  // decidir, revisar y tareas»): «Lo esencial» shows those six and «Más» with the rest, each with what it is for; «Todo»
  // is the full bar of always. A new install starts with «Lo esencial» (set by the app on its first start).
  const essential = (state.settings.menuMode ?? 'completo') === 'esencial'
  const item = (n: (typeof NAV)[number]) => {
    const I = n.icon
    const on = route === n.route
    return (
      <button key={n.route} className={`topmenu-item ${on ? 'on' : ''}`} onClick={() => go(n.route)} aria-current={on ? 'page' : undefined} title={shortcut(n.route) ? `${n.label} · ${shortcut(n.route)}` : n.label}>
        {on && <motion.span layoutId="menu-on" transition={SPRING} className="absolute inset-0 rounded-[12px]" style={{ background: 'var(--fill-2)' }} />}
        <span className="icon-sq relative" style={{ background: n.color, color: n.color === 'var(--yellow)' ? '#3a2a00' : 'white', boxShadow: on ? `0 3px 10px color-mix(in srgb, ${n.color} 45%, transparent)` : undefined }}><I size={17} strokeWidth={2.3} /></span>
        <span className="relative topmenu-text">{n.label}</span>
        {badge[n.route] ? <span className="topmenu-badge pill num">{badge[n.route]}</span> : null}
      </button>
    )
  }
  // In «Lo esencial», a secondary section open now stays in the bar while it is open (so you always see where you are).
  const shown = NAV.filter((n) => ESSENTIAL.includes(n.route) || (n.group !== 'ajustes' && n.route === route)).sort((a, b) => order(a.route) - order(b.route))
  return (
    <nav ref={bar} className={`topmenu no-drag${wrap ? ' wrap' : ''}`} aria-label={t('Apartados')}>
      {/* EV106: only the sections scroll when the window is narrow; the accounts, Personalizar and Ajustes stay in sight. */}
      <div ref={strip} className="topmenu-scroll" onWheel={(e) => { const el = e.currentTarget; if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) el.scrollLeft += e.deltaY }}>
      {essential ? (
        <div className="flex items-center gap-0.5 flex-none">
          {shown.map(item)}
          <MoreMenu />
        </div>
      ) : groups.map((g, gi) => (
        <div key={g} className="flex items-center gap-0.5 flex-none">
          {gi > 0 && <span className="topmenu-sep" aria-hidden />}
          {GROUP_LABEL[g] && <span className="topmenu-label">{GROUP_LABEL[g]}</span>}
          {NAV.filter((n) => n.group === g).map(item)}
        </div>
      ))}
      </div>
      <div className="flex items-center gap-1.5 flex-none pr-1 pl-2">
        {/* EV126: an account with no session on this PC (the empty slot of a new PC) is not a Claude yet. */}
        {state.agents.filter((a) => a.state !== 'baja' && a.state !== 'apartada' && (a.identity.hasLogin || a.sessions.length > 0)).map((a) => (
          <button key={a.id} className="relative border-0 bg-transparent p-0" onClick={() => setAgentOpen(a.id)} title={`${accLabel(a.id)} · ${STATE_META[a.state].label}`}>
            <span className="icon-sq num" style={{ background: ACCOUNT_COLOR[a.id], width: 32, height: 32, borderRadius: 10, fontSize: 14, fontWeight: 760 }}>{a.id.slice(6)}</span>
            <span className={`absolute -right-[2px] -bottom-[2px] w-[11px] h-[11px] rounded-full ${a.state === 'trabajando' ? 'live-dot' : ''}`} style={{ background: STATE_META[a.state].color, color: STATE_META[a.state].color, boxShadow: '0 0 0 2px var(--chrome)' }} />
          </button>
        ))}
        <span className="topmenu-sep" aria-hidden />
        {/* EV87: the themes one click away (the user, 13-11: «¿y dónde se cambia de tema?»): Ajustes opens on Apariencia. */}
        <button className="topmenu-item" onClick={() => { go('ajustes', 'general'); setTimeout(() => document.getElementById('apariencia')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }} title={t('Tamaño de letra y temas (Ctrl + / Ctrl − cambian el tamaño)')}><span className="icon-sq relative" style={{ background: 'var(--fill-2)', color: 'var(--label)' }}><Palette size={17} /></span><span className="relative topmenu-text">{t('Temas')}</span></button>
        {/* EV158 (the user, 14-11: «volver a darme las instrucciones en algún sitio que lo lea claro… que no recuerdo el link»): the phone's link, QR and steps one click away. */}
        <button className={`topmenu-item ${route === 'ajustes' && param === 'avisos' ? 'on' : ''}`} onClick={() => go('ajustes', 'avisos')} title={t('Abrir Mission Control en el móvil: su enlace, el código QR y los pasos')}><span className="icon-sq relative" style={{ background: 'var(--fill-2)', color: 'var(--label)' }}><Smartphone size={17} /></span><span className="relative topmenu-text">{t('Móvil')}</span></button>
        {NAV.filter((n) => n.group === 'ajustes').map((n) => {
          const I = n.icon
          return <button key={n.route} className={`topmenu-item ${route === n.route ? 'on' : ''}`} onClick={() => go(n.route)} title={n.label}><span className="icon-sq relative" style={{ background: 'var(--fill-2)', color: 'var(--label)' }}><I size={17} /></span><span className="relative topmenu-text">{n.label}</span></button>
        })}
      </div>
    </nav>
  )
}
