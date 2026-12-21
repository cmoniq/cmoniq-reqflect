/**
 * The refusal that a step hands to the entry point.
 *
 * The step that refuses writes its own line and throws this error; the entry point turns the
 * error into an answer — an exit code or a status — and writes no second line.
 */
export class RefusalError extends Error {
  constructor(
    message: string,
    /** The name of the step that refused: the event of the line it wrote. */
    readonly event: string,
    options?: { cause?: unknown },
  ) {
    super(message, options)
    this.name = "RefusalError"
  }
}
