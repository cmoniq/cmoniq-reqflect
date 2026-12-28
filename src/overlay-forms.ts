/**
 * The forms of the overlay: the two reviews and the proposal.
 *
 * The part is a fragment of the script of the overlay: it is joined with the DOM of the
 * overlay, with the calls and with the component into one script of the browser, where
 * every part is in the scope of the others.
 */

/**
 * The source of the forms of the overlay — the two reviews and the proposal.
 *
 * The forms know nothing of the component: they ask for what they need — the command that
 * hands the feedback over, the wording the requirement has now and the place of the
 * popover — and the component gives them that.
 */
export function overlayFormsSource(): string {
  return `
  /** The kind of the review of the wording of a requirement — the server knows it (SRQ-RFL-005). */
  const REQUIREMENT_REVIEW_KIND = "human-requirement-review";

  /** The kind of the review of what the screen shows — the server knows it (SRQ-RFL-005). */
  const ALIGNMENT_REVIEW_KIND = "human-alignment-review";

  /** The kind of a proposal of a new wording — the server knows it (SRQ-RFL-008). */
  const PROPOSAL_KIND = "proposal";

  /** The status of a requirement review that accepts the wording. */
  const ACCEPTED_STATUS = "accepted";

  /** The status of a requirement review that disputes the wording. */
  const DISPUTED_STATUS = "disputed";

  /** The status of an alignment review that finds the screen in line with the requirement. */
  const FULFILLED_STATUS = "fulfilled";

  /** The status of an alignment review that finds the screen out of line with the requirement. */
  const VIOLATED_STATUS = "violated";

  /**
   * The statuses that need a reason.
   *
   * The rule is the rule of the server — a dispute needs the reason of the dispute
   * (SRQ-REQ-068) — and the overlay keeps to it: a dispute carries the reason, every other
   * status carries the note as a note.
   */
  const STATUSES_THAT_NEED_A_REASON = [DISPUTED_STATUS];

  /** The class of a form of the overlay — layout paired with lc-field controls. */
  const FORM_CLASS = "reqflect-form";

  /** The class of the help of a form. */
  const FORM_HELP_CLASS = "lc-small-print";

  /** The class of the label of a field of a form. */
  const FORM_LABEL_CLASS = "lc-group-label";

  /** The class of the button that hands a form over. */
  const SUBMIT_CLASS = "lc-button lc-button-primary reqflect-submit-slot";

  /**
   * Builds the tabs of the actions: the requirement review, the alignment review and the
   * proposal.
   *
   * The first tab stands open, and the popover is placed again when the reader picks
   * another one, because a panel changes the height of the popover.
   */
  function buildActionTabs(ref, submit, currentWording, reposition) {
    const container = element("div", "reqflect-actions-wrap");
    const tabBar = element("div", "lc-segmented");
    tabBar.setAttribute("role", "tablist");

    const specs = [
      {
        label: "Requirement",
        panel: reviewForm(ref, REQUIREMENT_REVIEW_KIND, [
          { value: ACCEPTED_STATUS, label: "Accept", verdict: "yes" },
          { value: DISPUTED_STATUS, label: "Dispute", verdict: "no" },
        ], "Does this requirement wording match what you want?", "Reason (required when disputing, optional otherwise)", "Save requirement review", submit),
      },
      {
        label: "Alignment",
        panel: reviewForm(ref, ALIGNMENT_REVIEW_KIND, [
          { value: FULFILLED_STATUS, label: "Fulfilled", verdict: "yes" },
          { value: VIOLATED_STATUS, label: "Violated", verdict: "no" },
        ], "Does what you see on screen satisfy this requirement?", "Observation or evidence from this UI region", "Save alignment review", submit),
      },
      { label: "Propose", panel: proposalForm(ref, currentWording, submit) },
    ];

    const buttons = [];
    const selectTab = (index) => {
      specs.forEach((s, i) => {
        buttons[i].setAttribute("aria-selected", String(i === index));
        buttons[i].setAttribute("aria-pressed", String(i === index));
        s.panel.hidden = i !== index;
      });
      reposition();
    };

    specs.forEach((s, i) => {
      const btn = element("button", "lc-seg-btn", s.label);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(i === 0));
      btn.setAttribute("aria-pressed", String(i === 0));
      btn.addEventListener("click", () => selectTab(i));
      buttons.push(btn);
      tabBar.append(btn);
    });

    container.append(tabBar);
    specs.forEach((s, i) => {
      s.panel.hidden = i !== 0;
      container.append(s.panel);
    });
    return container;
  }

  /**
   * Builds the form of a review of the wording of a requirement or of what the screen shows.
   *
   * The note of the reader is the reason of a dispute and the observation of every other
   * status, so that the server receives what the kind of the review expects.
   */
  function reviewForm(ref, kind, choices, helpText, notePlaceholder, submitLabel, submit) {
    const form = element("form", FORM_CLASS);
    form.append(element("p", FORM_HELP_CLASS, helpText));

    let selectedValue = choices[0].value;
    const row = element("div", "lc-verdict-choice");
    const choiceBtns = choices.map((c, idx) => {
      const btn = element("button", "lc-verdict-button", c.label);
      btn.type = "button";
      btn.setAttribute("data-verdict", c.verdict);
      btn.setAttribute("aria-pressed", String(idx === 0));
      btn.addEventListener("click", () => {
        selectedValue = c.value;
        choiceBtns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === idx)));
      });
      row.append(btn);
      return btn;
    });
    form.append(row);

    const noteField = element("div", "lc-field");
    noteField.append(element("span", FORM_LABEL_CLASS, "Note"));
    const note = document.createElement("textarea");
    note.className = "lc-input";
    note.placeholder = notePlaceholder;
    noteField.append(note);
    const button = element("button", SUBMIT_CLASS, submitLabel);
    button.type = "submit";
    form.append(noteField, button);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const payload = { kind: kind, target: ref, status: selectedValue };
      if (kind === REQUIREMENT_REVIEW_KIND && STATUSES_THAT_NEED_A_REASON.includes(selectedValue)) payload.reason = note.value;
      if (kind === ALIGNMENT_REVIEW_KIND) payload.note = note.value;
      submit(payload, form, button);
    });
    return form;
  }

  /**
   * Builds the form of a proposal of a new wording of the requirement.
   *
   * The button of the current wording fills the field with the wording the server holds,
   * so that the proposal starts from what the reader sees.
   */
  function proposalForm(ref, currentWording, submit) {
    const form = element("form", FORM_CLASS);
    form.append(element("p", FORM_HELP_CLASS, "Draft revised wording for this requirement."));

    const textField = element("div", "lc-field");
    const head = element("div", "reqflect-field-head");
    head.append(element("span", FORM_LABEL_CLASS, "Proposed requirement text"));
    const copyBtn = element("button", "lc-text-button", "Use current wording");
    copyBtn.type = "button";
    const text = document.createElement("textarea");
    text.className = "lc-input";
    text.placeholder = "Write the proposed new requirement text";
    copyBtn.addEventListener("click", () => {
      const current = currentWording();
      if (current !== "") { text.value = current; text.focus(); }
    });
    head.append(copyBtn);
    textField.append(head, text);
    form.append(textField);

    const reasonField = element("div", "lc-field");
    reasonField.append(element("span", FORM_LABEL_CLASS, "Reason"));
    const reason = document.createElement("textarea");
    reason.className = "lc-input";
    reason.placeholder = "Why should this requirement change?";
    reasonField.append(reason);
    const button = element("button", SUBMIT_CLASS, "Submit proposal");
    button.type = "submit";
    form.append(reasonField, button);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submit({ kind: PROPOSAL_KIND, target: ref, newText: text.value, reason: reason.value }, form, button);
    });
    return form;
  }
  `
}
