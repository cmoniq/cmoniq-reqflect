/**
 * The names of the steps of reqflect.
 *
 * The family names a step `<program>.<subject>.<outcome>`; the names below are the steps a
 * person or a monitor has to find again in the archive of a run. The outcome lines of the
 * boundaries carry their own name (the library writes `<program>.<subject>.<outcome>`), so
 * the names here are the steps that are not outcome lines.
 */

/** The start of a run of reqflect. */
export const RUN_STARTED = "reqflect.run.started"

/** The refusal of the command line: a word that reqflect does not know. */
export const CLI_REFUSED = "reqflect.cli.refused"

/** The failure of the command line: something broke that was not expected. */
export const CLI_FAILED = "reqflect.cli.failed"

/** The refusal of the lookup of a requirement. */
export const LOOKUP_REFUSED = "reqflect.lookup.refused"

/** The refusal of the report of the workspace. */
export const REPORT_REFUSED = "reqflect.report.refused"

/** The refusal of a review or of a proposal. */
export const FEEDBACK_REFUSED = "reqflect.feedback.refused"

/** The refusal of the handler of the routes. */
export const HTTP_REFUSED = "reqflect.http.refused"

/** The failure of the handler of the routes: something broke that was not expected. */
export const HTTP_FAILED = "reqflect.http.failed"

/** The note of a command about the requirements that govern it. */
export const ANNOTATE_NOTED = "reqflect.annotate.noted"
