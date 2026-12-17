// The Inspector tab: the state of the helper and the proxy that logs the requests of a local server.

import { formatDuration, statusKind } from "./api";
import {
  type Connection,
  connectHelper,
  HelperFailure,
  installCommand,
  isOlderVersion,
  MIN_HELPER_VERSION,
  pingHelper,
} from "./helper";
import { t, tn } from "./i18n";
import {
  applyEvent,
  checkTarget,
  type Entry,
  type Headers,
  isPending,
  isReplayOf,
  matchesFilter,
  parseEvent,
  parseListenPort,
  type PendingReplay,
  REPLAY_WAIT_MS,
  replayBlock,
  showBody,
  toCurl,
  toReplayMessage,
} from "./inspect";
import { formatSize } from "./json";
import { createStatus } from "./status";

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

const START_TIMEOUT_MS = 5000;

// What to tell the user when the address of the server cannot be used
function targetError(reason: "empty" | "https" | "path" | "remote" | "port"): string {
  switch (reason) {
    case "empty":
      return t("insErrTargetEmpty");
    case "https":
      return t("insErrTargetHttps");
    case "path":
      return t("insErrTargetPath");
    case "remote":
      return t("insErrTargetRemote");
    case "port":
      return t("insErrTargetPort");
  }
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function initInspector(options: {
  onSuccess: () => void;
  openInViewer: (text: string) => void;
}): { check: () => Promise<void> } {
  const intro = $<HTMLParagraphElement>(".ins-intro");
  const badge = $<HTMLSpanElement>("#ins-badge");
  const text = $<HTMLParagraphElement>("#ins-text");
  const help = $<HTMLElement>("#ins-help");
  const command = $<HTMLElement>("#ins-cmd");
  const checkButton = $<HTMLButtonElement>("#ins-check");
  const setStatus = createStatus($<HTMLParagraphElement>("#ins-status"), options.onSuccess);

  const proxyBar = $<HTMLElement>("#ins-proxy");
  const listenInput = $<HTMLInputElement>("#ins-listen");
  const targetInput = $<HTMLInputElement>("#ins-target");
  const toggleButton = $<HTMLButtonElement>("#ins-toggle");
  const clearButton = $<HTMLButtonElement>("#ins-clear");
  const runningText = $<HTMLParagraphElement>("#ins-running");
  const traffic = $<HTMLElement>("#ins-traffic");
  const filterInput = $<HTMLInputElement>("#ins-filter");
  const countText = $<HTMLElement>("#ins-count");
  const emptyText = $<HTMLParagraphElement>("#ins-empty");
  const list = $<HTMLUListElement>("#ins-list");
  const detail = $<HTMLElement>("#ins-detail");

  // The command carries the id of this extension, which is different for every installation
  command.textContent = installCommand(chrome.runtime.id);
  filterInput.placeholder = t("insFilterPlaceholder");
  filterInput.setAttribute("aria-label", t("insFilterPlaceholder"));
  list.setAttribute("aria-label", t("insListLabel"));

  /* ---------- The helper ---------- */

  const COLORS = { checking: "redirect", ok: "ok", off: "client", outdated: "client" } as const;

  function show(kind: keyof typeof COLORS, label: string, message: string, withHelp: boolean): void {
    badge.dataset.kind = COLORS[kind];
    badge.textContent = label;
    text.textContent = message;
    help.hidden = !withHelp;
    intro.hidden = kind === "ok";
    proxyBar.hidden = traffic.hidden = kind !== "ok" && !running;
  }

  let checking = false;

  async function check(): Promise<void> {
    if (checking) return;
    checking = true;
    checkButton.disabled = true;
    show("checking", t("insBadgeChecking"), t("insChecking"), false);

    try {
      const { version } = await pingHelper();
      if (isOlderVersion(version, MIN_HELPER_VERSION)) {
        show("outdated", t("insBadgeOutdated"), t("insOutdated", version, MIN_HELPER_VERSION), true);
      } else {
        show("ok", t("insBadgeOk"), t("insConnected", version), false);
      }
    } catch (error) {
      const failure = error instanceof HelperFailure ? error : null;
      const off = t("insBadgeOff");
      if (failure?.kind === "missing") show("off", off, t("insMissing"), true);
      else if (failure?.kind === "forbidden") show("off", off, t("insForbidden"), true);
      else show("off", off, t("insFailed", failure?.message ?? String(error)), true);
    } finally {
      checking = false;
      checkButton.disabled = false;
    }
  }

  checkButton.addEventListener("click", () => void check());

  $<HTMLButtonElement>("#ins-copy").addEventListener("click", () => void copy(command.textContent ?? "", t("insCommandCopied")));

  async function copy(value: string, message: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(message, "ok");
    } catch (error) {
      setStatus(t("statusError", error instanceof Error ? error.message : String(error)), "error");
    }
  }

  /* ---------- The proxy ---------- */

  const entries: Entry[] = [];
  let selected: number | null = null;
  // Set when the user sends a request again, so the new one is selected when it arrives
  let pendingReplay: PendingReplay | null = null;
  let connection: Connection | null = null;
  let running = false;
  let starting = false;
  let startTimer: number | undefined;
  let shownTarget = "";

  function renderControls(): void {
    const busy = running || starting;
    listenInput.disabled = targetInput.disabled = busy;
    toggleButton.disabled = starting;
    toggleButton.textContent = running ? t("insStop") : t("insStart");
    toggleButton.classList.toggle("primary", !running);
    runningText.hidden = !running;
    if (!running) runningText.textContent = "";
  }

  function finishStarting(): void {
    starting = false;
    window.clearTimeout(startTimer);
  }

  function failStart(message: string): void {
    finishStarting();
    connection?.close();
    connection = null;
    renderControls();
    renderList();
    setStatus(message, "error");
  }

  function handleMessage(raw: unknown): void {
    const message = raw as { type?: unknown; listen?: unknown; target?: unknown; message?: unknown };

    if (message.type === "started") {
      finishStarting();
      running = true;
      shownTarget = String(message.target);
      runningText.textContent = t("insRunning", String(message.listen), shownTarget);
      setStatus("");
      renderControls();
      renderList();
      renderDetail();
      return;
    }

    if (message.type === "replayed") {
      setStatus(t("insReplayed"), "ok");
      return;
    }

    if (message.type === "error") {
      const reason = String(message.message ?? "");
      pendingReplay = null;
      if (starting) {
        const port = listenInput.value.trim();
        failStart(/already in use/.test(reason) ? t("insErrPortInUse", port) : t("insProxyError", reason));
      } else {
        setStatus(t("statusError", reason), "error");
      }
      return;
    }

    if (message.type === "stopped") {
      connection?.close();
      connection = null;
      running = false;
      renderControls();
      renderList();
      renderDetail();
      setStatus(t("insStoppedMsg"), "ok");
      return;
    }

    const event = parseEvent(raw);
    if (event) {
      if (isReplayOf(pendingReplay, event, Date.now())) {
        selected = event.id;
        pendingReplay = null;
      }
      applyEvent(entries, event);
      scheduleRender();
    }
  }

  function handleClose(failure: HelperFailure | null): void {
    const wasRunning = running;
    const wasStarting = starting;
    connection = null;
    running = false;
    finishStarting();
    renderControls();
    renderList();
    renderDetail();
    if (wasStarting) setStatus(t("insProxyError", failure?.message ?? ""), "error");
    else if (wasRunning) setStatus(t("insClosed"), "error");
    show("off", t("insBadgeOff"), t("insClosed"), false);
  }

  function start(): void {
    const port = parseListenPort(listenInput.value);
    if (port === null) return setStatus(t("insErrPort"), "error");

    const target = checkTarget(targetInput.value);
    if (!target.ok) return setStatus(targetError(target.reason), "error");
    if (target.port === port) return setStatus(t("insErrSamePort"), "error");

    setStatus("");
    entries.length = 0;
    selected = null;
    pendingReplay = null;
    starting = true;
    renderControls();
    renderList();

    try {
      connection = connectHelper({ onMessage: handleMessage, onClose: handleClose });
      connection.send({ type: "start", listen: port, target: targetInput.value.trim() });
      startTimer = window.setTimeout(() => failStart(t("insProxyError", "no answer")), START_TIMEOUT_MS);
    } catch (error) {
      failStart(t("insProxyError", error instanceof Error ? error.message : String(error)));
    }
  }

  function stop(): void {
    if (connection) connection.send({ type: "stop" });
    else {
      running = false;
      renderControls();
    }
  }

  toggleButton.addEventListener("click", () => (running ? stop() : start()));
  for (const input of [listenInput, targetInput]) {
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !running && !starting) start();
    });
    input.addEventListener("input", () => setStatus(""));
  }

  clearButton.addEventListener("click", () => {
    entries.length = 0;
    selected = null;
    renderList();
    renderDetail();
  });

  /* ---------- The list ---------- */

  let frame = 0;
  function scheduleRender(): void {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderList();
      renderDetail();
    });
  }

  function row(entry: Entry): HTMLLIElement {
    const li = element("li");
    const button = element("button", "ins-row");
    button.type = "button";
    button.setAttribute("aria-pressed", String(entry.id === selected));

    const badgeEl = element("span", "badge small");
    if (entry.status !== undefined) {
      badgeEl.dataset.kind = statusKind(entry.status);
      badgeEl.textContent = String(entry.status);
    } else if (entry.error !== undefined) {
      badgeEl.dataset.kind = "server";
      badgeEl.textContent = t("insNoAnswer");
    } else {
      badgeEl.textContent = "…";
    }

    const path = element("span", "p", entry.path);
    path.title = entry.path;
    const time = element("span", "t", entry.ms === undefined ? "" : formatDuration(entry.ms));
    button.append(element("span", "m", entry.method), path, badgeEl, time);
    button.addEventListener("click", () => {
      selected = entry.id;
      renderList();
      renderDetail();
    });
    li.append(button);
    return li;
  }

  function renderList(): void {
    const shown = entries.filter((entry) => matchesFilter(entry, filterInput.value)).reverse();
    countText.textContent = tn(entries.length, "insRequestsOne", "insRequestsMany");

    if (shown.length === 0) {
      emptyText.textContent =
        entries.length > 0 ? t("wbNoMatches") : running ? t("insEmptyWaiting") : t("insEmptyOff");
    }
    emptyText.hidden = shown.length > 0;
    list.hidden = shown.length === 0;
    list.replaceChildren(...shown.map(row));
  }

  filterInput.addEventListener("input", renderList);

  /* ---------- The detail ---------- */

  function headersBlock(headers: Headers): HTMLElement {
    const block = element("details", "api-resp-headers");
    block.append(element("summary", undefined, t("insHeadersCount", headers.length)));
    const items = element("ul");
    for (const [name, value] of headers) {
      const item = element("li");
      item.append(element("span", "hk", name), element("span", undefined, value));
      items.append(item);
    }
    block.append(items);
    return block;
  }

  function bodyBlock(
    body: string,
    size: number,
    binary: boolean,
    truncated: boolean,
    headers: Headers,
  ): HTMLElement {
    const block = element("div");
    if (size === 0) {
      block.append(element("p", "api-note", t("insNoBody")));
    } else if (binary) {
      block.append(element("p", "api-note", t("insBinaryBody", formatSize(size))));
    } else {
      block.append(element("pre", "api-out", showBody(body, headers).text));
      if (truncated) block.append(element("p", "api-note", t("insTruncated", formatSize(size))));
    }
    return block;
  }

  function actionButton(label: string, onClick: () => void): HTMLButtonElement {
    const button = element("button", "btn ghost", label);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  function renderDetail(): void {
    const entry = entries.find((item) => item.id === selected);
    if (!entry) {
      detail.replaceChildren(element("p", "wb-empty", t("insPickOne")));
      return;
    }

    const title = element("h2", "ins-title");
    title.append(element("span", "m", entry.method), document.createTextNode(` ${entry.path}`));
    const actions = element("div", "ins-actions");
    actions.append(
      actionButton(t("insCopyCurl"), () => void copy(toCurl(entry, shownTarget), t("insCurlCopied"))),
    );

    // Sending again goes through the proxy, so it needs the proxy and a request that can be written back
    const replay = actionButton(t("insReplay"), () => {
      pendingReplay = { method: entry.method, path: entry.path, until: Date.now() + REPLAY_WAIT_MS };
      connection?.send(toReplayMessage(entry));
    });
    const why = !running ? t("insReplayStopped") : replayBlock(entry) ? t("insReplayNo") : "";
    replay.disabled = why !== "";
    actions.append(replay);

    const request = element("section", "ins-section");
    request.append(
      element("h3", "api-title", t("insRequestTitle")),
      headersBlock(entry.requestHeaders),
      bodyBlock(entry.requestBody, entry.requestSize, entry.requestBinary, entry.requestTruncated, entry.requestHeaders),
    );

    const response = element("section", "ins-section");
    response.append(element("h3", "api-title", t("insResponseTitle")));
    if (isPending(entry)) {
      response.append(element("p", "api-note", t("insPending")));
    } else if (entry.error !== undefined) {
      const failed = element("div", "ins-failed");
      failed.append(element("strong", undefined, t("insNoAnswer")), element("code", undefined, entry.error));
      response.append(failed);
    } else {
      const summary = element("div", "ins-summary");
      const code = element("span", "badge");
      code.dataset.kind = statusKind(entry.status ?? 0);
      code.textContent = String(entry.status);
      summary.append(
        code,
        element("span", "api-meta", t("apiMeta", formatDuration(entry.ms ?? 0), formatSize(entry.responseSize))),
        element("span", "grow"),
      );
      const shown = showBody(entry.responseBody, entry.responseHeaders);
      if (entry.responseBody && !entry.responseBinary) {
        summary.append(actionButton(t("insCopyBody"), () => void copy(entry.responseBody, t("insBodyCopied"))));
        if (shown.json) {
          summary.append(actionButton(t("apiOpenInViewer"), () => options.openInViewer(entry.responseBody)));
        }
      }
      response.append(
        summary,
        headersBlock(entry.responseHeaders),
        bodyBlock(entry.responseBody, entry.responseSize, entry.responseBinary, entry.responseTruncated, entry.responseHeaders),
      );
    }

    const scroll = detail.scrollTop;
    detail.replaceChildren(title, actions, ...(why ? [element("p", "api-note", why)] : []), request, response);
    detail.scrollTop = scroll;
  }

  renderControls();
  renderList();
  renderDetail();

  return { check };
}
