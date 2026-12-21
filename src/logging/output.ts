import { getLogger, optionalLogger } from "./logger.js"

/**
 * The output of reqflect: the result on the standard output, the verdicts on the error output.
 *
 * A step that refuses writes its line once and hands the refusal to the entry point; the entry
 * point answers with an exit code or a status and writes no second line. A host that has no
 * logger of its own gets no line at all and loses nothing.
 */

/** The result of a command, on the standard output. */
export function printResult(text: string): void {
  getLogger().cprint("INFO", text)
}

/** The refusal of a step: the verdict, the cause and the event of the step. */
export function reportRefusal(message: string, event: string, cause?: Error): void {
  optionalLogger()?.error(message, cause === undefined ? { event } : { event, err: cause })
}

/** A note of a step, without a verdict. */
export function reportNote(message: string, event: string): void {
  optionalLogger()?.info(message, { event })
}
