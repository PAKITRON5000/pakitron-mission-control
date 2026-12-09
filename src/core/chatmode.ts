// Each chat's own mode (the user, 24-11: «molaría añadir … "abrir chat autónomo" y que ahí todo lo que le pida sí fuerce
// a Mission Control a seguir, pero que haya otra opción de "abrir chat aquí" que no sea autónomo para poder hacer
// peticiones sueltas y cuando termine el chat que Mission Control no le obligue a seguir»). The app gives every Claude it
// opens its mode in the environment; the stop hook (`pmc hook`) runs inside that Claude, so it reads it there.
//   suelto   — a one-off request: when it is done, the chat may end its turn (no queue, no wheel, no other project).
//   autonomo — works its own folder's queue until the limit cuts it, even with the general switch off.
// Without a mode (a window opened by hand, or one opened before this): as before, the general switch decides.

export type ChatMode = 'suelto' | 'autonomo'
export const CHAT_MODE_ENV = 'PMC_CHAT'

export function chatModeOf(env: Record<string, string | undefined> = process.env): ChatMode | undefined {
  const v = (env[CHAT_MODE_ENV] ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  return v === 'suelto' || v === 'autonomo' ? v : undefined
}

/** The variable to add to a new Claude's environment (nothing without a mode). */
export function chatModeEnv(mode?: ChatMode): Record<string, string> {
  return mode ? { [CHAT_MODE_ENV]: mode } : {}
}

/** Whether the stop hook keeps this chat going: its own mode first, else the general switch. */
export function autonomyWithMode(general: boolean, mode: ChatMode | undefined): boolean {
  return mode === 'autonomo' ? true : mode === 'suelto' ? false : general
}

/**
 * `pmc abre <proyecto> ["encargo"] [--autonomo]`: with no request it is «go and work there» (autonomous); with a request,
 * a one-off unless `--autonomo` is said.
 */
export function openMode(text: string, autonomoFlag: boolean): ChatMode {
  if (autonomoFlag) return 'autonomo'
  const s = text.trim().toLowerCase()
  return !s || s === 'sigue' ? 'autonomo' : 'suelto'
}
