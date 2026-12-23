/**
 * Bundled rizzdeck skill delivery, drift checking, and cleanup for reqflect.
 *
 * Delegates compilation and IDE/rizzplay placement to `@cmoniq/cmoniq-rizzler`.
 */
import { existsSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import type { CmoniqPushFunction } from "@cmoniq/cmoniq-config"
import {
  checkToolSkills,
  installToolSkills,
  loadRizzdeck,
  pushRizzplay,
  removeToolSkills,
  validateRizzdeck,
  type PushRizzplayOptions,
  type PushRizzplayReport,
  type ToolCheckReport,
  type ToolRemoveReport,
} from "@cmoniq/cmoniq-rizzler"
import { REQFLECT_TOOL_NAME, reqflectConfigPath } from "./config.js"

/** Folder holding the bundled rizzdeck inside the reqflect package. */
const DECK_FOLDER_NAME = "rizzdeck"

/** Manifest filename inside the rizzdeck folder. */
const DECK_FILE_NAME = "rizzdeck.json"

/** Maximum parent hops when locating the package root from `src/` or `dist/src/`. */
const MAX_PACKAGE_SEARCH_DEPTH = 6

/** Locate the bundled `rizzdeck/` directory shipped inside the reqflect package. */
export function reqflectDeckFolder(
  start: string = dirname(fileURLToPath(import.meta.url)),
): string | undefined {
  let folder = start
  for (let depth = 0; depth < MAX_PACKAGE_SEARCH_DEPTH; depth += 1) {
    const candidate = join(folder, DECK_FOLDER_NAME)
    if (existsSync(join(candidate, DECK_FILE_NAME))) return candidate
    const parent = dirname(folder)
    if (parent === folder) return undefined
    folder = parent
  }
  return undefined
}

/** Load and validate reqflect's bundled rizzdeck or fail loudly if missing. */
function loadBundledDeck(): { readonly deckFolder: string; readonly deck: ReturnType<typeof loadRizzdeck> } {
  const deckFolder = reqflectDeckFolder()
  if (deckFolder === undefined) {
    throw new Error(
      `ERROR: the bundled rizzdeck of ${REQFLECT_TOOL_NAME} is missing (expected ${DECK_FOLDER_NAME}/${DECK_FILE_NAME}).`,
    )
  }
  const deck = loadRizzdeck(deckFolder)
  validateRizzdeck(deck)
  return { deckFolder, deck }
}

/** Resolve the pushFunction record for `tools.reqflect` in `cmoniq-tools.json`. */
export function reqflectPushFunction(deckFolder: string): CmoniqPushFunction {
  return { entry: resolve(deckFolder, "../dist/src/skills.js"), push: "pushReqflectRizzplay" }
}

/** Rizzplay push function invoked by rizzstructions to refresh reqflect's compiled rizzplay. */
export function pushReqflectRizzplay(options: PushRizzplayOptions = {}): PushRizzplayReport {
  const deckFolder = reqflectDeckFolder()
  const env = options.env ?? process.env
  return pushRizzplay({
    tool: REQFLECT_TOOL_NAME,
    ...(deckFolder === undefined ? {} : { deckFolder }),
    configFiles: [reqflectConfigPath(env)],
    env,
    dryRun: options.dryRun,
    base: options.base,
  })
}

/** Deliver reqflect's bundled skills (or rizzplay when governed by rizzstructions). */
export function deliverReqflectSkills(options: {
  readonly configPath: string
  readonly env?: NodeJS.ProcessEnv
}): readonly string[] {
  const { deckFolder, deck } = loadBundledDeck()
  const report = installToolSkills({
    tool: REQFLECT_TOOL_NAME,
    deck,
    deckFolder,
    configFiles: [options.configPath],
    pushFunction: reqflectPushFunction(deckFolder),
    env: options.env ?? process.env,
  })
  return [...report.written, ...report.rizzplays]
}

/** Check installed reqflect skills against the bundled rizzdeck without writing disk. */
export function checkReqflectSkills(options: {
  readonly configPath: string
  readonly env?: NodeJS.ProcessEnv
}): ToolCheckReport {
  const { deckFolder, deck } = loadBundledDeck()
  return checkToolSkills({
    tool: REQFLECT_TOOL_NAME,
    deck,
    deckFolder,
    configFiles: [options.configPath],
    env: options.env ?? process.env,
  })
}

/** Remove rizzler-managed reqflect skills and rizzplays recorded in the tools registry. */
export function removeReqflectSkills(
  options: { readonly env?: NodeJS.ProcessEnv } = {},
): ToolRemoveReport {
  return removeToolSkills({
    tool: REQFLECT_TOOL_NAME,
    env: options.env ?? process.env,
  })
}
