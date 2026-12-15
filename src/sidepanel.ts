import { commands, type Command } from "./commands";

const input = document.querySelector<HTMLInputElement>("#search")!;
const list = document.querySelector<HTMLUListElement>("#results")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;

let filtered: Command[] = commands;
let selected = 0;

// Quita tildes y pasa a minúsculas para buscar sin complicaciones
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function applyFilter(query: string): void {
  const q = normalize(query.trim());
  filtered = q ? commands.filter((c) => normalize(c.title).includes(q)) : commands;
  selected = 0;
  status.textContent = filtered.length ? "" : "Sin resultados";
  render();
}

function render(): void {
  list.replaceChildren(
    ...filtered.map((cmd, i) => {
      const li = document.createElement("li");
      li.textContent = cmd.title;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === selected));
      li.addEventListener("click", () => void run(cmd));
      return li;
    }),
  );
}

async function run(cmd: Command): Promise<void> {
  try {
    await cmd.run();
    status.textContent = `Hecho: ${cmd.title}`;
  } catch (error) {
    status.textContent = `Error: ${error instanceof Error ? error.message : String(error)}`;
  }
}

input.addEventListener("input", () => applyFilter(input.value));

input.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" && filtered.length) {
    event.preventDefault();
    selected = (selected + 1) % filtered.length;
    render();
  } else if (event.key === "ArrowUp" && filtered.length) {
    event.preventDefault();
    selected = (selected - 1 + filtered.length) % filtered.length;
    render();
  } else if (event.key === "Enter" && filtered[selected]) {
    void run(filtered[selected]);
  } else if (event.key === "Escape") {
    input.value = "";
    applyFilter("");
  }
});

render();