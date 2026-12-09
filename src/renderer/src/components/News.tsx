import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Sparkles } from 'lucide-react'
import { t } from '../../../core/i18n'
import { useStore } from '../lib/store'
import { api } from '../lib/api'

/** What changed, in plain words, for the window after updating. Only the last version's: the rest is on GitHub. */
const NEWS: { title: () => string; text: () => string }[] = [
  { title: () => t('Galería sin saltos'), text: () => t('Al pasar de una foto a otra ya no se montan unas encima de otras: la siguiente sale ya encajada en la pantalla.') },
  { title: () => t('Zoom con dos dedos'), text: () => t('En el móvil, pellizca una foto para acercarla, arrástrala para moverte y toca dos veces para volver. En el PC, la rueda del ratón o doble clic.') },
  { title: () => t('Tus pestañas, a tu manera'), text: () => t('Clic derecho en una pestaña de proyecto (en el móvil, mantenla pulsada): cambiarle el nombre o el color, moverla, meterla en un grupo o quitarla. El nombre de un grupo pliega sus pestañas.') },
  { title: () => t('Cada encargo en su proyecto'), text: () => t('Al abrir un chat nuevo eliges para qué proyecto es. Y si pides algo de otro proyecto a un Claude, lo abre él mismo en el proyecto que toca.') }
]

/**
 * EV210 (the user, 17-11: «una pestaña como de aviso al entrar por primera vez tras el update… que salga en el centro con
 * una animación bonita y que la lean y la tengan que cerrar»): once per version, after updating (not on a new install,
 * which gets the guide), in the middle; it closes only with its button.
 */
export function News() {
  const { state } = useStore()
  const [ver, setVer] = useState<string>()
  useEffect(() => { void api<{ current: string; capture?: boolean }>('updateInfo').then((r) => { if (r?.current && !r.capture) setVer(r.current) }).catch(() => undefined) }, [])
  const s = state?.settings
  const show = Boolean(ver && s && (s.tourDone || s.firstRunDone) && s.newsSeen !== ver)
  const close = () => { if (ver) void api('setSettings', { newsSeen: ver }).catch(() => undefined) }
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="news-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="news-title" className="news-card"
            initial={{ opacity: 0, y: 28, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
            <div className="flex items-center gap-3 mb-4">
              <motion.span className="news-icon" initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.15 }}><Sparkles size={22} /></motion.span>
              <div className="min-w-0">
                <div className="t-micro c3">{t('Versión {v}', { v: ver })}</div>
                <h2 id="news-title" className="t-title" style={{ margin: 0 }}>{t('Novedades')}</h2>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              {NEWS.map((n, i) => (
                <motion.div key={i} className="news-item" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.07 }}>
                  <b className="t-body block">{n.title()}</b>
                  <span className="t-small c2">{n.text()}</span>
                </motion.div>
              ))}
            </div>
            <div className="t-small c3 mt-4">{t('Tus proyectos, tareas y ajustes siguen igual: la actualización no toca tus datos.')}</div>
            <button className="btn btn-primary w-full mt-4" style={{ height: 40 }} onClick={close}>{t('Entendido')}</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
