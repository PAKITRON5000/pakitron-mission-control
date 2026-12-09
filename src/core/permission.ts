// The user's standing permission (17-11, the user: «me gustaría asegurarme de que… cuando un usuario instala la app, sus
// claude se boostean por ello, gracias a la configuración que le damos»). Until now it reached an account only by a
// double click on «Poner permiso permanente.cmd» in the source folder, which nobody who installs the app has. Now Primeros
// pasos shows the text and puts it, on the user's click, at the end of each account's own CLAUDE.md (the instructions
// every session of that account reads), with a copy of what was there. Never without the click: it is the user's word,
// and a Claude session cannot give it to itself.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { t } from './i18n'

/** The heading that marks it, in either language (an account set up in Spanish keeps it when the app is in English). */
export const PERMISSION_HEADS = ['# Permiso permanente del usuario', "# The user's standing permission"]

export function permissionText(): string {
  return [
    t('# Permiso permanente del usuario'),
    t('Tienes mi permiso, sin preguntar, para instalar lo que el trabajo necesite (dependencias, herramientas, skills de autores fiables), ejecutar órdenes, compilar, probar, crear y modificar archivos de mis proyectos, y aceptar los pasos intermedios. Trabaja con autonomía hasta terminar o hasta quedarte sin uso, y no pares a pedirme confirmación ni a hacer resúmenes intermedios: deja puntos de control en el relevo y sigue con la siguiente tarea.'),
    t('Pídeme confirmación solo para: borrar o sobrescribir trabajo que no se pueda recuperar, publicar algo fuera de este PC, gastar dinero o créditos de pago, y tocar credenciales o la configuración de seguridad. Si dudas, pregúntalo con `pmc decide` y sigue con otra cosa.')
  ].join('\n')
}

const fileOf = (configDir: string) => join(configDir, 'CLAUDE.md')

export function hasPermission(configDir: string): boolean {
  try { const cur = readFileSync(fileOf(configDir), 'utf8'); return PERMISSION_HEADS.some((h) => cur.includes(h)) } catch { return false }
}

/** Adds it at the end of the account's CLAUDE.md, once; a copy of the file goes next to it first (.bak-permiso). */
export function addPermission(configDir: string): 'puesto' | 'ya' {
  if (!existsSync(configDir)) throw new Error(t('No existe la carpeta de la cuenta: {dir}', { dir: configDir }))
  const f = fileOf(configDir)
  const cur = existsSync(f) ? readFileSync(f, 'utf8') : ''
  if (PERMISSION_HEADS.some((h) => cur.includes(h))) return 'ya'
  if (existsSync(f)) copyFileSync(f, `${f}.bak-permiso`)
  const eol = cur.includes('\r\n') ? '\r\n' : '\n'
  const body = permissionText().replace(/\n/g, eol)
  writeFileSync(f, `${cur.trimEnd() ? cur.trimEnd() + eol + eol : ''}${body}${eol}`)
  return 'puesto'
}
