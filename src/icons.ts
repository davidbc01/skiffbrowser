// Skiff icon set: 24x24 grid, 1.75 stroke, round caps and joins.
// Drawn for this project; the vocabulary is nautical (compass, anchor, sails).

const ICONS = {
  search: `<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>`,
  compass: `<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2z"/>`,
  anchor: `<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21M8 11.5h8M4 13c0 4.4 3.6 8 8 8s8-3.6 8-8"/>`,
  globe: `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>`,
  gitBranch: `<circle cx="6" cy="5.5" r="2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="8.5" r="2"/><path d="M6 7.5v9M18 10.5c0 4-5 4.5-10 6.5"/>`,
  link: `<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>`,
  markdown: `<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 15V9l2.5 3L12 9v6M16.5 9v6m-2-2 2 2 2-2"/>`,
  copy: `<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>`,
  cookie: `<path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-5-5z"/><circle cx="9" cy="10" r=".6"/><circle cx="12.5" cy="15" r=".6"/><circle cx="8.5" cy="15" r=".6"/>`,
  camera: `<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>`,
  smartphone: `<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>`,
  tablet: `<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>`,
  laptop: `<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>`,
  maximize: `<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>`,
  braces: `<path d="M8 4c-2 0-2.5 1-2.5 3v2c0 1.5-.8 3-2.5 3 1.7 0 2.5 1.5 2.5 3v2c0 2 .5 3 2.5 3M16 4c2 0 2.5 1 2.5 3v2c0 1.5.8 3 2.5 3-1.7 0-2.5 1.5-2.5 3v2c0 2-.5 3-2.5 3"/>`,
  compress: `<path d="m8 4 4 4 4-4M8 20l4-4 4 4M4 12h16"/>`,
  pencil: `<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>`,
  trash: `<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>`,
  play: `<path d="M8 5.5v13L19 12z"/>`,
  download: `<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>`,
  upload: `<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14"/>`,
  book: `<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>`,
  terminal: `<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>`,
  layers: `<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>`,
  layout: `<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>`,
  server: `<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/>`,
  rocket: `<path d="M12 3c3 2 5 5.5 5 9l-2 3H9l-2-3c0-3.5 2-7 5-9z"/><circle cx="12" cy="10" r="1.5"/><path d="m9 15-2 4 3-1.5M15 15l2 4-3-1.5"/>`,
  hexagon: `<path d="M12 3 20 7.5v9L12 21 4 16.5v-9z"/>`,
  box: `<path d="M12 3 20 7.5v9L12 21 4 16.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>`,
  shield: `<path d="M12 3 5 6v5.5c0 4.2 2.8 7.4 7 9.5 4.2-2.1 7-5.3 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>`,
  code: `<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
  hash: `<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>`,
  key: `<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>`,
  clock: `<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`,
  lock: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`,
  unlock: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>`,
  close: `<path d="m6 6 12 12M18 6 6 18"/>`,
  chevron: `<path d="m9 6 6 6-6 6"/>`,
  clipboard: `<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V4h6v1M9 11h6M9 15h4"/>`,
  check: `<path d="m5 12.5 4.5 4.5L19 7"/>`,
  alert: `<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16.5v.01"/>`,
} as const;

export type IconName = keyof typeof ICONS;

export function icon(name: IconName, size = 18): SVGSVGElement {
  const markup =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" ` +
    `fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" ` +
    `stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  const parsed = new DOMParser().parseFromString(markup, "image/svg+xml");
  return document.importNode(parsed.documentElement, true) as unknown as SVGSVGElement;
}

// Fills every <span data-icon="name"> with its icon
export function applyIcons(): void {
  document.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => {
    el.replaceChildren(icon(el.dataset.icon as IconName, Number(el.dataset.size) || 18));
  });
}