import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { createServer, type Server } from "node:http"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { overlayScript } from "../src/overlay.js"
import { reqflectTest } from "./tst-id.js"

/**
 * Browser-level verification of the reqflect overlay (`t-77629a`, `t-95e37c`):
 *   - Resize (1280x800 -> 375x812) and scroll repositioning within 12px viewport edges
 *   - Single-row header on 375px with zero duplicate or phantom chips
 *   - Dialog keyboard focus trap (Tab / Shift+Tab) and restoration on Escape / outside click
 *   - Proper multi-chip closePopover() teardown with zero leaked document/window listeners
 *   - Error-state form gating + Retry recovery
 *   - Tier-3 provenance disclosure keeping File: label unwrapped and Accept/Dispute above the fold
 */

interface PlaywrightLike {
  readonly chromium: {
    launch(opts?: { readonly args?: readonly string[] }): Promise<{
      newContext(opts?: { readonly viewport?: { readonly width: number; readonly height: number } }): Promise<{
        newPage(): Promise<any>
        close(): Promise<void>
      }>
      close(): Promise<void>
    }>
  }
}

async function loadPlaywright(): Promise<PlaywrightLike | null> {
  try {
    return (await import("playwright" as string)) as PlaywrightLike
  } catch {
    return null
  }
}

function loadDesignSystemCss(): string {
  const here = dirname(fileURLToPath(import.meta.url))
  const candidates = [
    resolve(here, "../../../../05_documentation/00_site/static/design-system"),
    resolve(here, "../../../05_documentation/00_site/static/design-system"),
    resolve(here, "../../reqcoon/design-system"),
  ]
  for (const dir of candidates) {
    if (existsSync(resolve(dir, "tokens.css"))) {
      return ["tokens.css", "core.css", "components.css"]
        .map((file) => readFileSync(resolve(dir, file), "utf8"))
        .join("\n")
    }
  }
  return ""
}

interface MockState {
  failMode: boolean
  requests: string[]
  /** What the overlay handed over, oldest first. */
  feedback?: Record<string, unknown>[]
  /** What the server answers to a piece of feedback. */
  outcome?: "stored" | "queued"
}

async function startFixtureServer(state: MockState): Promise<{ readonly server: Server; readonly url: string }> {
  const css = loadDesignSystemCss()
  const script = overlayScript()
  const pageHtml = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>reqflect overlay fixture</title>
  <style>
    ${css}
    body { margin: 0; padding: 24px; min-height: 2400px; }
    .host-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; max-width: 1120px; margin: 0 auto; }
    .host-card { padding: 48px 16px 16px; border: 2px solid var(--ink-contour); border-radius: var(--radius-md); background: var(--surface-panel); }
    .host-right { margin-left: auto; max-width: 340px; }
  </style>
</head>
<body>
  <main class="host-grid">
    <reqflect-srq ref="SRQ-RFL-001"><section class="host-card" id="card-self"><h2>Self Project Card</h2><p>Wrapped region owned by reqflect itself.</p></section></reqflect-srq>
    <reqflect-srq ref="SRQ-HRN-136"><section class="host-card host-right" id="card-dense"><h2>Dense Lineage Card</h2><p>Wrapped region with dense lineage and long path.</p></section></reqflect-srq>
    <reqflect-srq ref="SRQ-ERR-502"><section class="host-card" id="card-error"><h2>Error Card</h2><p>Wrapped region whose lookup returns 502.</p></section></reqflect-srq>
  </main>
  <script src="/reqflect/overlay.js"></script>
</body>
</html>`

  const server = createServer((req, res) => {
    const url = req.url ?? "/"
    const pathname = new URL(url, "http://127.0.0.1").pathname
    state.requests.push(url)
    if (pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
      res.end(pageHtml)
      return
    }
    if (url === "/reqflect/overlay.js") {
      res.writeHead(200, { "content-type": "application/javascript; charset=utf-8" })
      res.end(script)
      return
    }
    if (url === "/reqflect/feedback" && req.method === "POST") {
      let body = ""
      req.on("data", (chunk: Buffer) => { body += chunk.toString("utf8") })
      req.on("end", () => {
        const payload = JSON.parse(body) as Record<string, unknown>
        state.feedback?.push(payload)
        res.writeHead(200, { "content-type": "application/json" })
        res.end(JSON.stringify({ outcome: state.outcome ?? "stored", kind: payload.kind, target: payload.target }))
      })
      return
    }
    if (url === "/reqflect/srq/SRQ-RFL-001") {
      res.writeHead(200, { "content-type": "application/json" })
      res.end(JSON.stringify({
        id: "SRQ-RFL-001",
        project: "reqflect",
        title: "Render embedded requirement overlay",
        requirement: "The embedded overlay renders a quiet chip and opens a non-occluding popover with lineage and review actions.",
        docState: "aligned",
        verification: "Test — TST-RFL-004",
        file: "08_devOps_projects/reqflect/src/overlay-component.ts",
        chain: {
          prqs: [{ id: "PRQ-RFL-001", title: "Inspect requirements directly in host UIs" }],
          epics: [],
          ucs: [{ id: "UC-RFL-001", title: "Inspect governing SRQ in context" }],
        },
      }))
      return
    }
    if (url === "/reqflect/srq/SRQ-HRN-136") {
      res.writeHead(200, { "content-type": "application/json" })
      res.end(JSON.stringify({
        id: "SRQ-HRN-136",
        project: "my-workspace",
        title: "Component judgement pipeline before UI use",
        requirement: "Every shared UI component is defined in components.css, documented in components.md, and staged in preview.html before a tool renders it.",
        docState: "aligned",
        verification: "Test — TST-HRN-136",
        file: "05_documentation/00_site/static/design-system/preview/chapter-ui-forms-facts.js",
        chain: {
          prqs: [
            { id: "PRQ-HRN-001", title: "All code for personal projects follows one governed design system" },
            { id: "PRQ-HRN-002", title: "Every visual part is judged by the developer in preview" },
          ],
          epics: [
            { id: "EPI-HRN-010", title: "Unified Ligne Claire web-UI component pipeline" },
          ],
          ucs: [
            { id: "UC-HRN-019", title: "Stage and judge new lc-* primitives before rollout" },
            { id: "UC-HRN-020", title: "Keep tool stylesheets strictly layout-only" },
          ],
        },
      }))
      return
    }
    if (url === "/reqflect/srq/SRQ-ERR-502") {
      if (state.failMode) {
        res.writeHead(502, { "content-type": "application/json" })
        res.end(JSON.stringify({
          outcome: "refused",
          reason: "REFUSED: the requirement SRQ-ERR-502 could not be read.\nThe cause: reqcoon answered with 502 Bad Gateway.\nThe way out: Start reqcoon or run: reqflect lookup SRQ-ERR-502",
        }))
        return
      }
      res.writeHead(200, { "content-type": "application/json" })
      res.end(JSON.stringify({
        id: "SRQ-ERR-502",
        project: "reqcoon",
        title: "Recovered requirement after retry",
        requirement: "After reqcoon recovers, clicking Retry loads the requirement wording and enables review forms.",
        docState: "aligned",
        verification: "Test — TST-RFL-004",
        file: ".specify/system-requirements/reqflect.md",
        chain: { prqs: [{ id: "PRQ-RFL-001", title: "Inspect requirements directly" }], epics: [], ucs: [] },
      }))
      return
    }
    res.writeHead(404)
    res.end("Not found")
  })
  await new Promise<void>((resolveListen) => server.listen(0, "127.0.0.1", resolveListen))
  const addr = server.address() as { readonly port: number }
  return { server, url: `http://127.0.0.1:${addr.port}` }
}

reqflectTest("TST-RFL-004", ["SRQ-RFL-001", "SRQ-RFL-005"], "popover repositions on resize/scroll, traps & restores focus, cleans up multi-chip listeners, gates 502 forms, and demotes File provenance", async () => {
  const pw = await loadPlaywright()
  if (!pw) return
  const state: MockState = { failMode: true, requests: [] }
  const { server, url } = await startFixtureServer(state)
  let browser: Awaited<ReturnType<PlaywrightLike["chromium"]["launch"]>> | undefined
  try {
    try {
      browser = await pw.chromium.launch({ args: ["--no-sandbox"] })
    } catch {
      return
    }
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await context.newPage()

    // Instrument add/removeEventListener on document and window before page scripts execute.
    await page.addInitScript(() => {
      const counts = { docClick: 0, docKey: 0, winResize: 0, winScroll: 0 }
      const wrap = (target: EventTarget, map: Record<string, keyof typeof counts>) => {
        const origAdd = target.addEventListener.bind(target)
        const origRemove = target.removeEventListener.bind(target)
        target.addEventListener = ((type: string, listener: any, opts?: any) => {
          const k = map[type]
          if (k) counts[k] += 1
          return origAdd(type, listener, opts)
        }) as typeof target.addEventListener
        target.removeEventListener = ((type: string, listener: any, opts?: any) => {
          const k = map[type]
          if (k) counts[k] -= 1
          return origRemove(type, listener, opts)
        }) as typeof target.removeEventListener
      }
      wrap(document, { click: "docClick", keydown: "docKey" })
      wrap(window, { resize: "winResize", scroll: "winScroll" })
      ;(window as any).__listenerCounts = counts
    })

    await page.goto(url)
    const selfChip = page.locator("#card-self > .lc-overlay-chip")
    const denseChip = page.locator("#card-dense > .lc-overlay-chip")
    const errChip = page.locator("#card-error > .lc-overlay-chip")

    // 1. Keyboard-only Enter -> Tab cycle -> Escape traps focus and restores to originating chip.
    await selfChip.focus()
    await page.keyboard.press("Enter")
    await page.locator(".reqflect-popover-layout .lc-quote").waitFor()

    // Duplicate [reqflect] [reqflect] must be omitted when info.project === "reqflect".
    const selfHeaderChips = await page.locator(".reqflect-popover-layout .lc-panel-head .lc-meta-chip").allTextContents()
    assert.deepEqual(selfHeaderChips, ["reqflect"], "no duplicate [reqflect] [reqflect] header chips")

    // Verify focus moved into dialog and Tab / Shift+Tab trap inside dialog.
    const focusInsideOnOpen = await page.evaluate(() => {
      const pop = document.querySelector(".reqflect-popover-layout")
      return Boolean(pop && pop.contains(document.activeElement))
    })
    assert.equal(focusInsideOnOpen, true, "focus moves into popover dialog on open")

    // Shift+Tab from first focusable element wraps to last element inside dialog.
    await page.keyboard.press("Shift+Tab")
    const wrappedBack = await page.evaluate(() => {
      const pop = document.querySelector(".reqflect-popover-layout")!
      return pop.contains(document.activeElement)
    })
    assert.equal(wrappedBack, true, "Shift+Tab wraps inside popover dialog")

    // Tab forward cycles without ever leaving the popover.
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press("Tab")
      const stillInside = await page.evaluate(() => {
        const pop = document.querySelector(".reqflect-popover-layout")!
        return pop.contains(document.activeElement)
      })
      assert.equal(stillInside, true, `Tab step ${step} stays trapped inside popover dialog`)
    }

    // Escape closes popover and restores focus to originating chip.
    await page.keyboard.press("Escape")
    assert.equal(await page.locator(".reqflect-popover-layout").count(), 0)
    const restoredOnEscape = await selfChip.evaluate((el: Element) => document.activeElement === el)
    assert.equal(restoredOnEscape, true, "Escape restores focus to originating .lc-overlay-chip")
    assert.deepEqual(await page.evaluate(() => (window as any).__listenerCounts), { docClick: 0, docKey: 0, winResize: 0, winScroll: 0 }, "zero leaked listeners after close")

    // 2. Dense multi-lineage SRQ at 1280x800: Accept/Dispute reachable above popover fold, File: in Tier-3 disclosure unwrapped.
    await denseChip.click()
    await page.locator(".reqflect-popover-layout .lc-verdict-button").first().waitFor()
    const denseMetrics = await page.evaluate(() => {
      const pop = document.querySelector<HTMLElement>(".reqflect-popover-layout")!.getBoundingClientRect()
      const accept = document.querySelector<HTMLElement>('.reqflect-popover-layout .lc-verdict-button[data-verdict="yes"]')!.getBoundingClientRect()
      const prov = document.querySelector<HTMLDetailsElement>(".reqflect-popover-layout .reqflect-provenance")!
      return {
        provCollapsed: !prov.open,
        acceptAbovePopoverFold: accept.bottom <= pop.bottom + 1,
        acceptAboveViewportFold: accept.bottom <= window.innerHeight,
      }
    })
    assert.equal(denseMetrics.provCollapsed, true, "File/Spec/Check provenance is folded in Tier-3 disclosure by default")
    assert.equal(denseMetrics.acceptAbovePopoverFold, true, "Accept/Dispute verdict controls stay reachable above the popover fold at 1280x800")
    assert.equal(denseMetrics.acceptAboveViewportFold, true, "Accept/Dispute verdict controls sit inside the 1280x800 viewport")

    // Open provenance disclosure and confirm File: strong label does not split vertically.
    await page.locator(".reqflect-popover-layout .reqflect-provenance > summary").click()
    const fileChipMetrics = await page.evaluate(() => {
      const fileChip = [...document.querySelectorAll<HTMLElement>(".reqflect-popover-layout .reqflect-meta .lc-meta-chip")].find((el) =>
        el.querySelector("strong")?.textContent?.trim() === "File",
      )!
      const strongRect = fileChip.querySelector("strong")!.getBoundingClientRect()
      const spanRect = fileChip.querySelector("span")!.getBoundingClientRect()
      return { strongHeight: Math.round(strongRect.height), strongWidth: Math.round(strongRect.width), spanWidth: Math.round(spanRect.width) }
    })
    assert.ok(fileChipMetrics.strongWidth >= 32, `File label stays horizontal (width=${fileChipMetrics.strongWidth}px)`)
    assert.ok(fileChipMetrics.strongHeight <= 44, `File label never splits vertically (height=${fileChipMetrics.strongHeight}px)`)

    // 3. Resize 1280x800 -> 375x812 and scroll while popover is open: clamped within 12px edges, single-row header, 0px overflow.
    await page.setViewportSize({ width: 375, height: 812 })
    await page.evaluate(() => window.scrollTo(0, 600))
    const resizeMetrics = await page.evaluate(() => {
      const pop = document.querySelector<HTMLElement>(".reqflect-popover-layout")!.getBoundingClientRect()
      const srq = document.querySelector<HTMLElement>(".reqflect-popover-layout .reqflect-title-row .lc-mono")!.getBoundingClientRect()
      const closeBtn = document.querySelector<HTMLElement>('.reqflect-popover-layout .lc-panel-head button[aria-label="Close reqflect popover"]')!.getBoundingClientRect()
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        left: Math.round(pop.left),
        rightGap: Math.round(window.innerWidth - pop.right),
        top: Math.round(pop.top),
        bottomGap: Math.round(window.innerHeight - pop.bottom),
        sameHeaderRow: Math.abs(srq.top + srq.height / 2 - (closeBtn.top + closeBtn.height / 2)) < 16,
      }
    })
    assert.ok(resizeMetrics.overflow <= 0, `0px horizontal overflow after resize to 375x812 (overflow=${resizeMetrics.overflow}px)`)
    assert.ok(resizeMetrics.left >= 11 && resizeMetrics.rightGap >= 11, `popover clamped inside 12px horizontal edges (left=${resizeMetrics.left}, rightGap=${resizeMetrics.rightGap})`)
    assert.ok(resizeMetrics.top >= 11 && resizeMetrics.bottomGap >= 11, `popover clamped inside 12px vertical edges after scroll (top=${resizeMetrics.top}, bottomGap=${resizeMetrics.bottomGap})`)
    assert.equal(resizeMetrics.sameHeaderRow, true, "close button stays on the same single header row at 375px")

    // Reset viewport and scroll to test multi-chip transition + 502 error gating + Retry.
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.evaluate(() => window.scrollTo(0, 0))

    // 4. Opening a second chip resets aria-expanded="false" on the first chip with zero leaked listeners.
    await errChip.click()
    await page.locator(".reqflect-popover-layout .lc-explain-box[data-tone='bad']").waitFor()
    assert.equal(await denseChip.getAttribute("aria-expanded"), "false", "first chip aria-expanded reset to false")
    assert.equal(await errChip.getAttribute("aria-expanded"), "true", "second chip aria-expanded is true")
    assert.deepEqual(await page.evaluate(() => (window as any).__listenerCounts), { docClick: 1, docKey: 1, winResize: 1, winScroll: 1 }, "exactly one active listener set across multi-chip switch")

    // 5. 502 refusal hides/disables forms, shows Retry, and renders zero phantom header chips.
    const errMetrics = await page.evaluate(() => {
      const actions = document.querySelector<HTMLElement>(".reqflect-popover-layout .reqflect-actions-wrap")!
      const enabledSubmits = [...actions.querySelectorAll<HTMLButtonElement>('button[type="submit"]')].filter((b) => !b.disabled).length
      const headerChips = [...document.querySelectorAll<HTMLElement>(".reqflect-popover-layout .lc-panel-head .lc-meta-chip")].map((el) => ({
        text: el.textContent?.trim() ?? "",
        hidden: el.hidden,
        width: Math.round(el.getBoundingClientRect().width),
      }))
      const retry = document.querySelector<HTMLButtonElement>(".reqflect-popover-layout .reqflect-error-wrap button")
      return { actionsHidden: actions.hidden, enabledSubmits, headerChips, retryText: retry?.textContent?.trim() }
    })
    assert.equal(errMetrics.actionsHidden, true, "502 refusal hides review & proposal forms")
    assert.equal(errMetrics.enabledSubmits, 0, "502 refusal disables all submit controls")
    assert.equal(errMetrics.retryText, "Retry", "502 refusal offers Retry button")
    assert.deepEqual(errMetrics.headerChips.map((c: { readonly text: string }) => c.text), ["reqflect"], "zero phantom empty header chips on 502 error")

    // Clicking Retry after recovery loads the requirement and restores enabled forms.
    state.failMode = false
    await page.locator(".reqflect-popover-layout .reqflect-error-wrap button", { hasText: "Retry" }).click()
    await page.locator(".reqflect-popover-layout .lc-quote").waitFor()
    const recoveredVisible = await page.locator(".reqflect-popover-layout .reqflect-actions-wrap").isVisible()
    assert.equal(recoveredVisible, true, "Retry recovers and shows review forms")

    // Outside click closes popover and restores focus to originating chip with zero leaked listeners.
    await page.mouse.click(5, 5)
    assert.equal(await page.locator(".reqflect-popover-layout").count(), 0)
    assert.equal(await errChip.evaluate((el: Element) => document.activeElement === el), true, "outside click restores focus to originating chip")
    assert.deepEqual(await page.evaluate(() => (window as any).__listenerCounts), { docClick: 0, docKey: 0, winResize: 0, winScroll: 0 }, "zero leaked listeners after outside click")

    await context.close()
  } finally {
    await browser?.close()
    await new Promise<void>((resolveClose) => server.close(() => resolveClose()))
  }
})

reqflectTest("TST-RFL-004", ["SRQ-RFL-001"], "URL query ?reqflect=<SRQ-ID> auto-opens matching popover once on page load", async () => {
  const pw = await loadPlaywright()
  if (!pw) return
  const state: MockState = { failMode: false, requests: [] }
  const { server, url } = await startFixtureServer(state)
  let browser: Awaited<ReturnType<PlaywrightLike["chromium"]["launch"]>> | undefined
  try {
    try {
      browser = await pw.chromium.launch({ args: ["--no-sandbox"] })
    } catch {
      return
    }
    const context = await browser.newContext({ viewport: { width: 520, height: 840 } })
    const page = await context.newPage()

    await page.goto(`${url}/?reqflect=SRQ-HRN-136`)
    await page.locator(".reqflect-popover-layout .lc-quote").waitFor()

    const titleText = await page.locator(".reqflect-popover-layout .reqflect-title-row .lc-mono").textContent()
    assert.equal(titleText?.trim(), "SRQ-HRN-136")
    const quoteText = await page.locator(".reqflect-popover-layout .lc-quote").textContent()
    assert.match(quoteText ?? "", /Every shared UI component is defined in components\.css/)

    // Closing with Escape tears down cleanly without auto-reopening.
    await page.keyboard.press("Escape")
    assert.equal(await page.locator(".reqflect-popover-layout").count(), 0)

    await context.close()
  } finally {
    await browser?.close()
    await new Promise<void>((resolveClose) => server.close(() => resolveClose()))
  }
})

reqflectTest("TST-RFL-004", ["SRQ-RFL-005", "SRQ-RFL-012"], "WF-RFL-01: an accepted review keeps its note, and the answer says whether the review arrived or waits", async () => {
  const pw = await loadPlaywright()
  if (!pw) return
  const state: MockState = { failMode: false, requests: [], feedback: [], outcome: "stored" }
  const { server, url } = await startFixtureServer(state)
  let browser: Awaited<ReturnType<PlaywrightLike["chromium"]["launch"]>> | undefined
  try {
    try {
      browser = await pw.chromium.launch({ args: ["--no-sandbox"] })
    } catch {
      return
    }
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await context.newPage()
    await page.goto(url)
    await page.locator("#card-self > .lc-overlay-chip").click()
    await page.locator(".reqflect-popover-layout .lc-quote").waitFor()
    const form = page.locator(".reqflect-popover-layout form:visible")
    const answer = form.locator("[data-tone]")

    await form.locator("textarea").fill("Fits, but name the popover.")
    await form.locator('button[type="submit"]').click()
    await answer.waitFor()
    assert.deepEqual(state.feedback, [
      { kind: "human-requirement-review", target: "SRQ-RFL-001", status: "accepted", reason: "Fits, but name the popover." },
    ])
    assert.equal(await answer.textContent(), "Saved.")

    // An empty note stays out, and a record in the outbox does not count as arrived.
    state.outcome = "queued"
    await form.locator("textarea").fill("  ")
    await form.locator('button[type="submit"]').click()
    await answer.waitFor()
    assert.deepEqual(state.feedback?.[1], { kind: "human-requirement-review", target: "SRQ-RFL-001", status: "accepted" })
    assert.match(String(await answer.textContent()), /^Not sent yet: .*outbox of reqcoon.*sent when the service is back\.$/)

    await context.close()
  } finally {
    await browser?.close()
    await new Promise<void>((resolveClose) => server.close(() => resolveClose()))
  }
})
