import { createLogger, type Logger, type LoggerOptions } from "@cmoniq/cmoniq-logging"

/** The name of reqflect in the archive and in the names of the events. */
export const PROGRAM_NAME = "reqflect"

/**
 * The helpers of reqflect that write for it.
 *
 * The logger names the place that logged; a line that a helper of reqflect writes would name
 * the helper instead of the command that caused it.
 */
const OUTPUT_HELPERS = [new URL("./output.js", import.meta.url).href, new URL("./boundary.js", import.meta.url).href]

/**
 * A logger of reqflect: its own archive, one verdict per line on the console.
 *
 * The console carries what the reader of the command needs: the notes of a command and the
 * refusals. The archive carries the rest — the start of the run, the boundaries and the end.
 */
export function createReqflectLogger(options: LoggerOptions = {}): Logger {
  return createLogger({
    name: PROGRAM_NAME,
    consolePrefix: false,
    color: "never",
    consoleLevel: "INFO",
    callerSkipPaths: OUTPUT_HELPERS,
    ...options,
  })
}

let current: Logger | undefined

/** The logger of this run; a run without one gets one. */
export function getLogger(): Logger {
  current ??= createReqflectLogger()
  return current
}

/**
 * The logger of this run, when there is one.
 *
 * A host that mounts reqflect brings its own logger or none at all: the handler of the routes
 * of reqflect has to work in a host that has no logger of its own, and it must not make one.
 */
export function optionalLogger(): Logger | undefined {
  return current
}

/** The logger that the next run uses. */
export function setLogger(logger: Logger | undefined): void {
  current = logger
}

/** Closes the logger of this run with the code the run ended with. */
export function closeLogger(exitCode?: number): void {
  current?.close(exitCode)
  current = undefined
}
