/**
 * The style of the overlay: the look of the chip, of the popover and of its forms.
 *
 * The style is the Ligne Claire v1.4.0 of the family: it reads the tokens of the host
 * first and falls back to the colors of the family for a host that has none, keeps every
 * button of reqflect flat on hover and on press — no lift, no skirt — and gives the
 * scrollbar of the popover the common look of the family.
 */

/** The stylesheet of the overlay — the text that the browser reads. */
export const OVERLAY_STYLE = `
reqflect-srq { display: contents; }

.reqflect-chip,
.reqflect-pop-close,
.reqflect-tab,
.reqflect-verdict-btn,
.reqflect-copy-btn,
.reqflect-submit {
  transform: none !important;
  box-shadow: none !important;
}

.reqflect-chip {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11px; font-weight: 700; letter-spacing: 0.035em; line-height: 1.2;
  padding: 3px 8px; min-height: 24px; min-width: 0; margin: 0;
  border: 1.5px dashed var(--border-strong, #544E44);
  border-radius: var(--radius-sm, 4px);
  background: transparent;
  color: var(--text-muted, #B0A899);
  opacity: 0.78;
  cursor: pointer; pointer-events: auto;
  transition: opacity 140ms ease, border-color 140ms ease, color 140ms ease, background 140ms ease;
}
.reqflect-chip.reqflect-pinned {
  position: absolute; top: 8px; left: 8px; z-index: 45;
}
.reqflect-chip:hover,
.reqflect-chip[aria-expanded="true"] {
  opacity: 1;
  border-style: solid;
  border-color: var(--accent-border, #4A85B5);
  color: var(--text-primary, #F4EEE1);
  background: color-mix(in srgb, var(--surface-raised, #2B2823) 86%, transparent);
}
.reqflect-chip:active {
  background: var(--surface-panel, #24211D);
}
.reqflect-chip:focus-visible,
.reqflect-pop-close:focus-visible,
.reqflect-tab:focus-visible,
.reqflect-verdict-btn:focus-visible,
.reqflect-copy-btn:focus-visible,
.reqflect-submit:focus-visible {
  outline: 2px solid var(--focus-ring-color, #6AA9DC);
  outline-offset: 2px;
}

.reqflect-ico {
  display: block; flex: 0 0 auto;
  color: var(--accent-primary, #6AA9DC);
}

.reqflect-popover {
  position: fixed; z-index: 2147483000; pointer-events: auto;
  display: flex; flex-direction: column;
  width: min(448px, calc(100vw - 24px));
  max-height: min(84vh, 690px);
  overflow: hidden;
  border: 2px solid var(--ink-contour, #0B0A09);
  border-radius: var(--radius-lg, 12px);
  background: var(--surface-window, #2D2A24);
  color: var(--text-primary, #F4EEE1);
  box-shadow: inset 0 1px 0 var(--paper-catchlight, rgba(244, 238, 225, 0.10)), 5px 5px 0 var(--ink-shadow, #0B0A09);
  font-family: var(--font-sans, "Lexend", system-ui, -apple-system, sans-serif);
  font-size: 13.5px; line-height: 1.5; text-align: left;
}

.reqflect-pop-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 11px 14px;
  background: var(--surface-panel, #24211D);
  border-bottom: 2px solid var(--ink-contour, #0B0A09);
  flex: 0 0 auto;
}
.reqflect-pop-title-group {
  display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap;
}
.reqflect-pop-id {
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 13px; font-weight: 700; letter-spacing: 0.03em;
  color: var(--text-primary, #F4EEE1);
}
.reqflect-pop-project {
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 10.5px; font-weight: 700; letter-spacing: 0.03em;
  padding: 2px 6px; border-radius: var(--radius-sm, 4px);
  background: var(--surface-sunken, #151311);
  border: 1px solid var(--border-strong, #544E44);
  color: var(--accent-primary, #6AA9DC);
}
.reqflect-pop-tag {
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  padding: 2px 6px; border-radius: var(--radius-sm, 4px);
  border: 1px dashed var(--border-strong, #544E44);
  color: var(--text-muted, #B0A899);
}
.reqflect-pop-close {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; min-width: 26px; min-height: 26px; padding: 0;
  border: 1.5px solid var(--border-strong, #544E44);
  border-radius: var(--radius-sm, 4px);
  background: transparent;
  color: var(--text-muted, #B0A899);
  font-size: 16px; font-weight: 700; line-height: 1; cursor: pointer;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}
.reqflect-pop-close:hover {
  background: var(--surface-hover, #34302A);
  border-color: var(--ink-contour, #0B0A09);
  color: var(--text-primary, #F4EEE1);
}

.reqflect-pop-body {
  flex: 1 1 auto; overflow-y: auto; padding: 12px 14px;
  display: flex; flex-direction: column; gap: 10px;
}
@supports not selector(::-webkit-scrollbar) {
  .reqflect-pop-body,
  .reqflect-popover textarea {
    scrollbar-width: thin;
    scrollbar-color: var(--scrollbar-thumb, #544E44) var(--scrollbar-track, #151311);
  }
}
.reqflect-pop-body::-webkit-scrollbar,
.reqflect-popover textarea::-webkit-scrollbar {
  width: var(--scrollbar-size, 10px);
  height: var(--scrollbar-size, 10px);
}
.reqflect-pop-body::-webkit-scrollbar-track,
.reqflect-popover textarea::-webkit-scrollbar-track {
  background: var(--scrollbar-track, #151311);
}
.reqflect-pop-body::-webkit-scrollbar-thumb,
.reqflect-popover textarea::-webkit-scrollbar-thumb {
  background: var(--scrollbar-thumb, #544E44);
  border: 2px solid var(--scrollbar-track, #151311);
  border-radius: var(--scrollbar-radius, 6px);
}
.reqflect-pop-body::-webkit-scrollbar-thumb:hover,
.reqflect-popover textarea::-webkit-scrollbar-thumb:hover {
  background: var(--scrollbar-thumb-hover, #787164);
}
.reqflect-pop-body::-webkit-scrollbar-thumb:active,
.reqflect-popover textarea::-webkit-scrollbar-thumb:active {
  background: var(--scrollbar-thumb-active, #6AA9DC);
}

.reqflect-loading {
  margin: 0; padding: 10px 12px;
  border-radius: var(--radius-md, 8px);
  background: var(--surface-sunken, #151311);
  border: 1px solid var(--border-subtle, #3B362F);
  color: var(--text-muted, #B0A899);
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, monospace);
  font-size: 12px;
}
.reqflect-error-box {
  margin: 0; padding: 10px 12px;
  border-radius: var(--radius-md, 8px);
  background: var(--status-drifted-bg, rgba(209, 73, 59, 0.22));
  border: 1.5px solid var(--status-drifted-border, #D1493B);
  color: var(--text-primary, #F4EEE1);
  font-size: 13px;
}

.reqflect-lineage {
  display: flex; flex-direction: column; gap: 5px;
}
.reqflect-lineage-row {
  display: flex; align-items: baseline; gap: 8px;
  font-size: 12.5px; line-height: 1.4; color: var(--text-secondary, #D7D0C1);
}
.reqflect-kind-pill {
  flex: 0 0 auto;
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, monospace);
  font-size: 10.5px; font-weight: 700; letter-spacing: 0.03em;
  padding: 1px 6px; border-radius: var(--radius-sm, 4px);
  background: var(--surface-sunken, #151311);
  border: 1px solid var(--border-strong, #544E44);
  border-left-width: 3px;
  color: var(--text-primary, #F4EEE1);
}
.reqflect-kind-pill.is-prq { border-left-color: var(--kind-prq, #6AA9DC); }
.reqflect-kind-pill.is-epi { border-left-color: var(--kind-epi, #AE98D6); }
.reqflect-kind-pill.is-uc  { border-left-color: var(--kind-uc, #63B4B8); }
.reqflect-lineage-title { min-width: 0; }

.reqflect-statement {
  padding: 11px 13px;
  background: var(--surface-sunken, #151311);
  border: 1.5px solid var(--border-strong, #544E44);
  border-left: 4px solid var(--kind-srq, #C48B62);
  border-radius: var(--radius-md, 8px);
  color: var(--text-primary, #F4EEE1);
  font-size: 14px; line-height: 1.58;
}
.reqflect-meta {
  display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; padding-top: 8px;
  border-top: 1px solid var(--border-subtle, #3B362F);
}
.reqflect-meta-chip {
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, monospace);
  font-size: 11px; color: var(--text-muted, #B0A899);
  background: var(--surface-panel, #24211D);
  border: 1px solid var(--border-subtle, #3B362F);
  border-radius: var(--radius-sm, 4px);
  padding: 2px 7px; max-width: 100%; overflow: hidden; text-overflow: ellipsis;
}
.reqflect-meta-chip strong { color: var(--text-secondary, #D7D0C1); font-weight: 700; margin-right: 4px; }

.reqflect-actions-wrap {
  display: flex; flex-direction: column; gap: 10px;
  padding-top: 10px;
  border-top: 1.5px solid var(--border-subtle, #3B362F);
}
.reqflect-tabs {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px;
  padding: 3px;
  background: var(--surface-sunken, #151311);
  border: 1.5px solid var(--border-strong, #544E44);
  border-radius: var(--radius-md, 8px);
}
.reqflect-tab {
  font-family: var(--font-sans, "Lexend", system-ui, sans-serif);
  font-size: 12px; font-weight: 600; line-height: 1.25;
  padding: 6px 8px; min-height: 30px; min-width: 0;
  border: 1.5px solid transparent;
  border-radius: var(--radius-sm, 4px);
  background: transparent;
  color: var(--text-muted, #B0A899);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}
.reqflect-tab:hover {
  background: var(--surface-hover, #34302A);
  color: var(--text-primary, #F4EEE1);
}
.reqflect-tab[aria-selected="true"] {
  background: var(--surface-raised, #2B2823);
  border-color: var(--ink-contour, #0B0A09);
  color: var(--text-primary, #F4EEE1);
  font-weight: 700;
}

.reqflect-form {
  display: flex; flex-direction: column; gap: 8px; margin: 0;
}
.reqflect-form[hidden] { display: none; }
.reqflect-form-help {
  margin: 0; font-size: 12.5px; color: var(--text-muted, #B0A899); line-height: 1.45;
}
.reqflect-verdict-row {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
}
.reqflect-verdict-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 7px 10px; min-height: 34px; min-width: 0;
  font-family: var(--font-sans, "Lexend", system-ui, sans-serif);
  font-size: 13px; font-weight: 700;
  border: 1.5px solid var(--border-strong, #544E44);
  border-radius: var(--radius-md, 8px);
  background: var(--surface-sunken, #151311);
  color: var(--text-secondary, #D7D0C1);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}
.reqflect-verdict-btn:hover {
  background: var(--surface-hover, #34302A);
  border-color: var(--ink-contour, #0B0A09);
  color: var(--text-primary, #F4EEE1);
}
.reqflect-verdict-btn.is-pos[aria-pressed="true"] {
  background: var(--btn-fulfilled-bg, #205E3C);
  border-color: var(--ink-contour, #0B0A09);
  color: var(--btn-fulfilled-text, #FFFDF6);
}
.reqflect-verdict-btn.is-neg[aria-pressed="true"] {
  background: var(--btn-violated-bg, #9E2B22);
  border-color: var(--ink-contour, #0B0A09);
  color: var(--btn-violated-text, #FFFDF6);
}

.reqflect-field-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.reqflect-form-label {
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, monospace);
  font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
  color: var(--text-muted, #B0A899);
}
.reqflect-copy-btn {
  font-family: var(--font-mono, "IBM Plex Mono", ui-monospace, monospace);
  font-size: 11px; font-weight: 600;
  padding: 2px 7px; min-height: 22px; min-width: 0;
  border: 1px solid var(--border-strong, #544E44);
  border-radius: var(--radius-sm, 4px);
  background: transparent;
  color: var(--accent-primary, #6AA9DC);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}
.reqflect-copy-btn:hover {
  background: var(--accent-wash, rgba(106, 169, 220, 0.16));
  border-color: var(--accent-border, #4A85B5);
}

.reqflect-form textarea {
  font-family: var(--font-sans, "Lexend", system-ui, sans-serif);
  font-size: 13px; line-height: 1.5; padding: 8px 10px;
  min-height: 48px; resize: vertical;
  background: var(--surface-sunken, #151311);
  color: var(--text-primary, #F4EEE1);
  border: 1.5px solid var(--border-strong, #544E44);
  border-radius: var(--radius-md, 8px);
}
.reqflect-form textarea:focus {
  outline: 2px solid var(--focus-ring-color, #6AA9DC);
  outline-offset: 1px;
  border-color: var(--accent-border, #4A85B5);
}

.reqflect-submit {
  align-self: flex-start; padding: 7px 14px; min-height: 34px; min-width: 0;
  font-family: var(--font-sans, "Lexend", system-ui, sans-serif);
  font-size: 13px; font-weight: 700;
  background: var(--accent-primary, #6AA9DC);
  color: var(--accent-on, #10161C);
  border: 1.5px solid var(--ink-contour, #0B0A09);
  border-radius: var(--radius-md, 8px);
  cursor: pointer;
  transition: filter 140ms ease, opacity 140ms ease;
}
.reqflect-submit:hover { filter: brightness(1.08); }
.reqflect-submit:active { filter: brightness(0.95); }
.reqflect-submit:disabled { opacity: 0.55; cursor: not-allowed; filter: none; }

.reqflect-answer {
  margin: 2px 0 0; padding: 7px 10px;
  border-radius: var(--radius-sm, 4px);
  font-size: 12.5px; line-height: 1.45;
  background: var(--surface-panel, #24211D);
  border: 1px solid var(--border-strong, #544E44);
  color: var(--text-secondary, #D7D0C1);
}
.reqflect-answer.is-ok {
  background: var(--status-aligned-bg, rgba(58, 139, 94, 0.22));
  border-color: var(--status-aligned-border, #3A8B5E);
  color: var(--text-primary, #F4EEE1);
}
.reqflect-answer.is-err {
  background: var(--status-drifted-bg, rgba(209, 73, 59, 0.22));
  border-color: var(--status-drifted-border, #D1493B);
  color: var(--text-primary, #F4EEE1);
}
`
