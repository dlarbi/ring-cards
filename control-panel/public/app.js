const cursorEl = document.getElementById("cursor-status");
const openaiEl = document.getElementById("openai-status");
const cardListEl = document.getElementById("card-list");
const emptyStateEl = document.getElementById("empty-state");
const newForm = document.getElementById("new-form");
const newTitleEl = document.getElementById("new-title");
const newDescriptionEl = document.getElementById("new-description");
const newStartersEl = document.getElementById("new-starters");
const newLabelInputEl = document.getElementById("new-label-input");
const newLabelAddEl = document.getElementById("new-label-add");
const newLabelsEl = document.getElementById("new-labels");
const newErrorEl = document.getElementById("new-error");

const state = {
  proposals: [],
  starterLabels: ["copy", "catalog", "shipping"],
  newLabels: [],
  editingId: null,
};

function keyLabel(value) {
  return value === "configured" ? "Configured" : "Missing";
}

function uniqueLabels(labels) {
  const seen = new Set();
  const next = [];
  for (const item of labels) {
    const label = String(item || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(label.slice(0, 40));
  }
  return next;
}

function showError(el, message) {
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = message;
}

function renderStarterButtons(container, selected, onToggle) {
  container.replaceChildren();
  for (const label of state.starterLabels) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip" + (selected.some((item) => item.toLowerCase() === label) ? " is-on" : "");
    button.textContent = label;
    button.addEventListener("click", () => onToggle(label));
    container.append(button);
  }
}

function renderSelectedLabels(listEl, labels, onRemove) {
  listEl.replaceChildren();
  for (const label of labels) {
    const item = document.createElement("li");
    item.className = "chip";
    item.append(document.createTextNode(label));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + label);
    remove.textContent = "x";
    remove.addEventListener("click", () => onRemove(label));
    item.append(remove);
    listEl.append(item);
  }
}

function renderNewFormLabels() {
  renderStarterButtons(newStartersEl, state.newLabels, (label) => {
    const key = label.toLowerCase();
    if (state.newLabels.some((item) => item.toLowerCase() === key)) {
      state.newLabels = state.newLabels.filter((item) => item.toLowerCase() !== key);
    } else {
      state.newLabels = uniqueLabels([...state.newLabels, label]);
    }
    renderNewFormLabels();
  });
  renderSelectedLabels(newLabelsEl, state.newLabels, (label) => {
    state.newLabels = state.newLabels.filter((item) => item !== label);
    renderNewFormLabels();
  });
}

function readCardForm(form) {
  return {
    title: form.querySelector("[name=title]").value,
    description: form.querySelector("[name=description]").value,
    labels: uniqueLabels(form.dataset.labels ? JSON.parse(form.dataset.labels) : []),
  };
}

function makeLabelEditor(initialLabels) {
  const wrap = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = "Labels";
  wrap.append(legend);

  const starters = document.createElement("div");
  starters.className = "starters";
  wrap.append(starters);

  const row = document.createElement("div");
  row.className = "label-row";
  const input = document.createElement("input");
  input.maxLength = 40;
  input.placeholder = "copy, catalog, shipping, or your own";
  const add = document.createElement("button");
  add.type = "button";
  add.textContent = "Add label";
  row.append(input, add);
  wrap.append(row);

  const chips = document.createElement("ul");
  chips.className = "chips";
  wrap.append(chips);

  let labels = uniqueLabels(initialLabels);

  function paint(form) {
    form.dataset.labels = JSON.stringify(labels);
    renderStarterButtons(starters, labels, (label) => {
      const key = label.toLowerCase();
      if (labels.some((item) => item.toLowerCase() === key)) {
        labels = labels.filter((item) => item.toLowerCase() !== key);
      } else {
        labels = uniqueLabels([...labels, label]);
      }
      paint(form);
    });
    renderSelectedLabels(chips, labels, (label) => {
      labels = labels.filter((item) => item !== label);
      paint(form);
    });
  }

  add.addEventListener("click", () => {
    labels = uniqueLabels([...labels, input.value]);
    input.value = "";
    paint(wrap.closest("form"));
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      add.click();
    }
  });

  return { wrap, paint, getLabels: () => labels };
}

function renderCards() {
  cardListEl.replaceChildren();
  emptyStateEl.hidden = state.proposals.length > 0;

  for (const proposal of state.proposals) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = String(proposal.id);

    if (state.editingId === proposal.id) {
      const form = document.createElement("form");
      form.className = "card-form";

      const titleLabel = document.createElement("label");
      titleLabel.append("Title");
      const titleInput = document.createElement("input");
      titleInput.name = "title";
      titleInput.maxLength = 120;
      titleInput.required = true;
      titleInput.value = proposal.title;
      titleLabel.append(titleInput);

      const descLabel = document.createElement("label");
      descLabel.append("Description");
      const descInput = document.createElement("textarea");
      descInput.name = "description";
      descInput.rows = 3;
      descInput.maxLength = 4000;
      descInput.value = proposal.description;
      descLabel.append(descInput);

      const editor = makeLabelEditor(proposal.labels);
      const error = document.createElement("p");
      error.className = "error";
      error.hidden = true;

      const actions = document.createElement("div");
      actions.className = "card-actions";
      const save = document.createElement("button");
      save.type = "submit";
      save.textContent = "Save changes";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "Cancel";
      cancel.addEventListener("click", () => {
        state.editingId = null;
        renderCards();
      });
      actions.append(save, cancel);

      form.append(titleLabel, descLabel, editor.wrap, error, actions);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const payload = readCardForm(form);
        payload.labels = editor.getLabels();
        try {
          const response = await fetch("/api/proposals/" + proposal.id, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            showError(error, data.error || "Could not save this proposal.");
            return;
          }
          state.editingId = null;
          await loadProposals();
        } catch {
          showError(error, "Could not save this proposal.");
        }
      });
      card.append(form);
      editor.paint(form);
    } else {
      const title = document.createElement("h3");
      title.textContent = proposal.title;
      const description = document.createElement("p");
      description.textContent = proposal.description || "No description.";
      const chips = document.createElement("ul");
      chips.className = "chips";
      chips.setAttribute("aria-label", "Labels");
      if (proposal.labels.length === 0) {
        const empty = document.createElement("li");
        empty.className = "chip";
        empty.textContent = "No labels";
        chips.append(empty);
      } else {
        for (const label of proposal.labels) {
          const item = document.createElement("li");
          item.className = "chip";
          item.textContent = label;
          chips.append(item);
        }
      }
      const actions = document.createElement("div");
      actions.className = "card-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => {
        state.editingId = proposal.id;
        renderCards();
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger";
      remove.textContent = "Delete";
      remove.addEventListener("click", async () => {
        if (!window.confirm("Delete this proposal?")) return;
        try {
          const response = await fetch("/api/proposals/" + proposal.id, { method: "DELETE" });
          if (!response.ok) throw new Error("delete failed");
          if (state.editingId === proposal.id) state.editingId = null;
          await loadProposals();
        } catch {
          window.alert("Could not delete this proposal.");
        }
      });
      actions.append(edit, remove);
      card.append(title, description, chips, actions);
    }

    cardListEl.append(card);
  }
}

async function loadProposals() {
  const response = await fetch("/api/proposals", { cache: "no-store" });
  if (!response.ok) throw new Error("Proposal list failed");
  const data = await response.json();
  state.proposals = Array.isArray(data.proposals) ? data.proposals : [];
  if (Array.isArray(data.starterLabels) && data.starterLabels.length) {
    state.starterLabels = data.starterLabels;
  }
  renderNewFormLabels();
  renderCards();
}

async function loadStatus() {
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    if (!response.ok) throw new Error("Status request failed");
    const data = await response.json();
    cursorEl.textContent = keyLabel(data.cursor);
    openaiEl.textContent = keyLabel(data.openai);
  } catch {
    cursorEl.textContent = "Unavailable";
    openaiEl.textContent = "Unavailable";
  }
}

newLabelAddEl.addEventListener("click", () => {
  state.newLabels = uniqueLabels([...state.newLabels, newLabelInputEl.value]);
  newLabelInputEl.value = "";
  renderNewFormLabels();
});

newLabelInputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    newLabelAddEl.click();
  }
});

newForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(newErrorEl, "");
  const payload = {
    title: newTitleEl.value,
    description: newDescriptionEl.value,
    labels: state.newLabels,
  };
  try {
    const response = await fetch("/api/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      showError(newErrorEl, data.error || "Could not save this proposal.");
      return;
    }
    newForm.reset();
    state.newLabels = [];
    await loadProposals();
    newTitleEl.focus();
  } catch {
    showError(newErrorEl, "Could not save this proposal.");
  }
});

loadStatus();
loadProposals().catch(() => {
  emptyStateEl.hidden = false;
  emptyStateEl.textContent = "Could not load proposals.";
});
renderNewFormLabels();
