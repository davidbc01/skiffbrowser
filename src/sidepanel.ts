import { getCommands, type Command } from "./commands";
import { loadSpaces, openSpace, parseUrls, saveSpaces, type Space } from "./spaces";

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
const nameInput = $<HTMLInputElement>("#space-name");
const urlsInput = $<HTMLTextAreaElement>("#space-urls");
const cancelButton = $<HTMLButtonElement>("#space-cancel");

let commands: Command[] = [];
let filtered: Command[] = [];
let selected = 0;
let spaces: Space[] = [];
let editingId: string | null = null;

const setStatus = (text: string) => {
  status.textContent = text;
};

// Quita tildes y pasa a minúsculas para buscar sin complicaciones
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/* ---------- Vistas ---------- */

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

/* ---------- Paleta ---------- */

function applyFilter(query: string): void {
  const q = normalize(query.trim());
  filtered = q ? commands.filter((c) => normalize(c.title).includes(q)) : commands;
  selected = 0;
  setStatus(filtered.length ? "" : "Sin resultados");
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
    setStatus(`Hecho: ${cmd.title}`);
  } catch (error) {
    setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`);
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

/* ---------- Espacios ---------- */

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
    empty.textContent = "Todavía no tienes espacios. Crea el primero abajo.";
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
      count.textContent = `${space.urls.length} ${space.urls.length === 1 ? "URL" : "URLs"}`;
      info.append(name, count);

      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        button("Abrir", () => void runCommand({
          id: space.id,
          title: `Abrir espacio: ${space.name}`,
          run: () => openSpace(space),
        })),
        button("Editar", () => startEditing(space)),
        button("Borrar", () => void removeSpace(space), "danger"),
      );

      li.append(info, actions);
      return li;
    }),
  );
}

function resetForm(): void {
  editingId = null;
  formTitle.textContent = "Nuevo espacio";
  form.reset();
}

function startEditing(space: Space): void {
  editingId = space.id;
  formTitle.textContent = `Editar espacio: ${space.name}`;
  nameInput.value = space.name;
  urlsInput.value = space.urls.join("\n");
  nameInput.focus();
}

async function removeSpace(space: Space): Promise<void> {
  if (!confirm(`¿Borrar el espacio "${space.name}"?`)) return;
  await saveSpaces(spaces.filter((s) => s.id !== space.id));
  if (editingId === space.id) resetForm();
  setStatus("Espacio borrado");
}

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
    setStatus("Espacio guardado");
  });
});

cancelButton.addEventListener("click", resetForm);

/* ---------- Carga y sincronización ---------- */

async function refresh(): Promise<void> {
  spaces = await loadSpaces();
  commands = await getCommands();
  applyFilter(input.value);
  renderSpaces();
}

// Cada vez que cambian los espacios guardados se recarga todo
chrome.storage.onChanged.addListener(() => void refresh());

void refresh();