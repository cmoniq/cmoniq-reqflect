import assert from "node:assert/strict"
import { parseJson, readStringArray } from "../src/json.js"
import { reqflectTest } from "./tst-id.js"

/**
 * The readers of JSON: what reqflect does with an answer that it cannot read.
 *
 * A member of a list that is not a text and a value that is not JSON are named with their
 * value and their way out, and the error of the parser stays the cause of the refusal
 * (SRQ-RFL-002).
 */

reqflectTest("TST-RFL-018", ["SRQ-RFL-002"], "refuses a list of a field that holds a member that is not a text", () => {
  assert.throws(
    () => readStringArray({ serves: ["UC-TEST-001", 42] }, "serves"),
    (error: unknown) => {
      assert.ok(error instanceof Error, `the reader answered instead of refusing: ${String(error)}`)
      assert.match(error.message, /^ERROR: the list of the field "serves" was not read\./)
      assert.match(error.message, /^The member on the index 1 of the field "serves" is: 42\.$/m)
      assert.match(error.message, /^Give a list of texts in the field "serves"\.$/m)
      return true
    },
  )
})

reqflectTest("TST-RFL-018", ["SRQ-RFL-002"], "refuses a value that is not JSON and keeps the error of the parser as its cause", () => {
  assert.throws(
    () => parseJson("not json", "Reqcoon"),
    (error: unknown) => {
      assert.ok(error instanceof Error, `the reader answered instead of refusing: ${String(error)}`)
      assert.match(error.message, /^ERROR: Reqcoon did not answer with JSON\./)
      assert.match(error.message, /^The value that was given at Reqcoon is: "not json"$/m)
      assert.match(error.message, /^The parser of node says: /m)
      assert.match(error.message, /^Give JSON at Reqcoon\.$/m)
      const cause = error.cause
      assert.ok(cause instanceof Error, `the error of the parser was not kept as the cause: ${String(cause)}`)
      assert.ok(
        error.message.includes(cause.message),
        `the refusal does not name the cause of the parser: ${error.message}`,
      )
      return true
    },
  )
})

reqflectTest("TST-RFL-018", ["SRQ-RFL-002"], "binds a value that is long in the refusal that names it", () => {
  const long = "x".repeat(500)
  assert.throws(
    () => parseJson(long, "the body of the request"),
    (error: unknown) => {
      assert.ok(error instanceof Error, `the reader answered instead of refusing: ${String(error)}`)
      assert.match(error.message, /^The value that was given at the body of the request is: "x{200}…" \(500 characters\)$/m)
      assert.equal(error.message.includes(long), false, "the whole value is in the refusal")
      return true
    },
  )
})
