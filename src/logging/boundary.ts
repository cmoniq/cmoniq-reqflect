import type { OutcomeLine } from "@cmoniq/cmoniq-logging"
import { optionalLogger } from "./logger.js"

/**
 * Opens the outcome line of a boundary: a call to another program or to a service.
 *
 * The line names the fields of the work once and is written when the work ends, so that a
 * reader of the archive sees what was asked and what came back. A host that mounts reqflect
 * brings its own logger or none at all — the line belongs to the archive of a program that
 * has one, so a host without a logger gets no line and loses nothing.
 */
export function openBoundary<F extends string>(
  subject: string,
  fields: readonly F[],
): OutcomeLine<F> | undefined {
  return optionalLogger()?.outcomeLine(subject, fields)
}
