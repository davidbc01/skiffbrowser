// The Inspector tab. For now it shows whether the helper is installed and answering.

import { HelperFailure, installCommand, pingHelper } from "./helper";
import { t } from "./i18n";
import { createStatus } from "./status";

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

export function initInspector(options: { onSuccess: () => void }): { check: () => Promise<void> } {
  const badge = $<HTMLSpanElement>("#ins-badge");
  const text = $<HTMLParagraphElement>("#ins-text");
  const help = $<HTMLElement>("#ins-help");
  const command = $<HTMLElement>("#ins-cmd");
  const checkButton = $<HTMLButtonElement>("#ins-check");
  const setStatus = createStatus($<HTMLParagraphElement>("#ins-status"), options.onSuccess);

  // The command carries the id of this extension, which is different for every installation
  command.textContent = installCommand(chrome.runtime.id);

  const COLORS = { checking: "redirect", ok: "ok", off: "client" } as const;

  function show(kind: keyof typeof COLORS, label: string, message: string, withHelp: boolean): void {
    badge.dataset.kind = COLORS[kind];
    badge.textContent = label;
    text.textContent = message;
    help.hidden = !withHelp;
  }

  let checking = false;

  async function check(): Promise<void> {
    if (checking) return;
    checking = true;
    checkButton.disabled = true;
    show("checking", t("insBadgeChecking"), t("insChecking"), false);

    try {
      const { version } = await pingHelper();
      show("ok", t("insBadgeOk"), t("insConnected", version), false);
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

  $<HTMLButtonElement>("#ins-copy").addEventListener("click", () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(command.textContent ?? "");
        setStatus(t("insCommandCopied"), "ok");
      } catch (error) {
        setStatus(t("statusError", error instanceof Error ? error.message : String(error)), "error");
      }
    })();
  });

  return { check };
}