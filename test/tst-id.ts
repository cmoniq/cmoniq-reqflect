import { test } from "node:test"

/**
 * The identity of a test: the id that names it and the requirements it verifies.
 *
 * Every test of reqflect carries an id of the form TST-RFL-<NNN> and names the
 * requirements of Reqcoon that it verifies. The helper checks both — a test without an id
 * is a test that no report can point at, and a test that claims a requirement it does not
 * verify misleads the report.
 */

const TEST_ID_PATTERN = /^TST-RFL-\d{3}$/
const REQUIREMENT_PATTERN = /^SRQ-(RFL|REQ|RAT)-[0-9A-Z]+(-[0-9A-Z]+)*$/

/** The identity of a test. */
interface TestIdentity {
  /** The id of the test — TST-RFL-001. */
  readonly id: string
  /** The requirements the test verifies. */
  readonly verifies: readonly string[]
}

/** Check the identity of a test — the id and the requirements it claims. */
function testIdentity(id: string, verifies: readonly string[]): TestIdentity {
  if (!TEST_ID_PATTERN.test(id)) {
    throw new Error(`the test id ${id} must look like TST-RFL-001.`)
  }
  for (const requirement of verifies) {
    if (!REQUIREMENT_PATTERN.test(requirement)) {
      throw new Error(`the requirement ${requirement} must look like SRQ-RFL-001.`)
    }
  }
  return { id, verifies: [...verifies] }
}

/**
 * A test of reqflect.
 *
 * The name of the test carries its id, so that a report of the run points at the
 * requirement that the test verifies.
 */
export function reqflectTest(
  id: string,
  verifies: readonly string[],
  title: string,
  body: () => void | Promise<void>,
): void {
  const identity = testIdentity(id, verifies)
  test(`${identity.id} ${title}`, body)
}
