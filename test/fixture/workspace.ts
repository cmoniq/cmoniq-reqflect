import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import type { ReqcoonOptions } from "../../src/reqcoon.js"

/**
 * The fake workspace of the tests of reqflect.
 *
 * The tests must run anywhere: with a private home, with invented requirements and
 * without a service of the records. The workspace holds the program of the fake Reqcoon,
 * the data it answers with and the outbox it writes into.
 */

/** The invented requirement that the fake Reqcoon knows. */
export const FAKE_SRQ_ID = "SRQ-TEST-001"

/** The invented use case above it. */
export const FAKE_UC_ID = "UC-TEST-001"

/** The invented product requirement at the top of the chain. */
export const FAKE_PRQ_ID = "PRQ-TEST-001"

/** The hash of the wording of the invented requirement. */
export const FAKE_SRQ_HASH = "srq-hash-001"

/** The program of the fake Reqcoon. */
function fakeReqcoonProgram(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), "../../../test/fixture/fake-reqcoon.js")
}

/** The program of the fake Reqcoon that fails: it answers nothing and fails. */
export function failingReqcoonProgram(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), "../../../test/fixture/failing-reqcoon.js")
}

/** The fake workspace. */
interface FakeWorkspace {
  /** The root of the workspace — the directory that holds the requirements. */
  readonly root: string
  /** The program of the fake Reqcoon. */
  readonly reqcoonBin: string
  /** The environment of the workspace: a private home, the data, the accesses. */
  readonly env: NodeJS.ProcessEnv
  /** The settings of a call of reqflect. */
  readonly options: ReqcoonOptions
  /** The path of the config file of reqflect in the workspace. */
  readonly configPath: string
  /** The path of the registry of the tools of the machine in the workspace. */
  readonly registryPath: string
  /** Write the config file of reqflect — a text is written as it is. */
  readonly writeConfig: (config: unknown) => void
  /** Write the registry of the tools of the machine. */
  readonly writeRegistry: (tools: Record<string, unknown>) => void
  /** The records that wait in the outbox of Reqcoon. */
  readonly outbox: () => { system: string; record: Record<string, unknown> }[]
  /** Remove the workspace. */
  readonly cleanup: () => void
}

/** Build the fake workspace — with the logins of the named clients. */
export function fakeWorkspace(options: { clients?: string[] } = {}): FakeWorkspace {
  const root = mkdtempSync(join(tmpdir(), "reqflect-workspace-"))
  const home = join(root, "home")
  const access = join(home, ".config", "reqcoon", "records", "access")
  mkdirSync(access, { recursive: true })
  for (const client of options.clients ?? []) {
    const file = join(access, `${client}.json`)
    writeFileSync(file, JSON.stringify({ clientId: client, token: `token-of-${client}` }), { mode: 0o600 })
  }

  const projectRoot = join(root, "reqcoon")
  mkdirSync(join(projectRoot, ".specify", "intent"), { recursive: true })
  writeFileSync(join(projectRoot, ".specify", "intent", "visibility.md"), "# The requirements are visible\n")

  const data = {
    items: {
      [FAKE_SRQ_ID]: {
        project: "reqcoon",
        kind: "SRQ",
        id: FAKE_SRQ_ID,
        requirement: "The tool shall show the requirement behind a command.",
        verification: "Test — TST-RFL-001",
        docState: "open",
        serves: [FAKE_UC_ID],
        file: ".specify/system-requirements/reqcoon.md",
        chain: {
          prqs: [
            {
              id: FAKE_PRQ_ID,
              title: "The requirements are visible",
              file: ".specify/intent/visibility.md",
            },
          ],
          epics: [{ id: "EPI-TEST-001", title: "The overlay of the requirements", file: ".specify/epics/overlay.md" }],
          ucs: [{ id: FAKE_UC_ID, title: "The developer reviews a requirement", file: ".specify/use-cases/review.md" }],
          srqs: [{ id: FAKE_SRQ_ID, requirement: "The tool shall show the requirement behind a command." }],
        },
      },
      [FAKE_PRQ_ID]: {
        project: "reqcoon",
        kind: "PRQ",
        id: FAKE_PRQ_ID,
        title: "The requirements are visible",
        file: ".specify/intent/visibility.md",
        serves: [],
        chain: { prqs: [], epics: [], ucs: [], srqs: [] },
      },
    },
    systems: [
      {
        id: "reqcoon",
        rootDir: projectRoot,
        srqs: [
          {
            id: FAKE_SRQ_ID,
            srqHash: FAKE_SRQ_HASH,
            implHash: "impl-hash-001",
            testHash: "test-hash-001",
            docHash: "doc-hash-001",
          },
        ],
      },
    ],
  }
  const dataFile = join(root, "data.json")
  writeFileSync(dataFile, JSON.stringify(data, null, 2))

  const reqcoonBin = fakeReqcoonProgram()
  const configHome = join(home, ".config")
  const configPath = join(configHome, "reqflect", "config.json")
  const registryPath = join(configHome, "cmoniq", "cmoniq-tools.json")
  const env: NodeJS.ProcessEnv = {
    HOME: home,
    XDG_CONFIG_HOME: configHome,
    CMONIQ_TOOLS_FILE: registryPath,
    REQFLECT_FAKE_DATA: dataFile,
  }
  return {
    root,
    reqcoonBin,
    env,
    options: { root, reqcoonBin, env },
    configPath,
    registryPath,
    writeConfig: (config: unknown) => {
      mkdirSync(dirname(configPath), { recursive: true })
      writeFileSync(configPath, typeof config === "string" ? config : JSON.stringify(config, null, 2))
    },
    writeRegistry: (tools: Record<string, unknown>) => {
      mkdirSync(dirname(registryPath), { recursive: true })
      writeFileSync(registryPath, JSON.stringify({ version: 1, tools }, null, 2))
    },
    outbox: () => {
      try {
        const parsed = JSON.parse(readFileSync(join(root, ".reqcoon", "outbox.json"), "utf8"))
        return Array.isArray(parsed) ? parsed : []
      } catch {
        return []
      }
    },
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  }
}
