import { reqflectEnabled } from "./config.js"
import { ANNOTATE_NOTED } from "./logging/events.js"
import { reportNote } from "./logging/output.js"

/**
 * The footer of a command: the requirements that govern it, and how to review them.
 *
 * The notes go to the error output only (SRQ-RFL-004): the normal output of a command
 * belongs to the command. A tool that pipes its output into another tool must not receive
 * requirements in the middle of its data — the note belongs beside the output, not in it.
 */

/** The text of the footer — nothing when there is no requirement to name. */
export function annotateFooter(srqs: readonly string[]): string {
  const named = srqs.filter((srq) => srq.trim() !== "")
  if (named.length === 0) return ""
  return [
    `Governing requirements: ${named.join(", ")}`,
    "Review them with: reqflect feedback <SRQ-ID> --kind requirement|alignment|proposal",
  ].join("\n")
}

/**
 * Write the footer of a command to the log of the run.
 *
 * A tool that is turned off writes no note: the note is optional, and a host that runs
 * reqflect next to its own command must not fail because reqflect is quiet (SRQ-RFL-014).
 */
export function annotate(srqs: readonly string[], env: NodeJS.ProcessEnv = process.env): void {
  if (!reqflectEnabled(env)) return
  const text = annotateFooter(srqs)
  if (text === "") return
  reportNote(text, ANNOTATE_NOTED)
}
