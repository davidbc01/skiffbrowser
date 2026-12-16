import { getCommands, type Command } from "./commands";
import { applyTranslations, t, tn } from "./i18n";
import {
  buildExport,
  loadSpaces,
  mergeSpaces,
  openSpace,
  parseImport,
  parseUrls,
  saveSpaces,
  type Space,
} from "./spaces";
import { templates } from "./templates";

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

const tabPalette = $<HTMLButtonElement>("#tab-palette");
const tabSpaces = $<HTMLButtonElement>("#tab-spaces");
const viewPalette = $<HTMLElement>("#view-palette");
const viewSpaces = $<HTMLElement>("#view-spaces");

const input = $<HTMLInputElement>("#search");
const results = $<HTMLUListElement>("#results");
const status = $<HTMLParagraphElement>("#status");

const spaceList = $<HTMLUListElement>("#space-list");
const form = $<HTMLFormElement>("#space-form");
const formTitle = $<HTMLHeadingElement>("#form-title");
const templateSelect = $<HTMLSelectElement>("#space-template");
const nameInput = $<HTMLInputElement>("#space-name");
const urlsInput = $<HTMLTextAreaElement>("#space-urls");
const cancelButton = $<HTMLButtonElement>("#space-cancel");
const exportButton = $<HTMLButtonElement>("#space-export");
const importButton = $<HTMLButtonElement>("#space-import");
const importFile = $<HTMLInputElement>("#import-file");

let commands: Command[] = [];
let filtered: Command[] = [];
let selected = 0;
let spaces: Space[] = [];
let editingId: string | null = null;

applyTranslations();

// The placeholder option already exists in the HTML; the templates are added after it
for (const template of templates) {
  const option = document.createElement("option");
  option.value = template.id;
  option.textContent = t(template.nameKey);
  templateSelect.append(option);
}

const setStatus = (text: string) => {
  status.textContent = text;
};

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Strips accents and lowercases so searching is forgiving
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/* ---------- Views ---------- */

function showView(view: "palette" | "spaces"): void {
  const isPalette = view === "palette";
  viewPalette.hidden = !isPalette;
  viewSpaces.hidden = isPalette;
  tabPalette.setAttribute("aria-pressed", String(isPalette));
  tabSpaces.setAttribute("aria-pressed", String(!isPalette));
  setStatus("");
  if (isPalette) input.focus();
}

tabPalette.addEventListener("click", () => showView("palette"));
tabSpaces.addEventListener("click", () => showView("spaces"));

/* ---------- Palette ---------- */

// With quiet = true the status message is left alone (used when reloading data)
function applyFilter(query: string, quiet = false): void {
  const q = normalize(query.trim());
  filtered = q ? commands.filter((c) => normalize(c.title).includes(q)) : commands;
  selected = 0;
  if (!quiet) setStatus(filtered.length ? "" : t("statusNoResults"));
  renderResults();
}

function renderResults(): void {
  results.replaceChildren(
    ...filtered.map((cmd, i) => {
      const li = document.createElement("li");
      li.textContent = cmd.title;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === selected));
      li.addEventListener("click", () => void runCommand(cmd));
      return li;
    }),
  );
}

async function runCommand(cmd: Command): Promise<void> {
  try {
    await cmd.run();
    setStatus(t("statusDone", cmd.title));
  } catch (error) {
    setStatus(t("statusError", errorMessage(error)));
  }
}

input.addEventListener("input", () => applyFilter(input.value));

input.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" && filtered.length) {
    event.preventDefault();
    selected = (selected + 1) % filtered.length;
    renderResults();
  } else if (event.key === "ArrowUp" && filtered.length) {
    event.preventDefault();
    selected = (selected - 1 + filtered.length) % filtered.length;
    renderResults();
  } else if (event.key === "Enter" && filtered[selected]) {
    void runCommand(filtered[selected]);
  } else if (event.key === "Escape") {
    input.value = "";
    applyFilter("");
  }
});

/* ---------- Spaces ---------- */

function button(label: string, onClick: () => void, className = ""): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  if (className) el.className = className;
  el.addEventListener("click", onClick);
  return el;
}

function renderSpaces(): void {
  if (spaces.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = t("noSpaces");
    spaceList.replaceChildren(empty);
    return;
  }

  spaceList.replaceChildren(
    ...spaces.map((space) => {
      const li = document.createElement("li");

      const info = document.createElement("div");
      info.className = "info";
      const name = document.createElement("div");
      name.className = "name";
      name.textContent = space.name;
      const count = document.createElement("div");
      count.className = "count";
      count.textContent = tn(space.urls.length, "countUrlsOne", "countUrlsMany");
      info.append(name, count);

      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        button(t("openButton"), () =>
          void runCommand({
            id: space.id,
            title: t("cmdOpenSpace", space.name),
            run: () => openSpace(space),
          }),
        ),
        button(t("editButton"), () => startEditing(space)),
        button(t("deleteButton"), () => void removeSpace(space), "danger"),
      );

      li.append(info, actions);
      return li;
    }),
  );
}

function resetForm(): void {
  editingId = null;
  formTitle.textContent = t("formNewSpace");
  form.reset();
  templateSelect.disabled = false;
}

function startEditing(space: Space): void {
  editingId = space.id;
  formTitle.textContent = t("formEditSpace", space.name);
  nameInput.value = space.name;
  urlsInput.value = space.urls.join("\n");
  templateSelect.disabled = true;
  nameInput.focus();
}

async function removeSpace(space: Space): Promise<void> {
  if (!confirm(t("confirmDelete", space.name))) return;
  await saveSpaces(spaces.filter((s) => s.id !== space.id));
  if (editingId === space.id) resetForm();
  setStatus(t("statusDeleted"));
}

// Choosing a template fills the form; the user can still change everything before saving
templateSelect.addEventListener("change", () => {
  const template = templates.find((item) => item.id === templateSelect.value);
  if (!template) return;

  nameInput.value = t(template.nameKey);
  urlsInput.value = template.urls.join("\n");
  templateSelect.value = "";
  nameInput.focus();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) return;
  const urls = parseUrls(urlsInput.value);

  const next = editingId
    ? spaces.map((s) => (s.id === editingId ? { ...s, name, urls } : s))
    : [...spaces, { id: crypto.randomUUID(), name, urls }];

  void saveSpaces(next).then(() => {
    resetForm();
    setStatus(t("statusSaved"));
  });
});

cancelButton.addEventListener("click", resetForm);

/* ---------- Import and export ---------- */

exportButton.addEventListener("click", () => {
  if (spaces.length === 0) {
    setStatus(t("statusNothingToExport"));
    return;
  }

  const blob = new Blob([buildExport(spaces)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `skiff-spaces-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);

  setStatus(
    spaces.length === 1 ? t("statusExportedOne") : t("statusExportedMany", spaces.length),
  );
});

importButton.addEventListener("click", () => importFile.click());

importFile.addEventListener("change", () => {
  const file = importFile.files?.[0];
  if (!file) return;

  void (async () => {
    try {
      const incoming = parseImport(await file.text());
      const result = mergeSpaces(spaces, incoming);
      await saveSpaces(result.spaces);
      setStatus(t("statusImported", result.added, result.updated));
    } catch (error) {
      setStatus(t("statusError", errorMessage(error)));
    } finally {
      importFile.value = "";
    }
  })();
});

/* ---------- Loading and syncing ---------- */

async function refresh(): Promise<void> {
  spaces = await loadSpaces();
  commands = await getCommands();
  applyFilter(input.value, true);
  renderSpaces();
}

// Whenever the stored spaces change, everything is reloaded
chrome.storage.onChanged.addListener(() => void refresh());

void refresh();