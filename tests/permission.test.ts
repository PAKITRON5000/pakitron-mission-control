// 17-11: the user's standing permission, put from the app (Primeros pasos, Ajustes) instead of a script in the source folder.
import { describe, it, expect } from 'vitest'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addPermission, hasPermission, permissionText } from '../src/core/permission'

const dir = () => mkdtempSync(join(tmpdir(), 'pmc-permiso-'))

describe('permiso permanente desde la app', () => {
  it('lo pone una vez al final de lo que había, con copia, y sin tocar el resto', () => {
    const d = dir()
    writeFileSync(join(d, 'CLAUDE.md'), '# Mis notas\r\nAlgo mío.\r\n')
    expect(hasPermission(d)).toBe(false)
    expect(addPermission(d)).toBe('puesto')
    const out = readFileSync(join(d, 'CLAUDE.md'), 'utf8')
    expect(out.startsWith('# Mis notas\r\nAlgo mío.\r\n\r\n# Permiso permanente del usuario\r\n')).toBe(true)
    expect(out).not.toMatch(/[^\r]\n/) // the file's own line ends kept
    expect(readFileSync(join(d, 'CLAUDE.md.bak-permiso'), 'utf8')).toBe('# Mis notas\r\nAlgo mío.\r\n')
    expect(hasPermission(d)).toBe(true)
    expect(addPermission(d)).toBe('ya')
    expect(readFileSync(join(d, 'CLAUDE.md'), 'utf8')).toBe(out)
  })

  it('una cuenta sin CLAUDE.md: lo crea, sin copia', () => {
    const d = dir()
    expect(addPermission(d)).toBe('puesto')
    expect(readFileSync(join(d, 'CLAUDE.md'), 'utf8')).toBe(permissionText() + '\n')
    expect(existsSync(join(d, 'CLAUDE.md.bak-permiso'))).toBe(false)
  })

  it('reconoce el que ya está puesto en inglés y lo que pide confirmar sigue ahí', () => {
    const d = dir()
    writeFileSync(join(d, 'CLAUDE.md'), "# The user's standing permission\nYou have my permission…\n")
    expect(hasPermission(d)).toBe(true)
    expect(addPermission(d)).toBe('ya')
    expect(permissionText()).toMatch(/borrar o sobrescribir trabajo que no se pueda recuperar, publicar algo fuera de este PC, gastar dinero/)
  })

  it('una carpeta de cuenta que no existe: error, nada escrito', () => {
    expect(() => addPermission(join(dir(), 'no-esta'))).toThrow()
  })
})
