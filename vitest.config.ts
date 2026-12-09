// 14-11 (claude1): with the PC busy (Unity for the game project at full power, video exports), tests that take 1-2 s on a
// quiet PC went past Vitest's default 5 s, a different one each run (profile-kinds, skillmove, backuprun), and
// `pmc verifica` refused tasks for it. 20 s per test; everything else as Vitest's defaults.
// 24-11: skills installed in the project (.claude/skills, not in git) bring their own *.test.ts, which are not ours.
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: { testTimeout: 20_000, exclude: [...configDefaults.exclude, '.claude/**'] }
})
