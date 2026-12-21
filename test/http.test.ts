import assert from "node:assert/strict"
import { createReqflectHandler, injectOverlayScript, SRQS_HEADER } from "../src/http.js"
import { overlayScript } from "../src/overlay.js"
import { fakeWorkspace, FAKE_SRQ_HASH, FAKE_SRQ_ID } from "./fixture/workspace.js"
import { reqflectTest } from "./tst-id.js"

/**
 * The routes of reqflect: the script of the overlay, the requirement behind an id, and
 * the way to hand a piece of feedback over.
 *
 * Every answer names the requirements it is about in the header `X-Reqflect-Srqs`, so
 * that a host can show them without asking again.
 */

reqflectTest("TST-RFL-004", ["SRQ-RFL-001"], "puts the script of the overlay into a page of HTML", () => {
  const html = injectOverlayScript("<html><body><main>the page</main></body></html>", [FAKE_SRQ_ID])
  assert.match(html, /<script src="\/reqflect\/overlay\.js"/)
  assert.match(html, /data-reqflect-srqs="\[&quot;SRQ-TEST-001&quot;\]"/)
  assert.ok(html.indexOf("overlay.js") < html.indexOf("</body>"), "the script goes before the end of the body")
  assert.match(html, /<main>the page<\/main>/, "the page itself stays as it was")
})

reqflectTest("TST-RFL-004", ["SRQ-RFL-001", "SRQ-RFL-005"], "defines the element of the overlay", () => {
  const script = overlayScript()
  assert.match(script, /customElements\.define\("reqflect-srq"/)
  assert.match(script, /display: contents/, "an empty element disturbs nothing of the layout")
  assert.match(script, /human-requirement-review/)
  assert.match(script, /human-alignment-review/)
  assert.match(script, /PROPOSAL_KIND = "proposal"/, "the proposal carries the kind that the server knows")
  assert.match(script, /kind: PROPOSAL_KIND/, "the overlay offers the proposal")
})

reqflectTest("TST-RFL-005", ["SRQ-RFL-001"], "names the requirements of a route in the header of the answer", async () => {
  const workspace = fakeWorkspace()
  try {
    const handler = createReqflectHandler({ ...workspace.options, env: workspace.env })
    const answer = await handler({ method: "GET", path: `/reqflect/srq/${FAKE_SRQ_ID}` })
    assert.ok(answer)
    assert.equal(answer.status, 200)
    assert.equal(answer.headers[SRQS_HEADER], JSON.stringify([FAKE_SRQ_ID]))
    const info = JSON.parse(answer.body) as { id: string; chain: { prqs: { id: string }[] } }
    assert.equal(info.id, FAKE_SRQ_ID)
    assert.equal(info.chain.prqs[0]?.id, "PRQ-TEST-001")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-005", ["SRQ-RFL-003"], "answers nothing for a route that is not its own", async () => {
  const workspace = fakeWorkspace()
  try {
    const handler = createReqflectHandler({ ...workspace.options, env: workspace.env })
    assert.equal(await handler({ method: "GET", path: "/api/report" }), undefined)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-006", ["SRQ-RFL-005", "SRQ-RFL-007"], "hands a piece of feedback over through the route of reqflect", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const asked: { url?: string; body?: unknown } = {}
    const fetchImpl = (async (url: string, init: { body?: string }) => {
      asked.url = String(url)
      asked.body = JSON.parse(String(init.body))
      return new Response(
        JSON.stringify({ ok: true, value: { outcome: "stored", record: { id: "human-requirement-review:abc" } } }),
        { status: 200, headers: { "content-type": "application/json" } },
      )
    }) as unknown as typeof fetch
    const handler = createReqflectHandler({ ...workspace.options, env: { ...workspace.env, REQCOON_RECORDS_URL: "http://records.invalid" }, fetchImpl })
    const answer = await handler({
      method: "POST",
      path: "/reqflect/feedback",
      body: JSON.stringify({ kind: "human-requirement-review", target: FAKE_SRQ_ID, status: "accepted" }),
    })
    assert.ok(answer)
    assert.equal(answer.status, 200)
    assert.equal(answer.headers[SRQS_HEADER], JSON.stringify([FAKE_SRQ_ID]))
    const result = JSON.parse(answer.body) as { outcome: string; kind: string }
    assert.equal(result.outcome, "stored")
    assert.equal(result.kind, "human-requirement-review")
    assert.match(String(asked.url), /\/records\/putRecord$/)
    assert.equal((asked.body as Record<string, unknown>).srqHash, FAKE_SRQ_HASH)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-006", ["SRQ-RFL-005"], "refuses a piece of feedback that names no target", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const handler = createReqflectHandler({ ...workspace.options, env: workspace.env })
    const answer = await handler({
      method: "POST",
      path: "/reqflect/feedback",
      body: JSON.stringify({ kind: "human-requirement-review" }),
    })
    assert.ok(answer)
    assert.equal(answer.status, 400)
    const result = JSON.parse(answer.body) as { outcome: string }
    assert.equal(result.outcome, "refused")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-006", ["SRQ-RFL-010"], "offers no action and no task in the route of the feedback", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const handler = createReqflectHandler({ ...workspace.options, env: workspace.env })
    const answer = await handler({
      method: "POST",
      path: "/reqflect/feedback",
      body: JSON.stringify({ kind: "action", target: FAKE_SRQ_ID }),
    })
    assert.ok(answer)
    assert.equal(answer.status, 400)
    const result = JSON.parse(answer.body) as { outcome: string }
    assert.equal(result.outcome, "refused")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-014", ["SRQ-RFL-005"], "refuses a piece of feedback that names a status reqflect does not know", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const handler = createReqflectHandler({ ...workspace.options, env: workspace.env })
    const answer = await handler({
      method: "POST",
      path: "/reqflect/feedback",
      body: JSON.stringify({ kind: "human-requirement-review", target: FAKE_SRQ_ID, status: "approved" }),
    })
    assert.ok(answer)
    assert.equal(answer.status, 400)
    const result = JSON.parse(answer.body) as { outcome: string; reason: string }
    assert.equal(result.outcome, "refused")
    assert.match(result.reason, /the status "approved" is not a status of the feedback of reqflect\./)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-015", ["SRQ-RFL-005"], "names the body of a request of feedback that is not JSON", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const handler = createReqflectHandler({ ...workspace.options, env: workspace.env })
    const answer = await handler({
      method: "POST",
      path: "/reqflect/feedback",
      body: "not json",
    })
    assert.ok(answer)
    assert.equal(answer.status, 400)
    const result = JSON.parse(answer.body) as { outcome: string; reason: string }
    assert.equal(result.outcome, "refused")
    assert.match(result.reason, /The body was: "not json"/)
  } finally {
    workspace.cleanup()
  }
})
