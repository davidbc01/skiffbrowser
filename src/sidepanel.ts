import { getCommands, type Command } from "./commands";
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
const exportButton = $<HTMLButtonElement>("#space-export");
const importButton = $<HTMLButtonElement>("#space-import");
const importFile = $<HTMLInputElement>("#import-file");

let commands: Command[] = [];
let filtered: Command[] = [];
let selected = 0;
let spaces: Space[] = [];
let editingId: string | null = null;

const setStatus = (text: string) => {
  status.textContent = text;
};

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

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

// Con quiet = true no se toca el mensaje de estado (se usa al recargar datos)
function applyFilter(query: string, quiet = false): void {
  const q = normalize(query.trim());
  filtered = q ? commands.filter((c) => normalize(c.title).includes(q)) : commands;
  selected = 0;
  if (!quiet) setStatus(filtered.length ? "" : "Sin resultados");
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
    setStatus(`Error: ${errorMessage(error)}`);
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
      count.textContent = `${space.urls.length} ${plural(space.urls.length, "URL", "URLs")}`;
      info.append(name, count);

      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        button("Abrir", () =>
          void runCommand({
            id: space.id,
            title: `Abrir espacio: ${space.name}`,
            run: () => openSpace(space),
          }),
        ),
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

/* ---------- Importar y exportar ---------- */

exportButton.addEventListener("click", () => {
  if (spaces.length === 0) {
    setStatus("No hay espacios que exportar");
    return;
  }

  const blob = new Blob([buildExport(spaces)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `skiff-espacios-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);

  setStatus(
    spaces.length === 1 ? "Exportado 1 espacio" : `Exportados ${spaces.length} espacios`,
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
      setStatus(
        `Importado: ${result.added} ${plural(result.added, "nuevo", "nuevos")}, ` +
          `${result.updated} ${plural(result.updated, "actualizado", "actualizados")}`,
      );
    } catch (error) {
      setStatus(`Error: ${errorMessage(error)}`);
    } finally {
      importFile.value = "";
    }
  })();
});

/* ---------- Carga y sincronización ---------- */

async function refresh(): Promise<void> {
  spaces = await loadSpaces();
  commands = await getCommands();
  applyFilter(input.value, true);
  renderSpaces();
}

// Cada vez que cambian los espacios guardados se recarga todo
chrome.storage.onChanged.addListener(() => void refresh());

void refresh();