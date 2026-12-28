/**
 * Layout-only stylesheet for the reqflect overlay (SRQ-HRN-136).
 *
 * All visual look rules (chip, popover, lineage, quote, segmented tabs, verdict buttons,
 * fields, text buttons, and explain boxes) come from the host's canonical Ligne Claire
 * `tokens.css`, `core.css`, and `components.css`.
 */

/** Layout-only positioning and flex/grid rules for the reqflect overlay. */
export const OVERLAY_STYLE = `
reqflect-srq { display: contents; }
.reqflect-pinned { position: absolute; top: 8px; left: 8px; z-index: 45; }
.reqflect-popover-layout {
  position: fixed; z-index: 2147483000; pointer-events: auto;
  display: flex; flex-direction: column;
  width: min(448px, calc(100vw - 24px));
  max-height: min(calc(100dvh - 24px), 690px);
  overflow: hidden;
}
.reqflect-popover-layout > .lc-panel-head { flex-wrap: nowrap; align-items: center; gap: 8px; }
.reqflect-popover-layout > .lc-panel-head > .lc-icon-button { flex: 0 0 auto; }
.reqflect-title-row { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1 1 auto; flex-wrap: nowrap; overflow: hidden; }
.reqflect-title-row > svg { flex: 0 0 auto; }
.reqflect-title-row > .lc-mono { flex: 0 0 auto; white-space: nowrap; }
.reqflect-title-row > .lc-meta-chip { flex: 0 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.reqflect-pop-body { flex: 1 1 auto; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.reqflect-error-wrap { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.reqflect-error-wrap > .lc-explain-box { width: 100%; margin: 0; }
.reqflect-provenance { margin-top: 2px; }
.reqflect-provenance-host[hidden] { display: none; }
.reqflect-meta { display: flex; flex-wrap: wrap; gap: 6px; }
.reqflect-actions-wrap { display: flex; flex-direction: column; gap: 10px; padding-top: 4px; }
.reqflect-actions-wrap[hidden] { display: none; }
.reqflect-actions-wrap > .lc-segmented { display: flex; width: 100%; }
.reqflect-actions-wrap > .lc-segmented > .lc-seg-btn { flex: 1 1 auto; min-width: 0; padding-inline: 6px; justify-content: center; }
.reqflect-form { display: flex; flex-direction: column; gap: 8px; margin: 0; }
.reqflect-form[hidden] { display: none; }
.reqflect-field-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.reqflect-submit-slot { align-self: flex-start; }
@media (max-width: 480px) {
  .reqflect-title-row:has(.reqflect-project-chip) > .reqflect-brand-chip { display: none; }
}
`
