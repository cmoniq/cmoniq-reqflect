import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

/**
 * The machine of the test run.
 *
 * The archives of the test run belong to the test run: the folder of the real program holds
 * the archives of the runs of the program, and a test that writes into it hides the
 * archives of the work from the person who reads them later.
 *
 * The config root and the registry of the tools are the machine of the test run as well: a
 * test must never read the config of the machine it runs on.
 */

const named = process.env.CMON_LOG_DIR
const folder = named ?? mkdtempSync(join(tmpdir(), "reqflect-logs-"))
process.env.CMON_LOG_DIR = folder

const machine = mkdtempSync(join(tmpdir(), "reqflect-machine-"))
process.env.XDG_CONFIG_HOME = join(machine, "config")
process.env.CMONIQ_TOOLS_FILE = join(machine, "cmoniq-tools.json")

// The process that names the folder removes it; the processes that inherit the name keep it.
if (named === undefined) {
  process.on("exit", () => {
    rmSync(folder, { recursive: true, force: true })
    rmSync(machine, { recursive: true, force: true })
  })
}
