import { profileSize, profiles } from "./catalog";
import { getCommands, type Command } from "./commands";
import { applyTranslations, t, tn } from "./i18n";
import { applyIcons, icon, type IconName } from "./icons";
import {
  loadActiveProfiles,
  loadCustomCommands,
  saveActiveProfiles,
  saveCustomCommands,
  toValidUrl,
  type CustomCommand,
} from "./profiles";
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
import { activeTab } from "./tools";
import { buildUtmUrl, loadLastUtm, previewUtmUrl, saveLastUtm, type UtmFields } from "./utm";

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const logo = $<SVGSVGElement>(".logo");
const tabs = {
  palette: $<HTMLButtonElement>("#tab-palette"),
  spaces: $<HTMLButtonElement>("#tab-spaces"),
  profiles: $<HTMLButtonElement>("#tab-profiles"),
  utm: $<HTMLButtonElement>("#tab-utm"),
};
const views = {
  palette: $<HTMLElement>("#view-palette"),
  spaces: $<HTMLElement>("#view-spaces"),
  profiles: $<HTMLElement>("#view-profiles"),
  utm: $<HTMLElement>("#view-utm"),
};
const hints = $<HTMLElement>("#hints");

const input = $<HTMLInputElement>("#search");
const results = $<HTMLUListElement>("#results");
const status = $<HTMLParagraphElement>("#status");

const spaceList = $<HTMLUListElement>("#space-list");
const form = $<HTMLFormElement>("#space-form");
const formTitle = $<HTMLHeadingElement>("#form-title");
const templateSelect = $<HTMLSelectElement>("#space-template");
const nameInput = $<HTMLInputElement>("#space-name");
const urlsInput = $<HTMLTextAreaElement>("#space-urls");
const notesInput = $<HTMLTextAreaElement>("#space-notes");
const cancelButton = $<HTMLButtonElement>("#space-cancel");
const exportButton = $<HTMLButtonElement>("#space-export");
const importButton = $<HTMLButtonElement>("#space-import");
const importFile = $<HTMLInputElement>("#import-file");

const profileList = $<HTMLUListElement>("#profile-list");
const customList = $<HTMLUListElement>("#custom-list");
const customForm = $<HTMLFormElement>("#custom-form");
const customFormTitle = $<HTMLHeadingElement>("#custom-form-title");
const customTitle = $<HTMLInputElement>("#custom-title");
const customKind = $<HTMLSelectElement>("#custom-kind");
const customValue = $<HTMLTextAreaElement>("#custom-value");
const customCancel = $<HTMLButtonElement>("#custom-cancel");

const utmForm = $<HTMLFormElement>("#utm-form");
const utmInputs: Record<keyof UtmFields, HTMLInputElement> = {
  url: $<HTMLInputElement>("#utm-url"),
  source: $<HTMLInputElement>("#utm-source"),
  medium: $<HTMLInputElement>("#utm-medium"),
  campaign: $<HTMLInputElement>("#utm-campaign"),
  term: $<HTMLInputElement>("#utm-term"),
  content: $<HTMLInputElement>("#utm-content"),
};
const utmResult = $<HTMLTextAreaElement>("#utm-result");
const utmReset = $<HTMLButtonElement>("#utm-reset");

let commands: Command[] = [];
let filtered: Command[] = [];
let selected = 0;
let spaces: Space[] = [];
let activeProfiles: string[] = [];
let customCommands: CustomCommand[] = [];
let editingId: string | null = null;
let editingCustomId: string | null = null;

applyTranslations();
applyIcons();

// The placeholder option already exists in the HTML; the templates are added after it
for (const template of templates) {
  const option = document.createElement("option");
  option.value = template.id;
  option.textContent = t(template.nameKey);
  templateSelect.append(option);
}

/* ---------- Status ---------- */

type StatusKind = "info" | "ok" | "error";

// The logo rocks once when something goes well
function sail(): void {
  logo.classList.remove("sail");
  void logo.getBoundingClientRect();
  logo.classList.add("sail");
}

logo.addEventListener("animationend", () => logo.classList.remove("sail"));

function setStatus(text: string, kind: StatusKind = "info"): void {
  if (!text) {
    status.hidden = true;
    status.replaceChildren();
    return;
  }

  const message = document.createElement("span");
  message.textContent = text;

  status.dataset.kind = kind;
  status.replaceChildren(
    ...(kind === "info" ? [] : [icon(kind === "ok" ? "check" : "alert", 16)]),
    message,
  );
  status.hidden = false;

  if (kind === "ok") sail();
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Strips accents and lowercases so searching is forgiving
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/* ---------- Views ---------- */

type ViewName = keyof typeof views;

function showView(view: ViewName): void {
  for (const name of Object.keys(views) as ViewName[]) {
    views[name].hidden = name !== view;
    tabs[name].setAttribute("aria-pressed", String(name === view));
  }
  hints.hidden = view !== "palette";
  setStatus("");
  if (view === "palette") input.focus();
  if (view === "utm") void prefillUtmUrl();
}

tabs.palette.addEventListener("click", () => showView("palette"));
tabs.spaces.addEventListener("click", () => showView("spaces"));
tabs.profiles.addEventListener("click", () => showView("profiles"));
tabs.utm.addEventListener("click", () => showView("utm"));

/* ---------- Palette ---------- */

// Without a search only the commands of active stacks show up; searching looks through everything.
// With quiet = true the status message is left alone (used when reloading data).
function applyFilter(query: string, quiet = false): void {
  const q = normalize(query.trim());
  filtered = q
    ? commands.filter((c) => normalize(`${c.title} ${c.badge ?? ""}`).includes(q))
    : commands.filter((c) => !c.inactive);
  selected = 0;
  if (!quiet) setStatus(filtered.length ? "" : t("statusNoResults"));
  renderResults();
}

function renderResults(scrollToSelected = false): void {
  results.replaceChildren(
    ...filtered.map((cmd, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === selected));
      li.title = cmd.title;

      const iconWrap = document.createElement("span");
      iconWrap.className = "icon";
      iconWrap.append(icon(cmd.icon));

      const title = document.createElement("span");
      title.className = "title";
      title.textContent = cmd.title;

      li.append(iconWrap, title);

      if (cmd.badge) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = cmd.badge;
        li.append(badge);
      }

      const enter = document.createElement("kbd");
      enter.textContent = "↵";
      li.append(enter);

      li.addEventListener("click", () => void runCommand(cmd));
      return li;
    }),
  );

  if (scrollToSelected) {
    results.children[selected]?.scrollIntoView({ block: "nearest" });
  }
}

async function runCommand(cmd: Command): Promise<void> {
  try {
    await cmd.run();
    setStatus(t("statusDone", cmd.title), "ok");
  } catch (error) {
    setStatus(t("statusError", errorMessage(error)), "error");
  }
}

input.addEventListener("input", () => applyFilter(input.value));

input.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" && filtered.length) {
    event.preventDefault();
    selected = (selected + 1) % filtered.length;
    renderResults(true);
  } else if (event.key === "ArrowUp" && filtered.length) {
    event.preventDefault();
    selected = (selected - 1 + filtered.length) % filtered.length;
    renderResults(true);
  } else if (event.key === "Enter" && filtered[selected]) {
    void runCommand(filtered[selected]);
  } else if (event.key === "Escape") {
    input.value = "";
    applyFilter("");
  }
});

/* ---------- Shared pieces of the lists ---------- */

function iconButton(
  name: IconName,
  label: string,
  onClick: () => void,
  className = "",
): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = `icon-btn ${className}`.trim();
  el.title = label;
  el.setAttribute("aria-label", label);
  el.append(icon(name, 16));
  el.addEventListener("click", onClick);
  return el;
}

function iconWrap(name: IconName, size = 18, className = "icon"): HTMLSpanElement {
  const wrap = document.createElement("span");
  wrap.className = className;
  wrap.append(icon(name, size));
  return wrap;
}

function infoBlock(name: string, detail: string, note = ""): HTMLDivElement {
  const info = document.createElement("div");
  info.className = "info";
  const nameEl = document.createElement("div");
  nameEl.className = "name";
  nameEl.textContent = name;
  const detailEl = document.createElement("div");
  detailEl.className = "count";
  detailEl.textContent = detail;
  info.append(nameEl, detailEl);

  if (note) {
    const noteEl = document.createElement("div");
    noteEl.className = "count note";
    noteEl.textContent = note;
    info.append(noteEl);
  }
  return info;
}

function emptyItem(name: IconName, text: string): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "empty";
  const message = document.createElement("span");
  message.textContent = text;
  li.append(iconWrap(name, 28), message);
  return li;
}

/* ---------- Spaces ---------- */

function renderSpaces(): void {
  if (spaces.length === 0) {
    spaceList.replaceChildren(emptyItem("anchor", t("noSpaces")));
    return;
  }

  spaceList.replaceChildren(
    ...spaces.map((space) => {
      const li = document.createElement("li");

      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        iconButton("play", t("openButton"), () =>
          void runCommand({
            id: space.id,
            title: t("cmdOpenSpace", space.name),
            icon: "anchor",
            run: () => openSpace(space),
          }),
        ),
        iconButton("pencil", t("editButton"), () => startEditing(space)),
        iconButton("trash", t("deleteButton"), () => void removeSpace(space), "danger"),
      );

      li.append(
        iconWrap("anchor", 18, "icon space-icon"),
        infoBlock(
          space.name,
          tn(space.urls.length, "countUrlsOne", "countUrlsMany"),
          space.notes?.split(/\r?\n/)[0],
        ),
        actions,
      );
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
  notesInput.value = space.notes ?? "";
  templateSelect.disabled = true;
  nameInput.focus();
}

async function removeSpace(space: Space): Promise<void> {
  if (!confirm(t("confirmDelete", space.name))) return;
  await saveSpaces(spaces.filter((s) => s.id !== space.id));
  if (editingId === space.id) resetForm();
  setStatus(t("statusDeleted"), "ok");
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
  const notes = notesInput.value.trim() || undefined;

  const next = editingId
    ? spaces.map((s) => (s.id === editingId ? { ...s, name, urls, notes } : s))
    : [...spaces, { id: crypto.randomUUID(), name, urls, notes }];

  void saveSpaces(next).then(() => {
    resetForm();
    setStatus(t("statusSaved"), "ok");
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
    "ok",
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
      setStatus(t("statusImported", result.added, result.updated), "ok");
    } catch (error) {
      setStatus(t("statusError", errorMessage(error)), "error");
    } finally {
      importFile.value = "";
    }
  })();
});

/* ---------- Stacks ---------- */

function renderProfiles(): void {
  profileList.replaceChildren(
    ...profiles.map((profile) => {
      const name = t(profile.nameKey);

      const box = document.createElement("input");
      box.type = "checkbox";
      box.className = "switch";
      box.setAttribute("role", "switch");
      box.setAttribute("aria-label", name);
      box.checked = activeProfiles.includes(profile.id);
      box.addEventListener("change", () => {
        const next = box.checked
          ? [...activeProfiles, profile.id]
          : activeProfiles.filter((id) => id !== profile.id);
        void saveActiveProfiles(next);
      });

      const label = document.createElement("label");
      label.className = "switch-row";
      label.append(
        iconWrap(profile.icon, 18, "icon space-icon"),
        infoBlock(name, tn(profileSize(profile), "countCommandsOne", "countCommandsMany")),
        box,
      );

      const li = document.createElement("li");
      li.append(label);
      return li;
    }),
  );
}

/* ---------- Own commands ---------- */

function updateValuePlaceholder(): void {
  customValue.placeholder =
    customKind.value === "link" ? t("customValueLinkPlaceholder") : t("customValueSnippetPlaceholder");
}

function renderCustom(): void {
  if (customCommands.length === 0) {
    customList.replaceChildren(emptyItem("terminal", t("noCustom")));
    return;
  }

  customList.replaceChildren(
    ...customCommands.map((item) => {
      const li = document.createElement("li");

      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(
        iconButton("pencil", t("editButton"), () => startEditingCustom(item)),
        iconButton("trash", t("deleteButton"), () => void removeCustom(item), "danger"),
      );

      const firstLine = item.value.split(/\r?\n/)[0];
      li.append(
        iconWrap(item.kind === "link" ? "link" : "terminal", 18, "icon space-icon"),
        infoBlock(item.title, firstLine),
        actions,
      );
      return li;
    }),
  );
}

function resetCustomForm(): void {
  editingCustomId = null;
  customFormTitle.textContent = t("customFormNew");
  customForm.reset();
  updateValuePlaceholder();
}

function startEditingCustom(item: CustomCommand): void {
  editingCustomId = item.id;
  customFormTitle.textContent = t("customFormEdit", item.title);
  customTitle.value = item.title;
  customKind.value = item.kind;
  customValue.value = item.value;
  updateValuePlaceholder();
  customTitle.focus();
}

async function removeCustom(item: CustomCommand): Promise<void> {
  if (!confirm(t("confirmDeleteCommand", item.title))) return;
  await saveCustomCommands(customCommands.filter((c) => c.id !== item.id));
  if (editingCustomId === item.id) resetCustomForm();
  setStatus(t("statusCustomDeleted"), "ok");
}

customKind.addEventListener("change", updateValuePlaceholder);

customForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = customTitle.value.trim();
  const kind = customKind.value === "link" ? "link" : "snippet";
  const raw = customValue.value.trim();
  if (!title || !raw) return;

  let value = raw;
  if (kind === "link") {
    try {
      value = toValidUrl(raw);
    } catch (error) {
      setStatus(errorMessage(error), "error");
      return;
    }
  }

  const next: CustomCommand[] = editingCustomId
    ? customCommands.map((c) => (c.id === editingCustomId ? { ...c, title, kind, value } : c))
    : [...customCommands, { id: crypto.randomUUID(), title, kind, value }];

  void saveCustomCommands(next).then(() => {
    resetCustomForm();
    setStatus(t("statusCustomSaved"), "ok");
  });
});

customCancel.addEventListener("click", resetCustomForm);
updateValuePlaceholder();

/* ---------- UTM links ---------- */

const readUtm = (): UtmFields => ({
  url: utmInputs.url.value,
  source: utmInputs.source.value,
  medium: utmInputs.medium.value,
  campaign: utmInputs.campaign.value,
  term: utmInputs.term.value,
  content: utmInputs.content.value,
});

function updateUtmPreview(): void {
  utmResult.value = previewUtmUrl(readUtm());
}

// Starts with the address of the tab you are on, if it is a website and the field is empty
async function prefillUtmUrl(): Promise<void> {
  if (utmInputs.url.value.trim()) return;
  try {
    const tab = await activeTab();
    if (tab.url && /^https?:/.test(tab.url)) {
      utmInputs.url.value = tab.url;
      updateUtmPreview();
    }
  } catch {
    // No active tab: the field stays empty
  }
}

for (const field of Object.values(utmInputs)) field.addEventListener("input", updateUtmPreview);

utmForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    try {
      const fields = readUtm();
      const link = buildUtmUrl(fields);
      await navigator.clipboard.writeText(link);
      utmResult.value = link;
      await saveLastUtm(fields);
      setStatus(t("statusLinkCopied"), "ok");
    } catch (error) {
      setStatus(errorMessage(error), "error");
    }
  })();
});

// Clears the page address and the optional fields; source, medium and campaign are kept
utmReset.addEventListener("click", () => {
  utmInputs.url.value = "";
  utmInputs.term.value = "";
  utmInputs.content.value = "";
  updateUtmPreview();
  utmInputs.url.focus();
});

async function restoreLastUtm(): Promise<void> {
  const last = await loadLastUtm();
  // Only the values that usually repeat; the optional ones start empty on every new link
  for (const key of ["source", "medium", "campaign"] as const) {
    utmInputs[key].value = last[key];
  }
}

/* ---------- Loading and syncing ---------- */

async function refresh(): Promise<void> {
  [spaces, activeProfiles, customCommands, commands] = await Promise.all([
    loadSpaces(),
    loadActiveProfiles(),
    loadCustomCommands(),
    getCommands(),
  ]);
  applyFilter(input.value, true);
  renderSpaces();
  renderProfiles();
  renderCustom();
}

// Whenever something stored changes, everything is reloaded
chrome.storage.onChanged.addListener(() => void refresh());

void refresh();
void restoreLastUtm();