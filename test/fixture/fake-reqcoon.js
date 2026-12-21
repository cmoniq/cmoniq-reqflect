#!/usr/bin/env node
/**
 * The fake Reqcoon: the program of Reqcoon that the tests of reqflect talk to.
 *
 * It answers with invented data out of the file that REQFLECT_FAKE_DATA names, and it
 * keeps the records of the outbox in a file of its own. No network, no real records, no
 * board: the tests of reqflect must run anywhere, with or without a service.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

const dataPath = process.env.REQFLECT_FAKE_DATA
if (!dataPath) {
  process.stderr.write("the fake Reqcoon needs the file of its data in REQFLECT_FAKE_DATA\n")
  process.exit(2)
}
const data = JSON.parse(readFileSync(dataPath, "utf8"))

/** The value of a flag. */
function flag(args, name) {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}

/** The words of the call, without the flags and their values. */
function words(args) {
  const out = []
  for (let index = 1; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === "--root") {
      index += 1
      continue
    }
    if (arg.startsWith("--")) continue
    out.push(arg)
  }
  return out
}

const args = process.argv.slice(2)
const command = args[0]

if (command === "version") {
  process.stdout.write("0.0.0\n")
  process.exit(0)
}

if (command === "show") {
  const items = words(args)
    .map((id) => data.items[id])
    .filter((item) => item !== undefined)
  process.stdout.write(JSON.stringify({ generatedAt: "2026-12-05T00:00:00.000Z", readOnly: true, items }))
  process.exit(0)
}

if (command === "report") {
  process.stdout.write(JSON.stringify({ generatedAt: "2026-12-05T00:00:00.000Z", systems: data.systems }))
  process.exit(0)
}

if (command === "record-audit") {
  const file = flag(args, "--records-file")
  const root = flag(args, "--root") ?? process.cwd()
  const system = flag(args, "--system") ?? ""
  const parsed = file ? JSON.parse(readFileSync(file, "utf8")) : {}
  const records = Array.isArray(parsed) ? parsed : (parsed.records ?? [])
  const outbox = join(root, ".reqcoon", "outbox.json")
  mkdirSync(dirname(outbox), { recursive: true })
  let queued = []
  try {
    queued = JSON.parse(readFileSync(outbox, "utf8"))
  } catch {
    queued = []
  }
  for (const record of records) queued.push({ system, record })
  writeFileSync(outbox, JSON.stringify(queued, null, 2))
  process.stdout.write(
    JSON.stringify({ recordsRecorded: records.length, pendingOutbox: queued.length, systems: [system] }),
  )
  process.exit(0)
}

process.stderr.write(`the fake Reqcoon does not know the command ${command}\n`)
process.exit(1)
