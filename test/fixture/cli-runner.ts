import { spawnSync } from "node:child_process"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

/** The built command line of reqflect. */
const CLI = resolve(dirname(fileURLToPath(import.meta.url)), "../../src/cli.js")

/** The answer of the command line: the exit code and the two outputs. */
interface CliAnswer {
  /** The exit code of the program. */
  readonly code: number
  /** The normal output of the program. */
  readonly stdout: string
  /** The error output of the program. */
  readonly stderr: string
}

/**
 * Runs the command line of reqflect as the program it is and gives the answer.
 *
 * The test sees what a person sees — the exit code, the normal output and the error output
 * — and not the inside of a function: the console of the program and the archive of the run
 * belong to the test.
 */
export function runCliProgram(
  args: readonly string[],
  env: NodeJS.ProcessEnv = {},
): CliAnswer {
  const run = spawnSync(process.execPath, [CLI, ...args], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  })
  return { code: run.status ?? -1, stdout: run.stdout ?? "", stderr: run.stderr ?? "" }
}
