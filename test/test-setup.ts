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
 * The config/state roots, the registry of the tools, and any running records/bridge service
 * addresses belong to the machine as well: a test must never read host config or contact
 * the host's running records service unless the test names one explicitly.
 */

/** Ambient host service variables cleared before every reqflect test process runs. */
export const MACHINE_SERVICE_ENV = [
  "REQCOON_RECORDS_URL",
  "REQCOON_RECORDS_ACCESS_FILE",
  "REQCOON_RECORDS_ACCESS_DIR",
  "REQCOON_SERVICE_URL",
  "REQCOON_SERVICE_TOKEN",
  "REQCOON_RATTORNEY_URL",
  "REQCOON_RATTORNEY_READ_TOKEN",
] as const

const named = process.env.CMON_LOG_DIR
const folder = named ?? mkdtempSync(join(tmpdir(), "reqflect-logs-"))
process.env.CMON_LOG_DIR = folder

const machine = mkdtempSync(join(tmpdir(), "reqflect-machine-"))
process.env.XDG_CONFIG_HOME = join(machine, "config")
process.env.XDG_STATE_HOME = join(machine, "state")
process.env.CMONIQ_TOOLS_FILE = join(machine, "cmoniq-tools.json")

for (const name of MACHINE_SERVICE_ENV) {
  delete process.env[name]
}

// The process that names the folder removes it; the processes that inherit the name keep it.
if (named === undefined) {
  process.on("exit", () => {
    rmSync(folder, { recursive: true, force: true })
    rmSync(machine, { recursive: true, force: true })
  })
}
